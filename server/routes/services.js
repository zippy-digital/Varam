import { Router } from "express";
import { requireAdmin, requireAdminOrGuest } from "../middleware/auth.js";
import Service from "../models/Service.js";
import { serviceImageDirectory } from "../config/uploads.js";
import { handleImageUpload, saveUploadedImage } from "../utils/imageUploads.js";
const router = Router();
const slugify = value => value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const serviceImagePath = /^\/uploads\/services\/[0-9a-f-]+\.(jpg|png|webp|avif)$/i;

function parseServiceFields(body, isNew) {
  const { title, description } = body;
  const details = body.details ?? "";
  const published = body.published === undefined ? isNew : body.published;
  const order = body.order === undefined ? 0 : Number(body.order);
  const image = body.image ?? "";

  if (typeof title !== "string" || !title.trim() || title.trim().length > 120) {
    return { error: "Title is required and must be 120 characters or fewer." };
  }
  if (typeof description !== "string" || !description.trim() || description.length > 1000) {
    return { error: "Description is required and must be 1,000 characters or fewer." };
  }
  if (typeof details !== "string" || details.length > 10000) {
    return { error: "Details must be 10,000 characters or fewer." };
  }
  if (!Number.isInteger(order) || order < 0) {
    return { error: "Order must be a non-negative whole number." };
  }
  if (![true, false, "true", "false"].includes(published)) {
    return { error: "Published must be true or false." };
  }
  if (typeof image !== "string" || (image && !serviceImagePath.test(image))) {
    return { error: "Choose a valid service image." };
  }
  return {
    values: {
      title: title.trim(),
      description: description.trim(),
      details,
      image,
      order,
      published: published === true || published === "true",
    },
  };
}

router.get("/", (req, res, next) => {
  if (req.query.all === "true") return requireAdminOrGuest(req, res, next);
  next();
}, async (req,res,next) => {
  try {
    const filter = req.query.all === "true" ? {} : { published: true };
    res.json(await Service.find(filter).sort({ order: 1, createdAt: -1 }));
  } catch(err) { next(err); }
});
router.get("/:slug", async (req,res,next) => {
  try {
    const item = await Service.findOne({ slug: req.params.slug, published: true });
    if (!item) return res.status(404).json({ message: "Service not found" });
    res.json(item);
  } catch(err) { next(err); }
});
router.post("/", requireAdmin, handleImageUpload, async (req,res,next) => {
  try {
    const parsed = parseServiceFields(req.body, true);
    if (parsed.error) return res.status(400).json({ message: parsed.error });
    const values = parsed.values;
    const slug = slugify(values.title);
    if (await Service.exists({ slug })) return res.status(409).json({ message: "A service with this title already exists" });
    if (req.file) {
      values.image = `/uploads/services/${await saveUploadedImage(req.file, serviceImageDirectory)}`;
    }
    res.status(201).json(await Service.create({ ...values, slug }));
  } catch(err) { next(err); }
});
router.put("/:id", requireAdmin, handleImageUpload, async (req,res,next) => {
  try {
    const current = await Service.findById(req.params.id);
    if (!current) return res.status(404).json({ message: "Service not found" });
    const parsed = parseServiceFields({ ...current.toObject(), ...req.body }, false);
    if (parsed.error) return res.status(400).json({ message: parsed.error });
    const updates = parsed.values;
    const slug = slugify(updates.title);
    if (await Service.exists({ slug, _id: { $ne: current._id } })) {
      return res.status(409).json({ message: "A service with this title already exists" });
    }
    if (req.file) {
      updates.image = `/uploads/services/${await saveUploadedImage(req.file, serviceImageDirectory)}`;
    }
    updates.slug = slug;
    const item = await Service.findByIdAndUpdate(current._id, updates, { new: true, runValidators: true });
    res.json(item);
  } catch(err) { next(err); }
});
router.delete("/:id", requireAdmin, async (req,res,next) => {
  try {
    const item = await Service.findByIdAndDelete(req.params.id);
    if (!item) return res.status(404).json({ message: "Service not found" });
    res.json({ message: "Service deleted" });
  } catch(err) { next(err); }
});
export default router;