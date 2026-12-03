import mongoose from "mongoose";
const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, lowercase: true, trim: true },
  phone: String, subject: String,
  message: { type: String, required: true, maxlength: 4000 },
  consent: { type: Boolean, required: true, validate: v => v === true },
  formData: { type: mongoose.Schema.Types.Mixed, default: {} },
  formFieldLabels: { type: mongoose.Schema.Types.Mixed, default: {} },
  status: { type: String, enum: ["New", "In Progress", "Closed"], default: "New" }
}, { timestamps: true });
export default mongoose.model("ContactEnquiry", schema);