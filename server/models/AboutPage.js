import mongoose from "mongoose";

const { Schema } = mongoose;
const text = (maxlength) => ({ type: String, required: true, trim: true, maxlength });
const imageFields = {
  image: { type: String, trim: true, maxlength: 500, default: "" },
  imageAlt: text(180),
};

const logoPointSchema = new Schema({
  title: text(100),
  body: text(500),
}, { _id: false });

const valueSchema = new Schema({
  title: text(100),
  description: text(300),
}, { _id: false });

const contentSchema = new Schema({
  hero: new Schema({
    eyebrow: text(80),
    title: text(180),
    body: text(1000),
    discoverLink: text(100),
    ...imageFields,
    imageCaption: text(120),
  }, { _id: false }),
  meaning: new Schema({
    eyebrow: text(80),
    title: text(180),
    body: text(1500),
    signature: text(180),
    ...imageFields,
    imageCaption: text(120),
  }, { _id: false }),
  logo: new Schema({
    eyebrow: text(80),
    title: text(180),
    body: text(1200),
    ...imageFields,
    points: { type: [logoPointSchema], required: true, validate: value => value.length === 3 },
  }, { _id: false }),
  philosophy: new Schema({
    eyebrow: text(80),
    title: text(180),
    body: text(1500),
    visualCaption: text(120),
    principles: { type: [String], required: true, validate: value => value.length === 5 },
  }, { _id: false }),
  missionVision: new Schema({
    eyebrow: text(80),
    heading: text(180),
    missionLabel: text(100),
    missionTitle: text(100),
    mission: text(1000),
    visionLabel: text(100),
    visionTitle: text(100),
    vision: text(1000),
  }, { _id: false }),
  values: new Schema({
    eyebrow: text(80),
    title: text(180),
    items: { type: [valueSchema], required: true, validate: value => value.length === 6 },
  }, { _id: false }),
  promise: new Schema({
    eyebrow: text(80),
    title: text(220),
    body: text(1000),
    primaryCta: text(100),
    secondaryCta: text(120),
  }, { _id: false }),
}, { _id: false });

const aboutPageSchema = new Schema({
  key: { type: String, unique: true, default: "about" },
  content: { type: contentSchema, required: true },
}, { timestamps: true });

export default mongoose.model("AboutPage", aboutPageSchema);
