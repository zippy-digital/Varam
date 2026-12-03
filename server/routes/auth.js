import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Admin from "../models/Admin.js";
import { requireAdminOrGuest } from "../middleware/auth.js";
const router = Router();

router.post("/login", async (req, res, next) => {
  try {
    const email = String(req.body.email || "").toLowerCase().trim();
    const password = String(req.body.password || "");
    const admin = await Admin.findOne({ email }).select("+password");
    if (!admin || !(await bcrypt.compare(password, admin.password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }
    const token = jwt.sign({ id: admin._id, role: admin.role }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || "1d" });
    res.json({ token, admin: { name: admin.name, email: admin.email } });
  } catch (err) { next(err); }
});

router.post("/guest", (req, res) => {
  if (process.env.NODE_ENV === "production" || process.env.ENABLE_ADMIN_GUEST_ACCESS === "false") {
    return res.status(404).json({ message: "Guest access is unavailable" });
  }
  const token = jwt.sign({ role: "guest" }, process.env.JWT_SECRET, { expiresIn: "1h" });
  res.json({ token, admin: { name: "Guest", role: "guest" } });
});

router.get("/me", requireAdminOrGuest, async (req,res) => {
  if (req.admin.role === "guest") return res.json({ name: "Guest", role: "guest" });
  const admin = await Admin.findById(req.admin.id).select("name email role");
  if (!admin) return res.status(404).json({ message: "Admin not found" });
  res.json(admin);
});
router.post("/logout", (_req,res) => res.json({ message: "Logged out. Remove the token on the client." }));
export default router;