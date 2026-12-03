import BookingSettings from "../models/BookingSettings.js";
import bookingSettingsDefaults from "../data/bookingSettingsDefaults.js";

export async function getBookingSettings() {
  const saved = await BookingSettings.findOneAndUpdate(
    { key: bookingSettingsDefaults.key },
    { $setOnInsert: bookingSettingsDefaults },
    { new: true, upsert: true, setDefaultsOnInsert: true },
  ).lean();
  return { ...bookingSettingsDefaults, ...saved };
}
