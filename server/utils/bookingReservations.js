import TimeSlot from "../models/TimeSlot.js";

export async function reserveBookingSlot(booking, capacity) {
  let slot;
  try {
    slot = await TimeSlot.findOneAndUpdate(
      { date: booking.date, time: booking.time },
      {
        $setOnInsert: {
          date: booking.date,
          time: booking.time,
          durationMinutes: booking.durationMinutes,
          mode: booking.mode,
          capacity,
          status: "Available",
          bookingIds: [],
        },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );
  } catch (error) {
    if (error.code !== 11000) throw error;
    slot = await TimeSlot.findOne({ date: booking.date, time: booking.time });
    if (!slot) throw error;
  }
  if (slot.status === "Blocked") return null;

  const bookingIds = Array.isArray(slot.bookingIds) ? slot.bookingIds : [];
  if (slot.bookingId && !bookingIds.some(id => String(id) === String(slot.bookingId))) {
    await TimeSlot.updateOne(
      { _id: slot._id, bookingId: slot.bookingId },
      { $addToSet: { bookingIds: slot.bookingId } },
    );
    bookingIds.push(slot.bookingId);
  }
  const alreadyReserved = bookingIds.some(id => String(id) === String(booking._id));
  await TimeSlot.updateOne(
    { _id: slot._id },
    {
      $set: {
        capacity,
        durationMinutes: booking.durationMinutes,
        mode: booking.mode,
      },
    },
  );
  if (bookingIds.length >= capacity && !alreadyReserved) return null;

  const claimed = await TimeSlot.findOneAndUpdate(
    {
      _id: slot._id,
      status: { $ne: "Blocked" },
      $or: [
        { bookingIds: booking._id },
        {
          $expr: {
            $lt: [
              { $size: { $ifNull: ["$bookingIds", []] } },
              { $ifNull: ["$capacity", 1] },
            ],
          },
        },
      ],
    },
    {
      $addToSet: { bookingIds: booking._id },
      $set: {
        durationMinutes: booking.durationMinutes,
        mode: booking.mode,
        capacity,
      },
    },
    { new: true },
  );
  if (!claimed) return null;

  const count = { $size: { $ifNull: ["$bookingIds", []] } };
  await TimeSlot.updateOne(
    { _id: claimed._id, status: { $ne: "Blocked" }, $expr: { $gte: [count, capacity] } },
    { $set: { status: "Booked" } },
  );
  await TimeSlot.updateOne(
    { _id: claimed._id, status: { $ne: "Blocked" }, $expr: { $lt: [count, capacity] } },
    { $set: { status: "Available" } },
  );
  return claimed._id;
}

export async function releaseBookingSlot(booking) {
  if (!booking) return;
  const filter = booking.assignedSlotId
    ? { _id: booking.assignedSlotId }
    : { date: booking.date, time: booking.time };
  const slot = await TimeSlot.findOne(filter);
  if (!slot) return;

  await TimeSlot.updateOne(filter, { $pull: { bookingIds: booking._id } });
  await TimeSlot.updateOne(
    { ...filter, bookingId: booking._id },
    { $set: { bookingId: null } },
  );
  const count = { $size: { $ifNull: ["$bookingIds", []] } };
  await TimeSlot.updateOne(
    { ...filter, status: { $ne: "Blocked" }, $expr: { $lt: [count, { $ifNull: ["$capacity", 1] }] } },
    { $set: { status: "Available" } },
  );
  await TimeSlot.updateOne(
    { ...filter, status: { $ne: "Blocked" }, $expr: { $gte: [count, { $ifNull: ["$capacity", 1] }] } },
    { $set: { status: "Booked" } },
  );
}
