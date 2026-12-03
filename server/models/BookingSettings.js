import mongoose from "mongoose";

const weeklyHoursSchema = new mongoose.Schema({
  day: { type: Number, required: true, min: 0, max: 6 },
  open: { type: Boolean, default: false },
  startTime: { type: String, required: true },
  endTime: { type: String, required: true },
}, { _id: false });

const blockedRangeSchema = new mongoose.Schema({
  date: { type: String, required: true },
  startTime: { type: String, required: true },
  endTime: { type: String, required: true },
  label: { type: String, trim: true, maxlength: 80, default: "" },
});

const bookingSettingsSchema = new mongoose.Schema({
  key: { type: String, unique: true, default: "availability" },
  timezone: { type: String, default: "Asia/Kolkata" },
  weeklyHours: { type: [weeklyHoursSchema], required: true },
  sessionDurations: { type: [Number], required: true },
  capacityPerSlot: { type: Number, required: true, min: 1, max: 100, default: 1 },
  blockedRanges: { type: [blockedRangeSchema], default: [] },
}, { timestamps: true });

export default mongoose.model("BookingSettings", bookingSettingsSchema);
