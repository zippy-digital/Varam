import { Router } from "express";
import { requireAdmin } from "../middleware/auth.js";
import AboutPage from "../models/AboutPage.js";
import aboutPageDefaults from "../data/aboutPageDefaults.js";
import { aboutImageDirectory } from "../config/uploads.js";
import { handleImageUpload, saveUploadedImage } from "../utils/imageUploads.js";

const router = Router();

function validateContent(content) {
  const issues = [];
  function inspect(schema, value, section = "") {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      issues.push(`${section || "content"} must be an object`);
      return;
    }
    for (const [key, rule] of Object.entries(schema)) {
      const currentPath = section ? `${section}.${key}` : key;
      const current = value[key];
      if (rule.type === "object") {
        inspect(rule.fields, current, currentPath);
      } else if (rule.type === "array") {
        if (!Array.isArray(current) || current.length !== rule.length) {
          issues.push(`${currentPath} must contain exactly ${rule.length} items`);
        } else if (rule.fields) {
          current.forEach((item, index) => inspect(rule.fields, item, `${currentPath}.${index}`));
        } else {
          current.forEach((item, index) => {
            if (typeof item !== "string" || item.length > rule.maxlength) issues.push(`${currentPath}.${index} is invalid`);
          });
        }
      } else if (typeof current !== "string" || current.length > rule.maxlength) {
        issues.push(`${currentPath} must be text no longer than ${rule.maxlength} characters`);
      }
    }
  }
  inspect(contentSchema, content);
  return issues;
}

const contentSchema = {
  hero: {
    type: "object",
    fields: {
      eyebrow: { maxlength: 80 }, title: { maxlength: 180 }, body: { maxlength: 1000 }, discoverLink: { maxlength: 100 },
      image: { maxlength: 500 }, imageAlt: { maxlength: 180 }, imageCaption: { maxlength: 120 },
    },
  },
  meaning: {
    type: "object",
    fields: {
      eyebrow: { maxlength: 80 }, title: { maxlength: 180 }, body: { maxlength: 1500 }, signature: { maxlength: 180 },
      image: { maxlength: 500 }, imageAlt: { maxlength: 180 }, imageCaption: { maxlength: 120 },
    },
  },
  logo: {
    type: "object",
    fields: {
      eyebrow: { maxlength: 80 }, title: { maxlength: 180 }, body: { maxlength: 1200 },
      image: { maxlength: 500 }, imageAlt: { maxlength: 180 },
      points: { type: "array", length: 3, fields: { title: { maxlength: 100 }, body: { maxlength: 500 } } },
    },
  },
  philosophy: {
    type: "object",
    fields: {
      eyebrow: { maxlength: 80 }, title: { maxlength: 180 }, body: { maxlength: 1500 },
      visualCaption: { maxlength: 120 }, principles: { type: "array", length: 5, maxlength: 160 },
    },
  },
  missionVision: {
    type: "object",
    fields: {
      eyebrow: { maxlength: 80 }, heading: { maxlength: 180 }, missionLabel: { maxlength: 100 },
      missionTitle: { maxlength: 100 }, mission: { maxlength: 1000 }, visionLabel: { maxlength: 100 },
      visionTitle: { maxlength: 100 }, vision: { maxlength: 1000 },
    },
  },
  values: {
    type: "object",
    fields: {
      eyebrow: { maxlength: 80 }, title: { maxlength: 180 },
      items: { type: "array", length: 6, fields: { title: { maxlength: 100 }, description: { maxlength: 300 } } },
    },
  },
  promise: {
    type: "object",
    fields: {
      eyebrow: { maxlength: 80 }, title: { maxlength: 220 }, body: { maxlength: 1000 },
      primaryCta: { maxlength: 100 }, secondaryCta: { maxlength: 120 },
    },
  },
};

function mergeDefaults(defaults, content) {
  if (Array.isArray(defaults)) {
    if (!Array.isArray(content)) return defaults;
    return content.map((value, index) => mergeDefaults(defaults[index] ?? {}, value));
  }
  if (defaults && typeof defaults === "object") {
    return Object.fromEntries(
      Object.entries(defaults).map(([key, value]) => [key, mergeDefaults(value, content?.[key])]),
    );
  }
  return typeof content === typeof defaults ? content : defaults;
}

router.get("/", async (_req, res, next) => {
  try {
    const page = await AboutPage.findOne({ key: "about" }).lean();
    res.json(mergeDefaults(aboutPageDefaults, page?.content));
  } catch (error) {
    next(error);
  }
});

router.put("/", requireAdmin, async (req, res, next) => {
  const issues = validateContent(req.body);
  if (issues.length) return res.status(400).json({ message: "Please correct the About page content.", errors: issues });
  try {
    const page = await AboutPage.findOneAndUpdate(
      { key: "about" },
      { $set: { content: req.body } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    );
    res.json(page.content);
  } catch (error) {
    next(error);
  }
});

router.post("/image", requireAdmin, handleImageUpload, async (req, res, next) => {
  if (!req.file) return res.status(400).json({ message: "Choose an image to upload." });
  try {
    const filename = await saveUploadedImage(req.file, aboutImageDirectory);
    res.status(201).json({ url: `/uploads/about/${filename}` });
  } catch (error) {
    next(error);
  }
});

export default router;
