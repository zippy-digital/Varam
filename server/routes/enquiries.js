import { Router } from "express";
import { requireAdmin, requireAdminOrGuest } from "../middleware/auth.js";
import ContactEnquiry from "../models/ContactEnquiry.js";

const router = Router();
const VALID_STATUSES = ["New", "In Progress", "Closed"];

router.get("/", requireAdminOrGuest, async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};
    if (status && status !== "All" && VALID_STATUSES.includes(status)) {
      filter.status = status;
    }
    const items = await ContactEnquiry.find(filter).sort({ createdAt: -1 });
    res.json(items);
  } catch (err) {
    next(err);
  }
});

router.patch("/:id", requireAdmin, async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ message: "Invalid enquiry status" });
    }
    const item = await ContactEnquiry.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true, runValidators: true }
    );
    if (!item) return res.status(404).json({ message: "Enquiry not found" });
    res.json(item);
  } catch (err) {
    next(err);
  }
});

router.delete("/:id", requireAdmin, async (req, res, next) => {
  try {
    const item = await ContactEnquiry.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ message: "Enquiry not found" });
    res.json({ message: "Enquiry deleted" });
  } catch (err) {
    next(err);
  }
});

export default router;
