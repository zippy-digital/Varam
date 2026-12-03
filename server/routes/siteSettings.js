import { Router } from "express";
import { brandImageDirectory } from "../config/uploads.js";
import { requireAdmin } from "../middleware/auth.js";
import SiteSettings from "../models/SiteSettings.js";
import siteSettingsDefaults from "../data/siteSettingsDefaults.js";
import contactFormDefaults from "../data/contactFormDefaults.js";
import { handleImageUpload, saveUploadedImage } from "../utils/imageUploads.js";

const router = Router();
const allowedPaths = new Set(["/", "/about", "/services", "/approach", "/contact", "/book"]);

function isText(value, maxLength) {
  return typeof value === "string" && value.trim().length > 0 && value.length <= maxLength;
}

function validateSettings(settings) {
  if (!settings || typeof settings !== "object" || Array.isArray(settings)) return "Settings must be an object.";
  const { brand, navigation } = settings;
  if (!brand || !isText(brand.name, 60) || !isText(brand.tagline, 80) || !isText(brand.logoAlt, 120)) {
    return "Enter a brand name, tagline and logo description within the character limits.";
  }
  if (typeof brand.logoImage !== "string" || brand.logoImage.length > 500 ||
      (brand.logoImage && !/^\/uploads\/brand\/[a-f0-9-]+\.(jpg|png|webp|avif)$/.test(brand.logoImage))) {
    return "Choose a valid uploaded logo image.";
  }
  if (!navigation || !Array.isArray(navigation.links) || navigation.links.length < 1 || navigation.links.length > 6) {
    return "Add between one and six navigation links.";
  }
  if (!isText(navigation.ctaLabel, 40) || !allowedPaths.has(navigation.ctaPath)) {
    return "Enter a valid button label and choose one of the available site pages.";
  }
  for (const [index, link] of navigation.links.entries()) {
    if (!link || !isText(link.label, 40) || !allowedPaths.has(link.path)) {
      return `Navigation link ${index + 1} needs a label and a valid site page.`;
    }
  }
  return "";
}

function withDefaults(settings) {
  return {
    brand: { ...siteSettingsDefaults.brand, ...settings?.brand },
    navigation: {
      ...siteSettingsDefaults.navigation,
      ...settings?.navigation,
      links: Array.isArray(settings?.navigation?.links)
        ? settings.navigation.links
        : siteSettingsDefaults.navigation.links,
    },
    contactForm: {
      ...contactFormDefaults,
      ...settings?.contactForm,
      fields: Array.isArray(settings?.contactForm?.fields)
        ? settings.contactForm.fields
        : contactFormDefaults.fields,
      topics: Array.isArray(settings?.contactForm?.topics)
        ? settings.contactForm.topics
        : contactFormDefaults.topics,
    },
  };
}

const CONTACT_TEXT_FIELDS = [
  "eyebrow", "heading", "intro", "topicsLabel", "emailLabel", "emailAddress",
  "responseLabel", "responseText", "privacyLabel", "privacyText",
  "approachText", "approachLinkLabel", "formBrand", "successTitle",
  "successMessage", "submitLabel", "submitHint", "consentText",
  "replyPreferenceLabel", "sendAnotherLabel", "servicesLinkLabel",
];
const REQUIRED_CONTACT_FIELDS = { name: "text", email: "email", message: "textarea", consent: "checkbox" };

function validateContactForm(form) {
  if (!form || typeof form !== "object" || Array.isArray(form)) return "Contact form settings must be an object.";
  for (const key of CONTACT_TEXT_FIELDS) {
    if (typeof form[key] !== "string" || form[key].trim().length === 0 || form[key].length > 1000) {
      return `Enter valid text for ${key}.`;
    }
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.emailAddress)) return "Enter a valid contact email address.";
  if (!Array.isArray(form.topics) || form.topics.length > 12 ||
      form.topics.some((topic) => typeof topic !== "string" || !topic.trim() || topic.length > 80)) {
    return "Add up to twelve valid contact topics.";
  }
  if (!Array.isArray(form.replyOptions) || form.replyOptions.length !== 3 ||
      form.replyOptions.some(option => typeof option !== "string" || !option.trim() || option.length > 40)) {
    return "Enter three valid reply preference options.";
  }
  if (!Array.isArray(form.fields) || form.fields.length < Object.keys(REQUIRED_CONTACT_FIELDS).length || form.fields.length > 20) {
    return "Add between four and twenty contact form fields.";
  }
  const keys = new Set();
  for (const field of form.fields) {
    if (!field || typeof field !== "object" ||
        !/^[a-z][a-z0-9_]{1,39}$/.test(field.key) ||
        keys.has(field.key) ||
        typeof field.label !== "string" || !field.label.trim() || field.label.length > 80 ||
        typeof field.placeholder !== "string" || field.placeholder.length > 200 ||
        !["text", "email", "tel", "textarea", "select", "checkbox"].includes(field.type) ||
        typeof field.required !== "boolean" || typeof field.enabled !== "boolean") {
      return "Check each contact field's key, label, type, placeholder and settings.";
    }
    keys.add(field.key);
    if (REQUIRED_CONTACT_FIELDS[field.key] &&
        (field.type !== REQUIRED_CONTACT_FIELDS[field.key] || !field.enabled || !field.required)) {
      return `${field.key} must remain enabled and required.`;
    }
    if (field.type === "select" &&
        (!Array.isArray(field.options) || field.options.length < 1 || field.options.length > 20 ||
          field.options.some((option) => typeof option !== "string" || !option.trim() || option.length > 80))) {
      return `Add valid choices for ${field.label}.`;
    }
  }
  for (const key of Object.keys(REQUIRED_CONTACT_FIELDS)) {
    if (!keys.has(key)) return `The ${key} field cannot be removed.`;
  }
  return "";
}

router.get("/", async (_req, res, next) => {
  try {
    const settings = await SiteSettings.findOne({ key: "site" }).lean();
    res.json(withDefaults(settings));
  } catch (error) {
    next(error);
  }
});

router.put("/contact-form", requireAdmin, async (req, res, next) => {
  const message = validateContactForm(req.body);
  if (message) return res.status(400).json({ message });
  try {
    const settings = await SiteSettings.findOneAndUpdate(
      { key: "site" },
      { $set: { contactForm: req.body } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    ).lean();
    res.json(withDefaults(settings).contactForm);
  } catch (error) {
    next(error);
  }
});

router.put("/", requireAdmin, async (req, res, next) => {
  const message = validateSettings(req.body);
  if (message) return res.status(400).json({ message });
  try {
    const settings = await SiteSettings.findOneAndUpdate(
      { key: "site" },
      { $set: { brand: req.body.brand, navigation: req.body.navigation } },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    ).lean();
    res.json(withDefaults(settings));
  } catch (error) {
    next(error);
  }
});

router.post("/logo", requireAdmin, handleImageUpload, async (req, res, next) => {
  if (!req.file) return res.status(400).json({ message: "Choose an image to upload." });
  try {
    const filename = await saveUploadedImage(req.file, brandImageDirectory);
    res.status(201).json({ url: `/uploads/brand/${filename}` });
  } catch (error) {
    next(error);
  }
});

export default router;
