import mongoose from "mongoose";

const pageContentSchema = new mongoose.Schema({
  key: { type: String, required: true, enum: ["home", "approach"], unique: true },
  sections: { type: [mongoose.Schema.Types.Mixed], required: true, default: [] },
}, { timestamps: true });

export default mongoose.model("PageContent", pageContentSchema);
