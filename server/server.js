import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import { connectDB } from "./config/db.js";
import authRoutes from "./routes/auth.js";
import aboutRoutes from "./routes/about.js";
import siteSettingsRoutes from "./routes/siteSettings.js";
import serviceRoutes from "./routes/services.js";
import pageRoutes from "./routes/pages.js";
import publicRoutes from "./routes/public.js";
import appointmentRoutes from "./routes/appointments.js";
import enquiryRoutes from "./routes/enquiries.js";
import { uploadRoot } from "./config/uploads.js";

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "1mb" }));
app.use("/uploads", express.static(uploadRoot, {
  setHeaders(res) {
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
  },
}));
app.use("/api", rateLimit({ windowMs: 15 * 60 * 1000, limit: 250, standardHeaders: "draft-7", legacyHeaders: false }));
app.get("/api/health", (_req,res) => res.json({ status: "ok", app: "Varam Life Reset API" }));
app.use("/api/auth", authRoutes);
app.use("/api/about", aboutRoutes);
app.use("/api/site-settings", siteSettingsRoutes);
app.use("/api/services", serviceRoutes);
app.use("/api/pages", pageRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/enquiries", enquiryRoutes);
app.use("/api", publicRoutes);
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(err.status || 500).json({ message: err.code === 11000 ? "This record already exists" : "Server error" });
});
const port = process.env.PORT || 5001;
connectDB().then(() => app.listen(port, () => console.log(`API running at http://localhost:${port}`))).catch(err => { console.error(err); process.exit(1); });