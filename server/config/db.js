import mongoose from "mongoose";
import Booking from "../models/Booking.js";
import TimeSlot from "../models/TimeSlot.js";

const activeBookingStatuses = ["Pending", "Confirmed", "Rescheduled", "Completed"];

export async function connectDB() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is missing");
  await mongoose.connect(process.env.MONGODB_URI);
  let indexes = [];
  try {
    indexes = await Booking.collection.indexes();
  } catch (error) {
    if (error.code !== 26 && error.codeName !== "NamespaceNotFound") throw error;
  }
  for (const index of indexes) {
    if (
      index.unique &&
      index.key?.date === 1 &&
      index.key?.time === 1 &&
      Object.keys(index.key).length === 2
    ) {
      await Booking.collection.dropIndex(index.name);
      console.log("Removed the legacy unique booking time index");
    }
  }
  const unassignedBookings = await Booking.find({
    status: { $in: activeBookingStatuses },
    $or: [{ assignedSlotId: null }, { assignedSlotId: { $exists: false } }],
  });
  for (const booking of unassignedBookings) {
    const slot = await TimeSlot.findOneAndUpdate(
      { date: booking.date, time: booking.time },
      {
        $setOnInsert: {
          date: booking.date,
          time: booking.time,
          durationMinutes: booking.durationMinutes || 30,
          mode: booking.mode,
          capacity: 1,
          status: "Available",
        },
        $addToSet: { bookingIds: booking._id },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
    if (slot.status !== "Blocked" && slot.bookingIds.length >= slot.capacity) {
      await TimeSlot.updateOne({ _id: slot._id }, { $set: { status: "Booked" } });
    }
    booking.assignedSlotId = slot._id;
    await booking.save();
  }
  if (unassignedBookings.length) {
    console.log(`Linked ${unassignedBookings.length} existing appointments to capacity slots`);
  }
  console.log("MongoDB connected");
}