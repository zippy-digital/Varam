import { Router } from "express";
import PageContent from "../models/PageContent.js";
import { requireAdmin } from "../middleware/auth.js";
import { handleImageUpload, saveUploadedImage } from "../utils/imageUploads.js";
import { pageImageDirectory } from "../config/uploads.js";

const router = Router();
const pageKeys = new Set(["home", "approach"]);
const sectionTypes = new Set([
  "homeHero",
  "homeAffirmation",
  "homeApproach",
  "homeServices",
  "homeLogo",
  "homeMission",
  "homePromise",
  "approachOverview",
  "approachPromise",
  "text",
  "imageText",
  "cards",
  "quote",
  "cta",
]);
const uploadedImagePath = /^\/uploads\/pages\/[0-9a-f-]+\.(jpg|png|webp|avif)$/i;
const staticImagePath = /^\/images\/[a-z0-9._/-]+\.(jpg|jpeg|png|webp|avif|svg)$/i;

function isValidImagePath(value) {
  return value === "" || (
    typeof value === "string" &&
    !value.split("/").includes("..") &&
    (uploadedImagePath.test(value) || staticImagePath.test(value))
  );
}

function validateSectionValue(value, path, issues, depth = 0) {
  const fieldName = path.split(".").pop();
  if (fieldName === "image" && !isValidImagePath(value)) {
    issues.push(`${path} must use a supported uploaded or site image.`);
    return;
  }
  if (/href$/i.test(fieldName) && (typeof value !== "string" || (value && !/^\/(?!\/)/.test(value)))) {
    issues.push(`${path} must be a site-relative link.`);
    return;
  }
  if (depth > 8) {
    issues.push(`${path} is nested too deeply.`);
    return;
  }
  if (typeof value === "string") {
    if (value.length > 5000) issues.push(`${path} must be 5,000 characters or fewer.`);
    return;
  }
  if (value === null || typeof value === "number" || typeof value === "boolean") return;
  if (Array.isArray(value)) {
    if (value.length > 30) {
      issues.push(`${path} can contain at most 30 items.`);
      return;
    }
    value.forEach((item, index) => validateSectionValue(item, `${path}.${index}`, issues, depth + 1));
    return;
  }
  if (typeof value === "object") {
    for (const [key, nestedValue] of Object.entries(value)) {
      validateSectionValue(nestedValue, `${path}.${key}`, issues, depth + 1);
    }
    return;
  }
  issues.push(`${path} has an unsupported value.`);
}

export function validateSections(sections) {
  const issues = [];
  if (!Array.isArray(sections) || sections.length < 1 || sections.length > 30) {
    return ["A page must contain between 1 and 30 sections."];
  }
  const ids = new Set();
  sections.forEach((section, index) => {
    const path = `sections.${index}`;
    if (!section || typeof section !== "object" || Array.isArray(section)) {
      issues.push(`${path} must be a section object.`);
      return;
    }
    if (typeof section.id !== "string" || !/^[a-zA-Z0-9_-]{1,60}$/.test(section.id) || ids.has(section.id)) {
      issues.push(`${path}.id must be unique and use letters, numbers, hyphens, or underscores.`);
    } else {
      ids.add(section.id);
    }
    if (!sectionTypes.has(section.type)) issues.push(`${path}.type is not supported.`);
    validateSectionValue(section, path, issues);
  });
  if (JSON.stringify(sections).length > 150000) issues.push("Page content is too large.");
  return issues;
}

router.get("/:key", async (req, res, next) => {
  if (!pageKeys.has(req.params.key)) return res.status(404).json({ message: "Page not found." });
  try {
    const page = await PageContent.findOne({ key: req.params.key }).lean();
    res.json(page ? { key: page.key, sections: page.sections } : null);
  } catch (error) {
    next(error);
  }
});

router.put("/:key", requireAdmin, async (req, res, next) => {
  if (!pageKeys.has(req.params.key)) return res.status(404).json({ message: "Page not found." });
  const issues = validateSections(req.body?.sections);
  if (issues.length) return res.status(400).json({ message: "Please correct the page sections.", errors: issues });
  try {
    const page = await PageContent.findOneAndUpdate(
      { key: req.params.key },
      { $set: { sections: req.body.sections } },
      { new: true, upsert: true, runValidators: true },
    );
    res.json({ key: page.key, sections: page.sections });
  } catch (error) {
    next(error);
  }
});

router.post("/image", requireAdmin, handleImageUpload, async (req, res, next) => {
  if (!req.file) return res.status(400).json({ message: "Choose an image to upload." });
  try {
    const filename = await saveUploadedImage(req.file, pageImageDirectory);
    res.status(201).json({ url: `/uploads/pages/${filename}` });
  } catch (error) {
    next(error);
  }
});

export default router;
