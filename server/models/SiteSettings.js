import mongoose from "mongoose";

const { Schema } = mongoose;

const navigationLinkSchema = new Schema({
  label: { type: String, required: true, trim: true, maxlength: 40 },
  path: { type: String, required: true, enum: ["/", "/about", "/services", "/approach", "/contact", "/book"] },
}, { _id: false });

const siteSettingsSchema = new Schema({
  key: { type: String, unique: true, default: "site" },
  brand: {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    tagline: { type: String, required: true, trim: true, maxlength: 80 },
    logoImage: { type: String, trim: true, maxlength: 500, default: "" },
    logoAlt: { type: String, required: true, trim: true, maxlength: 120 },
  },
  navigation: {
    links: {
      type: [navigationLinkSchema],
      required: true,
      validate: value => value.length > 0 && value.length <= 6,
    },
    ctaLabel: { type: String, required: true, trim: true, maxlength: 40 },
    ctaPath: { type: String, required: true, enum: ["/", "/about", "/services", "/approach", "/contact", "/book"] },
  },
  contactForm: { type: Schema.Types.Mixed },
}, { timestamps: true });

export default mongoose.model("SiteSettings", siteSettingsSchema);
