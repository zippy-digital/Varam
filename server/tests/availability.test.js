import test from "node:test";
import assert from "node:assert/strict";
import { getAvailableSlots, getSlotAvailabilityDiagnostics } from "../utils/availability.js";

const date = "2030-01-07";
const weeklyHours = Array.from({ length: 7 }, (_, day) => ({
  day,
  open: day === 1,
  startTime: "09:00",
  endTime: "12:00",
}));

function createSettings(overrides = {}) {
  return {
    timezone: "Asia/Kolkata",
    weeklyHours,
    sessionDurations: [30, 60],
    capacityPerSlot: 2,
    blockedRanges: [],
    ...overrides,
  };
}

test("generates starts at the shortest offered duration and respects closing time", () => {
  const slots = getAvailableSlots({
    date,
    durationMinutes: 60,
    settings: createSettings(),
    bookings: [],
    timeSlots: [],
  });

  assert.deepEqual(slots.map(slot => slot.time), ["09:00", "09:30", "10:00", "10:30", "11:00"]);
});

test("allows capacity at the same start while preventing overlapping starts", () => {
  const slots = getAvailableSlots({
    date,
    durationMinutes: 60,
    settings: createSettings(),
    bookings: [{
      date,
      time: "09:30",
      durationMinutes: 30,
      status: "Pending",
    }],
    timeSlots: [],
  });

  assert.equal(slots.some(slot => slot.time === "09:00"), false);
  assert.equal(slots.find(slot => slot.time === "09:30").remaining, 1);
  assert.equal(slots.some(slot => slot.time === "10:00"), true);
});

test("excludes blocked date ranges and full time slots", () => {
  const slots = getAvailableSlots({
    date,
    durationMinutes: 30,
    settings: createSettings({
      capacityPerSlot: 1,
      blockedRanges: [{ date, startTime: "09:00", endTime: "10:00", label: "Closed" }],
    }),
    bookings: [{
      date,
      time: "10:00",
      durationMinutes: 30,
      status: "Confirmed",
    }],
    timeSlots: [],
  });

  assert.deepEqual(slots.map(slot => slot.time), ["10:30", "11:00", "11:30"]);
});

test("excludes starts that overlap a 1 PM to 2 PM blocked range", () => {
  const slots = getAvailableSlots({
    date,
    durationMinutes: 60,
    settings: createSettings({
      weeklyHours: weeklyHours.map(hours => hours.day === 1
        ? { ...hours, startTime: "12:00", endTime: "15:00" }
        : hours),
      blockedRanges: [{ date, startTime: "13:00", endTime: "14:00", label: "" }],
    }),
    bookings: [],
    timeSlots: [],
  });

  assert.deepEqual(slots.map(slot => slot.time), ["12:00", "14:00"]);
});

test("reports the booking that excludes an overlapping 2 PM start", () => {
  const settings = createSettings({
    weeklyHours: weeklyHours.map(hours => hours.day === 1
      ? { ...hours, startTime: "12:00", endTime: "17:00" }
      : hours),
    sessionDurations: [60],
  });
  const bookings = [{
    _id: "booking-1",
    date,
    time: "13:00",
    durationMinutes: 120,
    status: "Pending",
  }];
  const diagnostics = getSlotAvailabilityDiagnostics({
    date,
    durationMinutes: 60,
    settings,
    bookings,
    timeSlots: [],
  });

  assert.equal(diagnostics.find(slot => slot.time === "13:00").available, true);
  assert.deepEqual(diagnostics.find(slot => slot.time === "14:00"), {
    date,
    time: "14:00",
    durationMinutes: 60,
    available: false,
    reason: "booking-overlap",
    conflictingBooking: { id: "booking-1", time: "13:00", durationMinutes: 120 },
  });
});
