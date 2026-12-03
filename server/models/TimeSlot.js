import mongoose from "mongoose";

const timeSlotSchema = new mongoose.Schema(
  {
    date: { type: String, required: true, trim: true },
    time: { type: String, required: true, trim: true },
    durationMinutes: { type: Number, default: 30, min: 15, max: 240 },
    capacity: { type: Number, default: 1, min: 1, max: 100 },
    bookingIds: [{
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
    }],
    mode: {
      type: String,
      enum: ["Online", "In-person", "Both"],
      default: "Both",
    },
    status: {
      type: String,
      enum: ["Available", "Booked", "Blocked"],
      default: "Available",
    },
    label: { type: String, trim: true, maxlength: 80, default: "" },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      default: null,
    },
  },
  { timestamps: true }
);

timeSlotSchema.index({ date: 1, time: 1 }, { unique: true });

export default mongoose.model("TimeSlot", timeSlotSchema);
