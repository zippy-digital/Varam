const bookingSettingsDefaults = {
  key: "availability",
  timezone: "Asia/Kolkata",
  weeklyHours: Array.from({ length: 7 }, (_, day) => ({
    day,
    open: false,
    startTime: "09:00",
    endTime: "17:00",
  })),
  sessionDurations: [30, 60],
  capacityPerSlot: 1,
  blockedRanges: [],
};

export default bookingSettingsDefaults;
