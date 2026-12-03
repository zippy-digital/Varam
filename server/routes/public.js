import { Router } from "express";
import { body, validationResult } from "express-validator";
import Booking from "../models/Booking.js";
import ContactEnquiry from "../models/ContactEnquiry.js";
import TimeSlot from "../models/TimeSlot.js";
import SiteSettings from "../models/SiteSettings.js";
import { getBookingSettings } from "../utils/bookingSettings.js";
import { reserveBookingSlot, releaseBookingSlot } from "../utils/bookingReservations.js";
import { getAvailableSlots, getDateTimeInTimezone } from "../utils/availability.js";
import contactFormDefaults from "../data/contactFormDefaults.js";
const router = Router();
const validate = (req,res,next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ message: "Please check the submitted details", errors: errors.array() });
  next();
};
router.get("/booking-options", async (_req, res, next) => {
  try {
    const settings = await getBookingSettings();
    res.json({ sessionDurations: settings.sessionDurations, timezone: settings.timezone });
  } catch (err) { next(err); }
});

router.get("/calendar", async (req, res, next) => {
  try {
    const { month } = req.query;
    const match = /^(\d{4})-(\d{2})$/.exec(month || "");
    if (!match || Number(match[2]) < 1 || Number(match[2]) > 12) {
      return res.status(400).json({ message: "Choose a valid calendar month." });
    }

    const year = Number(match[1]);
    const monthNumber = Number(match[2]);
    const firstDate = `${month}-01`;
    const lastDay = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
    const lastDate = `${month}-${String(lastDay).padStart(2, "0")}`;
    const settings = await getBookingSettings();
    const [bookings, timeSlots] = await Promise.all([
      Booking.find({ date: { $gte: firstDate, $lte: lastDate } }, "date time durationMinutes status"),
      TimeSlot.find({ date: { $gte: firstDate, $lte: lastDate } }, "date time durationMinutes status bookingId bookingIds"),
    ]);

    const availableDates = [];
    for (let day = 1; day <= lastDay; day += 1) {
      const date = `${month}-${String(day).padStart(2, "0")}`;
      const hasAvailability = settings.sessionDurations.some(durationMinutes =>
        getAvailableSlots({
          date,
          durationMinutes,
          settings,
          bookings,
          timeSlots,
        }).length > 0);
      if (hasAvailability) availableDates.push(date);
    }

    res.json({ month, availableDates });
  } catch (err) { next(err); }
});

router.get("/slots", async (req, res, next) => {
  try {
    const { date, durationMinutes } = req.query;
    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !durationMinutes) {
      return res.status(400).json({ message: "Choose a date and session duration." });
    }
    const parsedDate = new Date(`${date}T00:00:00.000Z`);
    if (Number.isNaN(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== date) {
      return res.status(400).json({ message: "Choose a valid date." });
    }
    const settings = await getBookingSettings();
    const [bookings, timeSlots] = await Promise.all([
      Booking.find({ date }, "date time durationMinutes status"),
      TimeSlot.find({ date }, "date time durationMinutes status bookingId bookingIds"),
    ]);
    res.json(getAvailableSlots({
      date,
      durationMinutes: Number(durationMinutes),
      settings,
      bookings,
      timeSlots,
    }));
  } catch (err) { next(err); }
});

router.post("/bookings", [
  body("name").trim().notEmpty().isLength({max:120}),
  body("email").isEmail().normalizeEmail(),
  body("phone").trim().notEmpty(),
  body("service").trim().notEmpty(),
  body("date").isISO8601({strict:true}),
  body("time").matches(/^([01]\d|2[0-3]):[0-5]\d$/),
  body("durationMinutes").isInt({ min: 15, max: 240 }),
  body("mode").isIn(["Online","In-person"]),
  body("consent").equals("true")
], validate, async (req,res,next) => {
  let booking;
  let reservationMade = false;
  try {
    const { name, email, phone, service, date, time, durationMinutes, mode, message, consent } = req.body;
    const settings = await getBookingSettings();
    if (date < getDateTimeInTimezone(settings.timezone).date) {
      return res.status(400).json({ message: "Please choose a future date." });
    }
    const [bookings, timeSlots] = await Promise.all([
      Booking.find({ date }, "date time durationMinutes status"),
      TimeSlot.find({ date }, "date time durationMinutes status bookingId bookingIds"),
    ]);
    const offeredSlots = getAvailableSlots({
      date,
      durationMinutes: Number(durationMinutes),
      settings,
      bookings,
      timeSlots,
    });
    if (!offeredSlots.some(slot => slot.time === time)) {
      return res.status(409).json({ message: "That time is unavailable. Please choose another slot." });
    }

    booking = new Booking({
      name,
      email,
      phone,
      service,
      date,
      time,
      durationMinutes: Number(durationMinutes),
      mode,
      message,
      consent,
      source: "Website",
      activityLog: [{
        action: "Requested (Pending)",
        note: `Client requested ${date} at ${time} (${durationMinutes} min, ${mode})`,
        by: name,
      }],
    });
    const slotId = await reserveBookingSlot(booking, settings.capacityPerSlot);
    if (!slotId) {
      return res.status(409).json({ message: "That time has just filled. Please choose another slot." });
    }
    booking.assignedSlotId = slotId;
    reservationMade = true;
    await booking.save();
    res.status(201).json({
      message: "Booking request received",
      id: booking._id,
      date,
      time,
      durationMinutes: Number(durationMinutes),
    });
  } catch(err) {
    if (reservationMade) await releaseBookingSlot(booking);
    if (err.code === 11000) return res.status(409).json({message:"That requested date and time is already reserved. Please choose another slot."});
    next(err);
  }
});
router.post("/contact", async (req,res,next) => {
  try {
    const stored = await SiteSettings.findOne({ key: "site" }).select("contactForm").lean();
    const contactForm = { ...contactFormDefaults, ...stored?.contactForm };
    const fields = Array.isArray(stored?.contactForm?.fields)
      ? stored.contactForm.fields
      : contactFormDefaults.fields;
    const values = {};
    for (const field of fields) {
      if (!field.enabled) continue;
      let value = req.body[field.key];
      if (field.type === "checkbox") {
        value = value === true || value === "true";
      } else if (typeof value === "string") {
        value = value.trim();
      } else {
        value = "";
      }

      if (field.required && (field.type === "checkbox" ? value !== true : !value)) {
        return res.status(400).json({ message: `${field.label} is required.` });
      }
      if (value && typeof value === "string" && value.length > (field.key === "message" ? 4000 : 1000)) {
        return res.status(400).json({ message: `${field.label} is too long.` });
      }
      if (field.type === "email" && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        return res.status(400).json({ message: `Enter a valid ${field.label.toLowerCase()}.` });
      }
      if (field.type === "select" && value && !field.options?.includes(value)) {
        return res.status(400).json({ message: `Choose a valid option for ${field.label}.` });
      }
      values[field.key] = value;
    }

    if (values.consent !== true) {
      return res.status(400).json({ message: contactForm.consentText || "Consent is required." });
    }

    const item = await ContactEnquiry.create({
      name: values.name,
      email: values.email.toLowerCase(),
      phone: values.phone || "",
      subject: values.subject || "",
      message: values.message,
      consent: true,
      formData: values,
      formFieldLabels: Object.fromEntries(
        fields.filter(field => field.enabled).map(field => [field.key, field.label]),
      ),
    });
    res.status(201).json({message:"Enquiry received",id:item._id});
  } catch(err) { next(err); }
});
export default router;