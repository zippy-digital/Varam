import mongoose from "mongoose";

const activitySchema = new mongoose.Schema(
  {
    action: { type: String, required: true, trim: true },
    note: { type: String, trim: true, default: "" },
    by: { type: String, trim: true, default: "System" },
    at: { type: Date, default: Date.now },
  },
  { _id: false }
);

const bookingSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    service: { type: String, required: true },
    date: { type: String, required: true },
    time: { type: String, required: true },
    durationMinutes: { type: Number, default: 30, min: 15, max: 240 },
    mode: { type: String, enum: ["Online", "In-person"], required: true },
    message: { type: String, maxlength: 2000 },
    consent: { type: Boolean, required: true, validate: (v) => v === true },
    status: {
      type: String,
      enum: ["Pending", "Confirmed", "Rescheduled", "Cancelled", "Completed", "Rejected"],
      default: "Pending",
    },
    paymentStatus: {
      type: String,
      enum: ["Unpaid", "Paid", "Waived", "Refunded"],
      default: "Unpaid",
    },
    meetingLink: { type: String, trim: true, default: "" },
    location: { type: String, trim: true, default: "" },
    adminNotes: { type: String, maxlength: 4000, default: "" },
    source: {
      type: String,
      enum: ["Website", "Admin", "Phone", "Email"],
      default: "Website",
    },
    assignedSlotId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "TimeSlot",
      default: null,
    },
    activityLog: { type: [activitySchema], default: [] },
  },
  { timestamps: true }
);

bookingSchema.index({ date: 1, time: 1 }, { name: "booking_date_time_lookup" });

export default mongoose.model("Booking", bookingSchema);
