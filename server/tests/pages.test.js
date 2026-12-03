import test from "node:test";
import assert from "node:assert/strict";
import { validateSections } from "../routes/pages.js";

test("accepts supported page sections and local image paths", () => {
  const issues = validateSections([
    {
      id: "home-hero",
      type: "homeHero",
      image: "/images/reset-button.jpg",
      primaryCta: "Begin",
      primaryHref: "/contact",
    },
    {
      id: "custom-image",
      type: "imageText",
      image: "/uploads/pages/01234567-89ab-cdef-0123-456789abcdef.webp",
      body: "A new section",
    },
  ]);

  assert.deepEqual(issues, []);
});

test("rejects duplicate section ids, unknown types, and external image URLs", () => {
  const issues = validateSections([
    { id: "same", type: "homeHero", image: "https://example.com/image.jpg" },
    { id: "same", type: "not-a-section" },
  ]);

  assert.equal(issues.some((issue) => issue.includes("id must be unique")), true);
  assert.equal(issues.some((issue) => issue.includes("type is not supported")), true);
  assert.equal(issues.some((issue) => issue.includes("supported uploaded or site image")), true);
});
