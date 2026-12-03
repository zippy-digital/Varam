import { Router } from "express";
import { body, validationResult } from "express-validator";
import { requireAdmin, requireAdminOrGuest } from "../middleware/auth.js";
import Booking from "../models/Booking.js";
import TimeSlot from "../models/TimeSlot.js";
import BookingSettings from "../models/BookingSettings.js";
import { getBookingSettings } from "../utils/bookingSettings.js";
import { reserveBookingSlot, releaseBookingSlot } from "../utils/bookingReservations.js";
import {
  getDateTimeInTimezone,
  getSlotAvailabilityDiagnostics,
  minutesToTime,
  timeToMinutes,
} from "../utils/availability.js";

const router = Router();

const ACTIVE_STATUSES = ["Pending", "Confirmed", "Rescheduled", "Completed"];
const ALL_STATUSES = ["Pending", "Confirmed", "Rescheduled", "Cancelled", "Completed", "Rejected"];
const PAYMENT_STATUSES = ["Unpaid", "Paid", "Waived", "Refunded"];

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ message: "Please check the submitted details", errors: errors.array() });
  }
  next();
};

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function validateBookingSettings(settings) {
  if (!settings || !Array.isArray(settings.weeklyHours) || settings.weeklyHours.length !== 7) {
    return "Set opening hours for all seven days.";
  }
  const days = new Set();
  for (const hours of settings.weeklyHours) {
    if (!Number.isInteger(hours.day) || hours.day < 0 || hours.day > 6 ||
        days.has(hours.day) || typeof hours.open !== "boolean" ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(hours.startTime) ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(hours.endTime) ||
        (hours.open && timeToMinutes(hours.endTime) <= timeToMinutes(hours.startTime))) {
      return "Check each day's opening and closing times.";
    }
    days.add(hours.day);
  }
  if (!Array.isArray(settings.sessionDurations) || settings.sessionDurations.length < 1 ||
      settings.sessionDurations.length > 8 ||
      settings.sessionDurations.some(value => !Number.isInteger(value) || value < 15 || value > 240 || value % 15 !== 0) ||
      new Set(settings.sessionDurations).size !== settings.sessionDurations.length) {
    return "Choose one to eight unique session durations in 15-minute increments.";
  }
  if (!Number.isInteger(settings.capacityPerSlot) || settings.capacityPerSlot < 1 || settings.capacityPerSlot > 100) {
    return "Slot capacity must be between 1 and 100.";
  }
  if (!Array.isArray(settings.blockedRanges) || settings.blockedRanges.length > 500) {
    return "Add no more than 500 blocked time ranges.";
  }
  for (const range of settings.blockedRanges) {
    if (!validDate(range.date) ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(range.startTime) ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(range.endTime) ||
        timeToMinutes(range.endTime) <= timeToMinutes(range.startTime) ||
        typeof range.label !== "string" || range.label.length > 80) {
      return "Check each blocked date and time range.";
    }
  }
  return "";
}

async function syncSlotForBooking(booking) {
  const settings = await getBookingSettings();
  const slotId = await reserveBookingSlot(booking, settings.capacityPerSlot);
  if (!slotId) {
    const error = new Error("That time slot is full or blocked.");
    error.status = 409;
    throw error;
  }
  return slotId;
}

router.get("/settings", requireAdminOrGuest, async (_req, res, next) => {
  try {
    res.json(await getBookingSettings());
  } catch (err) {
    next(err);
  }
});

router.get("/availability", requireAdminOrGuest, async (req, res, next) => {
  try {
    const { date, durationMinutes } = req.query;
    const duration = Number(durationMinutes);
    if (!validDate(date) || !Number.isInteger(duration)) {
      return res.status(400).json({ message: "Choose a valid date and session duration." });
    }

    const settings = await getBookingSettings();
    if (!settings.sessionDurations.includes(duration)) {
      return res.status(400).json({ message: "Choose one of the configured session durations." });
    }

    const [bookings, timeSlots] = await Promise.all([
      Booking.find({ date }, "date time durationMinutes status"),
      TimeSlot.find({ date }, "date time durationMinutes status label bookingId bookingIds"),
    ]);
    res.json(getSlotAvailabilityDiagnostics({
      date,
      durationMinutes: duration,
      settings,
      bookings,
      timeSlots,
    }));
  } catch (err) {
    next(err);
  }
});

router.put("/settings", requireAdmin, async (req, res, next) => {
  const message = validateBookingSettings(req.body);
  if (message) return res.status(400).json({ message });
  try {
    const settings = await BookingSettings.findOneAndUpdate(
      { key: "availability" },
      {
        $set: {
          weeklyHours: req.body.weeklyHours,
          sessionDurations: req.body.sessionDurations,
          capacityPerSlot: req.body.capacityPerSlot,
          blockedRanges: req.body.blockedRanges,
        },
        $setOnInsert: { timezone: "Asia/Kolkata" },
      },
      { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true },
    ).lean();
    res.json(settings);
  } catch (err) {
    next(err);
  }
});

// GET /api/appointments - full overview of bookings + slots + summary
router.get("/", requireAdminOrGuest, async (req, res, next) => {
  try {
    const { status, date, search } = req.query;
    const filter = {};
    if (status && status !== "All") filter.status = status;
    if (date) filter.date = date;
    if (search?.trim()) {
      const rx = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ name: rx }, { email: rx }, { phone: rx }, { service: rx }];
    }

    const [appointments, slots, allBookings, bookingSettings] = await Promise.all([
      Booking.find(filter).sort({ date: 1, time: 1, createdAt: -1 }),
      TimeSlot.find().sort({ date: 1, time: 1 }),
      Booking.find({}, "status date time"),
      getBookingSettings(),
    ]);

    const today = getDateTimeInTimezone(bookingSettings.timezone).date;
    const activeBookings = allBookings.filter(booking => ACTIVE_STATUSES.includes(booking.status));
    const summary = {
      total: allBookings.length,
      pending: allBookings.filter((b) => b.status === "Pending").length,
      confirmed: allBookings.filter((b) => b.status === "Confirmed" || b.status === "Rescheduled").length,
      completed: allBookings.filter((b) => b.status === "Completed").length,
      cancelled: allBookings.filter((b) => b.status === "Cancelled" || b.status === "Rejected").length,
      todayCount: allBookings.filter((b) => b.date === today && ACTIVE_STATUSES.includes(b.status)).length,
      availableSlots: slots.filter(slot => {
        if (slot.status === "Blocked" || slot.date < today) return false;
        const activeAtTime = activeBookings.filter(booking =>
          booking.date === slot.date && booking.time === slot.time).length;
        const registered = Math.max(
          activeAtTime,
          slot.bookingIds?.length || 0,
          slot.bookingId ? 1 : 0,
        );
        return registered < bookingSettings.capacityPerSlot;
      }).length,
    };

    res.json({ appointments, slots, summary });
  } catch (err) {
    next(err);
  }
});

// POST /api/appointments - admin creates a booking & assigns a time slot
router.post(
  "/",
  requireAdmin,
  [
    body("name").trim().notEmpty().isLength({ max: 120 }),
    body("email").isEmail().normalizeEmail(),
    body("phone").trim().notEmpty(),
    body("service").trim().notEmpty(),
    body("date").isISO8601({ strict: true }),
    body("time").matches(/^([01]\d|2[0-3]):[0-5]\d$/),
    body("durationMinutes").optional().isInt({ min: 15, max: 240 }),
    body("mode").isIn(["Online", "In-person"]),
  ],
  validate,
  async (req, res, next) => {
    let createdBooking;
    let createdSlotId;
    try {
      const {
        name,
        email,
        phone,
        service,
        date,
        time,
        durationMinutes = 30,
        mode,
        status = "Confirmed",
        paymentStatus = "Unpaid",
        meetingLink = "",
        location = "",
        adminNotes = "",
        message = "",
        source = "Admin",
      } = req.body;

      const booking = new Booking({
        name,
        email,
        phone,
        service,
        date,
        time,
        durationMinutes,
        mode,
        message,
        consent: true,
        status: ALL_STATUSES.includes(status) ? status : "Confirmed",
        paymentStatus: PAYMENT_STATUSES.includes(paymentStatus) ? paymentStatus : "Unpaid",
        meetingLink,
        location,
        adminNotes,
        source,
        activityLog: [
          {
            action: `Created (${status})`,
            note: `Assigned slot ${date} at ${time} (${mode})`,
            by: req.admin.email || "Admin",
          },
        ],
      });
      createdBooking = booking;

      if (ACTIVE_STATUSES.includes(booking.status)) {
        createdSlotId = await syncSlotForBooking(booking);
        booking.assignedSlotId = createdSlotId;
      }

      await booking.save();
      res.status(201).json(booking);
    } catch (err) {
      if (createdSlotId && createdBooking) {
        await releaseBookingSlot({ ...createdBooking.toObject(), assignedSlotId: createdSlotId });
      }
      if (err.status === 409 || err.code === 11000) {
        return res.status(409).json({ message: err.message || "That date and time slot is full." });
      }
      next(err);
    }
  }
);

// PATCH /api/appointments/:id - update status, reassign slot, notes, meeting link, payment
router.patch("/:id", requireAdmin, async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: "Appointment not found" });

    const {
      status,
      date,
      time,
      durationMinutes,
      mode,
      service,
      paymentStatus,
      meetingLink,
      location,
      adminNotes,
    } = req.body;

    const changes = [];
    const oldDate = booking.date;
    const oldTime = booking.time;
    const oldStatus = booking.status;
    const oldBooking = {
      _id: booking._id,
      date: booking.date,
      time: booking.time,
      assignedSlotId: booking.assignedSlotId,
      durationMinutes: booking.durationMinutes,
      mode: booking.mode,
    };

    const nextDate = date || booking.date;
    const nextTime = time || booking.time;
    const nextStatus = status && ALL_STATUSES.includes(status) ? status : booking.status;
    const slotChanged = nextDate !== oldDate || nextTime !== oldTime;
    const becomingActive = ACTIVE_STATUSES.includes(nextStatus);
    const becomingInactive = !ACTIVE_STATUSES.includes(nextStatus);

    if (slotChanged) {
      booking.date = nextDate;
      booking.time = nextTime;
      changes.push(`Rescheduled from ${oldDate} ${oldTime} to ${nextDate} ${nextTime}`);
    }

    if (status && status !== oldStatus && ALL_STATUSES.includes(status)) {
      booking.status = status;
      changes.push(`Status changed: ${oldStatus} → ${status}`);
    }

    const durationChanged = durationMinutes !== undefined && Number(durationMinutes) !== booking.durationMinutes;
    if (durationChanged) {
      booking.durationMinutes = Number(durationMinutes);
      changes.push(`Duration set to ${booking.durationMinutes} min`);
    }
    if (mode && mode !== booking.mode) {
      booking.mode = mode;
      changes.push(`Mode changed to ${mode}`);
    }
    if (service && service !== booking.service) {
      booking.service = service;
      changes.push(`Service updated to ${service}`);
    }
    if (paymentStatus && PAYMENT_STATUSES.includes(paymentStatus) && paymentStatus !== booking.paymentStatus) {
      booking.paymentStatus = paymentStatus;
      changes.push(`Payment marked ${paymentStatus}`);
    }
    if (meetingLink !== undefined && meetingLink !== booking.meetingLink) {
      booking.meetingLink = meetingLink;
      changes.push(meetingLink ? "Meeting link updated" : "Meeting link cleared");
    }
    if (location !== undefined && location !== booking.location) {
      booking.location = location;
      changes.push(location ? "Location updated" : "Location cleared");
    }
    if (adminNotes !== undefined && adminNotes !== booking.adminNotes) {
      booking.adminNotes = adminNotes;
      changes.push("Admin notes updated");
    }

    let newlyReservedSlotId = null;
    if (becomingInactive) {
      await releaseBookingSlot(oldBooking);
      booking.assignedSlotId = null;
    } else if (slotChanged || !ACTIVE_STATUSES.includes(oldStatus) || !booking.assignedSlotId || durationChanged) {
      newlyReservedSlotId = await syncSlotForBooking(booking);
      booking.assignedSlotId = newlyReservedSlotId;
    }

    if (changes.length > 0) {
      booking.activityLog.push({
        action: status && status !== oldStatus ? status : "Updated",
        note: changes.join(" · "),
        by: req.admin.email || "Admin",
      });
    }

    try {
      await booking.save();
    } catch (error) {
      if (newlyReservedSlotId && String(newlyReservedSlotId) !== String(oldBooking.assignedSlotId || "")) {
        await releaseBookingSlot({ ...booking.toObject(), assignedSlotId: newlyReservedSlotId });
      }
      if (becomingInactive && ACTIVE_STATUSES.includes(oldStatus)) {
        const restoredSlotId = await syncSlotForBooking(oldBooking);
        booking.assignedSlotId = restoredSlotId;
      }
      throw error;
    }
    if (slotChanged && ACTIVE_STATUSES.includes(oldStatus) && oldBooking.assignedSlotId) {
      await releaseBookingSlot(oldBooking);
    }
    res.json(booking);
  } catch (err) {
    if (err.status === 409 || err.code === 11000) {
      return res.status(409).json({ message: err.message || "That date and time slot is full." });
    }
    next(err);
  }
});

// DELETE /api/appointments/:id
router.delete("/:id", requireAdmin, async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: "Appointment not found" });
    await booking.deleteOne();
    await releaseBookingSlot(booking);
    res.json({ message: "Appointment deleted" });
  } catch (err) {
    next(err);
  }
});

// GET /api/appointments/slots
router.get("/slots", requireAdminOrGuest, async (req, res, next) => {
  try {
    const { from, to } = req.query;
    const filter = {};
    if (from || to) {
      filter.date = {};
      if (from) filter.date.$gte = from;
      if (to) filter.date.$lte = to;
    }
    const slots = await TimeSlot.find(filter).sort({ date: 1, time: 1 });
    res.json(slots);
  } catch (err) {
    next(err);
  }
});

// POST /api/appointments/slots - create single slot or bulk-generate slots for a date
router.post("/slots", requireAdmin, async (req, res, next) => {
  try {
    const {
      date,
      time,
      startTime,
      endTime,
      intervalMinutes = 60,
      durationMinutes = 30,
      mode = "Both",
      label = "",
    } = req.body;

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({ message: "A valid date (YYYY-MM-DD) is required." });
    }

    const timesToCreate = [];
    if (startTime && endTime) {
      const start = timeToMinutes(startTime);
      const end = timeToMinutes(endTime);
      const step = Math.max(15, Number(intervalMinutes) || 60);
      if (end <= start) {
        return res.status(400).json({ message: "End time must be after start time." });
      }
      for (let t = start; t < end; t += step) {
        timesToCreate.push(minutesToTime(t));
      }
    } else if (time && /^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
      timesToCreate.push(time);
    } else {
      return res.status(400).json({ message: "Provide a valid time or start/end time range." });
    }

    const created = [];
    let skipped = 0;
    const settings = await getBookingSettings();

    for (const slotTime of timesToCreate) {
      const exists = await TimeSlot.exists({ date, time: slotTime });
      if (exists) {
        skipped += 1;
        continue;
      }
      const slot = await TimeSlot.create({
        date,
        time: slotTime,
        durationMinutes: Number(durationMinutes) || 30,
        mode,
        label,
        capacity: settings.capacityPerSlot,
        status: "Available",
      });
      created.push(slot);
    }

    res.status(201).json({
      created,
      skipped,
      message: `Added ${created.length} slot${created.length === 1 ? "" : "s"}${
        skipped ? ` (${skipped} already existed)` : ""
      }.`,
    });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/appointments/slots/:id - block/unblock or edit slot
router.patch("/slots/:id", requireAdmin, async (req, res, next) => {
  try {
    const slot = await TimeSlot.findById(req.params.id);
    if (!slot) return res.status(404).json({ message: "Time slot not found" });

    const { status, mode, durationMinutes, label } = req.body;
    if (status === "Available") {
      const settings = await getBookingSettings();
      const activeCount = await Booking.countDocuments({
        date: slot.date,
        time: slot.time,
        status: { $in: ACTIVE_STATUSES },
      });
      if (activeCount >= settings.capacityPerSlot) {
        return res.status(409).json({ message: "This slot is at capacity. Increase capacity or cancel a linked appointment first." });
      }
      slot.capacity = settings.capacityPerSlot;
      slot.status = "Available";
    } else if (status === "Blocked") {
      slot.status = "Blocked";
    }
    if (mode && ["Online", "In-person", "Both"].includes(mode)) slot.mode = mode;
    if (durationMinutes !== undefined) slot.durationMinutes = Number(durationMinutes);
    if (label !== undefined) slot.label = label;

    await slot.save();
    res.json(slot);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/appointments/slots/:id
router.delete("/slots/:id", requireAdmin, async (req, res, next) => {
  try {
    const slot = await TimeSlot.findById(req.params.id);
    if (!slot) return res.status(404).json({ message: "Time slot not found" });
    if (slot.status === "Booked" || slot.bookingIds.length > 0 || slot.bookingId) {
      return res.status(409).json({ message: "Cannot delete a booked slot. Cancel or reschedule the appointment first." });
    }
    await slot.deleteOne();
    res.json({ message: "Time slot deleted" });
  } catch (err) {
    next(err);
  }
});

export default router;
