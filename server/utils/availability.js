const ACTIVE_STATUSES = ["Pending", "Confirmed", "Rescheduled", "Completed"];

export function timeToMinutes(time) {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function minutesToTime(total) {
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

function overlaps(startA, endA, startB, endB) {
  return startA < endB && startB < endA;
}

export function getDateTimeInTimezone(timezone) {
  const now = new Date();
  const dateParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const timeParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  return {
    date: `${dateParts.find(part => part.type === "year").value}-${dateParts.find(part => part.type === "month").value}-${dateParts.find(part => part.type === "day").value}`,
    minutes: Number(timeParts.find(part => part.type === "hour").value) * 60 +
      Number(timeParts.find(part => part.type === "minute").value),
  };
}

export function getSlotAvailabilityDiagnostics({ date, durationMinutes, settings, bookings, timeSlots }) {
  const requestedDuration = Number(durationMinutes);
  if (!settings.sessionDurations.includes(requestedDuration)) return [];
  const weekday = new Date(`${date}T12:00:00.000Z`).getUTCDay();
  const hours = settings.weeklyHours.find(item => item.day === weekday);
  if (!hours?.open) return [];

  const open = timeToMinutes(hours.startTime);
  const close = timeToMinutes(hours.endTime);
  const interval = Math.min(...settings.sessionDurations);
  const dayBookings = bookings.filter(booking =>
    booking.date === date && ACTIVE_STATUSES.includes(booking.status));
  const daySlots = timeSlots.filter(slot => slot.date === date);
  const { date: today, minutes: nowMinutes } = getDateTimeInTimezone(settings.timezone);
  if (date < today) return [];

  const diagnostics = [];
  for (let start = open; start + requestedDuration <= close; start += interval) {
    const time = minutesToTime(start);
    const end = start + requestedDuration;
    const candidate = { date, time, durationMinutes: requestedDuration };
    if (date === today && start <= nowMinutes) {
      diagnostics.push({ ...candidate, available: false, reason: "past" });
      continue;
    }

    const blockedRange = settings.blockedRanges.find(range =>
      range.date === date &&
      overlaps(start, end, timeToMinutes(range.startTime), timeToMinutes(range.endTime)));
    if (blockedRange) {
      diagnostics.push({ ...candidate, available: false, reason: "blocked-range", blockedRange });
      continue;
    }

    const blockedSlot = daySlots.find(slot =>
      slot.status === "Blocked" &&
      overlaps(start, end, timeToMinutes(slot.time), timeToMinutes(slot.time) + (Number(slot.durationMinutes) || interval)));
    if (blockedSlot) {
      diagnostics.push({
        ...candidate,
        available: false,
        reason: "blocked-slot",
        blockedSlot: {
          id: String(blockedSlot._id),
          time: blockedSlot.time,
          durationMinutes: Number(blockedSlot.durationMinutes) || interval,
          label: blockedSlot.label || "",
        },
      });
      continue;
    }

    const sameStart = dayBookings.filter(booking => booking.time === time);
    const existingSlot = daySlots.find(slot => slot.time === time);
    const bookedCount = Math.max(
      sameStart.length,
      existingSlot?.bookingIds?.length || 0,
      existingSlot?.bookingId ? 1 : 0,
    );
    if (bookedCount >= settings.capacityPerSlot) {
      diagnostics.push({
        ...candidate,
        available: false,
        reason: "capacity",
        booked: bookedCount,
        capacity: settings.capacityPerSlot,
      });
      continue;
    }
    if (existingSlot?.status === "Booked" && bookedCount === 0) {
      diagnostics.push({ ...candidate, available: false, reason: "booked-slot" });
      continue;
    }
    const conflictingBooking = dayBookings.find(booking => {
      if (booking.time === time) return false;
      const bookingStart = timeToMinutes(booking.time);
      return overlaps(start, end, bookingStart, bookingStart + (Number(booking.durationMinutes) || 30));
    });
    if (conflictingBooking) {
      diagnostics.push({
        ...candidate,
        available: false,
        reason: "booking-overlap",
        conflictingBooking: {
          id: String(conflictingBooking._id),
          time: conflictingBooking.time,
          durationMinutes: Number(conflictingBooking.durationMinutes) || 30,
        },
      });
      continue;
    }

    diagnostics.push({
      ...candidate,
      available: true,
      capacity: settings.capacityPerSlot,
      booked: bookedCount,
      remaining: settings.capacityPerSlot - bookedCount,
    });
  }
  return diagnostics;
}

export function getAvailableSlots(args) {
  return getSlotAvailabilityDiagnostics(args)
    .filter(slot => slot.available)
    .map(({ available, ...slot }) => slot);
}
