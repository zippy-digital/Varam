import mongoose from "mongoose";
const serviceSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  slug: { type: String, required: true, unique: true, lowercase: true },
  description: { type: String, required: true, maxlength: 1000 },
  details: { type: String, default: "", maxlength: 10000 },
  image: { type: String, default: "", maxlength: 500 },
  published: { type: Boolean, default: true },
  order: { type: Number, default: 0 }
}, { timestamps: true });
export default mongoose.model("Service", serviceSchema);