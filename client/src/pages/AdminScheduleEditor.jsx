import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  CalendarClock,
  CalendarOff,
  Check,
  Clock,
  Copy,
  Globe,
  Minus,
  Plus,
  Save,
  SlidersHorizontal,
  Trash2,
  Unlock,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAY_SHORT = ["S", "M", "T", "W", "T", "F", "S"];
const DURATIONS = [15, 30, 45, 60, 75, 90, 105, 120, 150, 180, 210, 240];
const EMPTY_SETTINGS = {
  timezone: "Asia/Kolkata",
  weeklyHours: DAYS.map((_, day) => ({ day, open: false, startTime: "09:00", endTime: "17:00" })),
  sessionDurations: [30, 60],
  capacityPerSlot: 1,
  blockedRanges: [],
};
const EMPTY_BLOCK = { date: "", startTime: "09:00", endTime: "10:00", label: "" };

function formatTime(time) {
  const [hours, minutes] = time.split(":").map(Number);
  const period = hours >= 12 ? "PM" : "AM";
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${period}`;
}

function formatDuration(minutes) {
  if (minutes >= 60) {
    const hrs = minutes / 60;
    return Number.isInteger(hrs) ? `${hrs} hr${hrs > 1 ? "s" : ""}` : `${minutes} min`;
  }
  return `${minutes} min`;
}

function formatHoursSpan(startTime, endTime) {
  if (!startTime || !endTime) return "";
  const [sh, sm] = startTime.split(":").map(Number);
  const [eh, em] = endTime.split(":").map(Number);
  const diff = eh * 60 + em - (sh * 60 + sm);
  if (diff <= 0) return "Invalid range";
  const hrs = Math.floor(diff / 60);
  const mins = diff % 60;
  return mins ? `${hrs}h ${mins}m` : `${hrs}h`;
}

function formatUnavailableReason(item) {
  if (item.reason === "past") return "This start time has already passed.";
  if (item.reason === "blocked-range") {
    return `Blocked by ${formatTime(item.blockedRange.startTime)}–${formatTime(item.blockedRange.endTime)} period.`;
  }
  if (item.reason === "blocked-slot") {
    return `Manually blocked${item.blockedSlot?.label ? `: ${item.blockedSlot.label}` : ""}.`;
  }
  if (item.reason === "capacity") {
    return `At capacity (${item.booked}/${item.capacity} registrations).`;
  }
  if (item.reason === "booked-slot") return "A booking already occupies this start time.";
  if (item.reason === "booking-overlap") {
    return `Overlaps a ${item.conflictingBooking.durationMinutes}-min booking at ${formatTime(item.conflictingBooking.time)}.`;
  }
  return "Unavailable.";
}

export default function AdminScheduleEditor() {
  const [settings, setSettings] = useState(EMPTY_SETTINGS);
  const [blockDraft, setBlockDraft] = useState(EMPTY_BLOCK);
  const [reviewDate, setReviewDate] = useState(() =>
    new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" })
  );
  const [reviewDuration, setReviewDuration] = useState(60);
  const [availabilityReview, setAvailabilityReview] = useState({
    items: [],
    loading: false,
    error: "",
  });
  const [availabilityRefresh, setAvailabilityRefresh] = useState(0);
  const [activeTab, setActiveTab] = useState("hours"); // hours | rules | dates
  const [status, setStatus] = useState("Checking admin access…");
  const [accessGranted, setAccessGranted] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const { data: account } = await api.get("/auth/me");
        if (account.role !== "admin" && account.role !== "guest") {
          setStatus("Editing booking availability requires an admin account.");
          return;
        }
        const { data } = await api.get("/appointments/settings");
        if (active) {
          setSettings({ ...EMPTY_SETTINGS, ...data });
          setReviewDuration(data.sessionDurations[0] || 30);
          setReadOnly(account.role === "guest");
          setAccessGranted(true);
          setStatus(
            account.role === "guest" ? "Guest preview: availability editing is disabled." : ""
          );
        }
      } catch {
        if (active) {
          setStatus("Please sign in as an admin to manage booking availability.");
          localStorage.removeItem("varam_admin_token");
        }
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!accessGranted || !reviewDate || !reviewDuration) return undefined;
    let active = true;
    setAvailabilityReview((current) => ({ ...current, loading: true, error: "" }));
    api
      .get("/appointments/availability", {
        params: { date: reviewDate, durationMinutes: reviewDuration },
      })
      .then(({ data }) => {
        if (active) setAvailabilityReview({ items: data, loading: false, error: "" });
      })
      .catch((error) => {
        if (active) {
          setAvailabilityReview({
            items: [],
            loading: false,
            error:
              error.response?.data?.message || "Could not check availability for this date.",
          });
        }
      });
    return () => {
      active = false;
    };
  }, [accessGranted, reviewDate, reviewDuration, availabilityRefresh]);

  const sortedHours = useMemo(
    () => settings.weeklyHours.slice().sort((a, b) => a.day - b.day),
    [settings.weeklyHours]
  );

  const openDaysCount = useMemo(
    () => settings.weeklyHours.filter((h) => h.open).length,
    [settings.weeklyHours]
  );

  function updateHours(day, field, value) {
    setSettings((current) => ({
      ...current,
      weeklyHours: current.weeklyHours.map((item) =>
        item.day === day ? { ...item, [field]: value } : item
      ),
    }));
  }

  function applyWeekdaysPreset() {
    const monday = settings.weeklyHours.find((h) => h.day === 1) || {
      startTime: "09:00",
      endTime: "17:00",
    };
    setSettings((current) => ({
      ...current,
      weeklyHours: current.weeklyHours.map((item) =>
        item.day >= 1 && item.day <= 5
          ? { ...item, open: true, startTime: monday.startTime, endTime: monday.endTime }
          : item
      ),
    }));
    setStatus("Applied Monday hours to all weekdays (Mon–Fri). Click Save changes to publish.");
  }

  function toggleDuration(duration) {
    setSettings((current) => {
      const selected = current.sessionDurations.includes(duration);
      return {
        ...current,
        sessionDurations: selected
          ? current.sessionDurations.filter((value) => value !== duration)
          : [...current.sessionDurations, duration].sort((a, b) => a - b),
      };
    });
  }

  function addBlockedRange(event) {
    event.preventDefault();
    if (!blockDraft.date) {
      setStatus("Choose a date for the blocked period.");
      return;
    }
    if (!blockDraft.startTime || !blockDraft.endTime) {
      setStatus("Choose both a start and end time for the blocked period.");
      return;
    }
    if (blockDraft.endTime <= blockDraft.startTime) {
      setStatus("Blocked period end time must be after its start time.");
      return;
    }
    setSettings((current) => ({
      ...current,
      blockedRanges: [...current.blockedRanges, { ...blockDraft }],
    }));
    setBlockDraft(EMPTY_BLOCK);
    setStatus("Blocked period added to draft. Click Save changes to publish.");
  }

  async function save(event) {
    event.preventDefault();
    if (settings.sessionDurations.length === 0) {
      setStatus("Select at least one session duration.");
      setActiveTab("rules");
      return;
    }
    let blockedRanges = settings.blockedRanges;
    if (blockDraft.date) {
      if (!blockDraft.startTime || !blockDraft.endTime) {
        setStatus("Choose both a start and end time for the blocked period.");
        setActiveTab("dates");
        return;
      }
      if (blockDraft.endTime <= blockDraft.startTime) {
        setStatus("Blocked period end time must be after its start time.");
        setActiveTab("dates");
        return;
      }
      blockedRanges = [...blockedRanges, { ...blockDraft }];
    }
    setBusy(true);
    setStatus("");
    try {
      const { data } = await api.put("/appointments/settings", { ...settings, blockedRanges });
      setSettings({ ...EMPTY_SETTINGS, ...data });
      setBlockDraft(EMPTY_BLOCK);
      setAvailabilityRefresh((current) => current + 1);
      setStatus("Booking hours, durations, capacity, and blocked periods saved.");
    } catch (error) {
      setStatus(error.response?.data?.message || "Could not save booking availability.");
    } finally {
      setBusy(false);
    }
  }

  async function unblockTimeSlot(slotId) {
    setBusy(true);
    setAvailabilityReview((current) => ({ ...current, error: "" }));
    try {
      await api.patch(`/appointments/slots/${slotId}`, { status: "Available" });
      setAvailabilityRefresh((current) => current + 1);
      setStatus("The manually blocked slot is available again.");
    } catch (error) {
      setAvailabilityReview((current) => ({
        ...current,
        error: error.response?.data?.message || "Could not unblock this time slot.",
      }));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="admin-page section avail-page">
      {/* Header */}
      <div className="avail-header">
        <div>
          <span className="eyebrow">VARAM LIFE RESET · SCHEDULING</span>
          <h1>Booking availability</h1>
          <p className="avail-sub">
            Shape your weekly studio hours, session lengths, capacity, and date-specific blocks.
          </p>
        </div>

        <div className="avail-header-actions">
          <Link to="/admin/dashboard" className="button button-outline">
            <ArrowLeft size={16} /> Dashboard
          </Link>
          {accessGranted && !readOnly && (
            <button
              type="submit"
              form="schedule-settings-form"
              className="button button-dark"
              disabled={busy}
            >
              <Save size={16} />
              <span>{busy ? "Saving…" : "Save changes"}</span>
            </button>
          )}
        </div>
      </div>

      {status && (
        <div className="notice avail-status" role="status">
          {status}
        </div>
      )}

      {!accessGranted ? (
        status.includes("requires an admin") || status.includes("sign in as an admin") ? (
          <button className="button button-dark" onClick={() => navigate("/admin/login")}>
            Go to admin login
          </button>
        ) : null
      ) : (
        <>
          {/* Live Summary Strip */}
          <section className="avail-summary-grid" aria-label="Availability summary">
            <div className="avail-stat-card">
              <span className="avail-stat-label">WEEKLY DAYS OPEN</span>
              <div className="avail-stat-row">
                <strong>{openDaysCount} / 7</strong>
                <div className="avail-week-dots" aria-hidden="true">
                  {sortedHours.map((h) => (
                    <span
                      key={h.day}
                      className={h.open ? "is-open" : ""}
                      title={`${DAYS[h.day]}: ${h.open ? "Open" : "Closed"}`}
                    >
                      {DAY_SHORT[h.day]}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="avail-stat-card">
              <span className="avail-stat-label">SESSION LENGTHS</span>
              <strong>{settings.sessionDurations.length}</strong>
              <small>
                {settings.sessionDurations.length > 0
                  ? settings.sessionDurations.map(formatDuration).join(" · ")
                  : "None selected"}
              </small>
            </div>

            <div className="avail-stat-card">
              <span className="avail-stat-label">CAPACITY PER START</span>
              <strong>{settings.capacityPerSlot}</strong>
              <small>
                {settings.capacityPerSlot === 1 ? "1-on-1 session" : "Group / multi-slot"}
              </small>
            </div>

            <div className="avail-stat-card">
              <span className="avail-stat-label">DATE BLOCKS &amp; ZONE</span>
              <strong>{settings.blockedRanges.length}</strong>
              <small className="avail-zone-line">
                <Globe size={12} /> {settings.timezone}
              </small>
            </div>
          </section>

          {/* Workspace Tabs */}
          <div className="avail-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "hours"}
              className={`avail-tab ${activeTab === "hours" ? "is-active" : ""}`}
              onClick={() => setActiveTab("hours")}
            >
              <Clock size={15} /> Weekly Opening Hours
              <span className="avail-tab-pill">{openDaysCount}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "rules"}
              className={`avail-tab ${activeTab === "rules" ? "is-active" : ""}`}
              onClick={() => setActiveTab("rules")}
            >
              <SlidersHorizontal size={15} /> Session Rules
              <span className="avail-tab-pill">{settings.sessionDurations.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "dates"}
              className={`avail-tab ${activeTab === "dates" ? "is-active" : ""}`}
              onClick={() => setActiveTab("dates")}
            >
              <CalendarClock size={15} /> Date Inspector &amp; Blocks
              {settings.blockedRanges.length > 0 && (
                <span className="avail-tab-pill">{settings.blockedRanges.length}</span>
              )}
            </button>
          </div>

          <form id="schedule-settings-form" onSubmit={save}>
            {/* Tab 1: Weekly Opening Hours */}
            {activeTab === "hours" && (
              <section className="admin-panel avail-panel">
                <div className="avail-panel-head">
                  <div>
                    <h2>Weekly opening hours</h2>
                    <p>
                      Toggle days on or off and set your studio hours ({settings.timezone}).
                    </p>
                  </div>
                  {!readOnly && (
                    <button
                      type="button"
                      className="button button-outline avail-preset-btn"
                      onClick={applyWeekdaysPreset}
                    >
                      <Copy size={14} /> Copy Monday to Mon–Fri
                    </button>
                  )}
                </div>

                <div className="avail-days-list">
                  {sortedHours.map((hours) => (
                    <div
                      key={hours.day}
                      className={`avail-day-row ${hours.open ? "is-open" : "is-closed"}`}
                    >
                      <div className="avail-day-identity">
                        <label className="avail-switch" aria-label={`Toggle ${DAYS[hours.day]}`}>
                          <input
                            type="checkbox"
                            checked={hours.open}
                            disabled={readOnly}
                            onChange={(e) => updateHours(hours.day, "open", e.target.checked)}
                          />
                          <span className="avail-switch-track" />
                        </label>
                        <div className="avail-day-title">
                          <strong>{DAYS[hours.day]}</strong>
                          <span>
                            {hours.open
                              ? `${formatHoursSpan(hours.startTime, hours.endTime)} open`
                              : "Unavailable"}
                          </span>
                        </div>
                      </div>

                      <div className="avail-day-times">
                        <label className="avail-time-box">
                          <span>Opens</span>
                          <input
                            type="time"
                            required
                            disabled={readOnly || !hours.open}
                            value={hours.startTime}
                            onChange={(e) =>
                              updateHours(hours.day, "startTime", e.target.value)
                            }
                          />
                        </label>
                        <span className="avail-time-dash" aria-hidden="true">
                          to
                        </span>
                        <label className="avail-time-box">
                          <span>Closes</span>
                          <input
                            type="time"
                            required
                            disabled={readOnly || !hours.open}
                            value={hours.endTime}
                            onChange={(e) =>
                              updateHours(hours.day, "endTime", e.target.value)
                            }
                          />
                        </label>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Tab 2: Session Rules */}
            {activeTab === "rules" && (
              <div className="avail-rules-grid">
                <section className="admin-panel avail-panel">
                  <div className="avail-panel-head">
                    <div>
                      <h2>Offered session lengths</h2>
                      <p>
                        Clients can pick any active duration. Start times are spaced by the
                        shortest selected length.
                      </p>
                    </div>
                  </div>

                  <div className="avail-duration-grid">
                    {DURATIONS.map((duration) => {
                      const active = settings.sessionDurations.includes(duration);
                      return (
                        <button
                          key={duration}
                          type="button"
                          disabled={readOnly}
                          className={`avail-duration-chip ${active ? "is-active" : ""}`}
                          onClick={() => toggleDuration(duration)}
                        >
                          <span className="avail-chip-check">
                            {active && <Check size={13} strokeWidth={2.8} />}
                          </span>
                          <span>{formatDuration(duration)}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="admin-panel avail-panel avail-capacity-card">
                  <div className="avail-panel-head">
                    <div>
                      <h2>Registrations per start time</h2>
                      <p>
                        Keep at 1 for private 1-on-1 counselling, or raise for group sessions.
                      </p>
                    </div>
                  </div>

                  <div className="avail-stepper">
                    <button
                      type="button"
                      disabled={readOnly || settings.capacityPerSlot <= 1}
                      aria-label="Decrease capacity"
                      onClick={() =>
                        setSettings((c) => ({
                          ...c,
                          capacityPerSlot: Math.max(1, Number(c.capacityPerSlot) - 1),
                        }))
                      }
                    >
                      <Minus size={16} />
                    </button>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      step={1}
                      required
                      disabled={readOnly}
                      value={settings.capacityPerSlot}
                      onChange={(e) =>
                        setSettings((c) => ({
                          ...c,
                          capacityPerSlot: Number(e.target.value),
                        }))
                      }
                    />
                    <button
                      type="button"
                      disabled={readOnly || settings.capacityPerSlot >= 100}
                      aria-label="Increase capacity"
                      onClick={() =>
                        setSettings((c) => ({
                          ...c,
                          capacityPerSlot: Math.min(100, Number(c.capacityPerSlot) + 1),
                        }))
                      }
                    >
                      <Plus size={16} />
                    </button>
                  </div>
                </section>
              </div>
            )}

            {/* Tab 3: Date Inspector & Blocks */}
            {activeTab === "dates" && (
              <div className="avail-dates-grid">
                {/* Left: Customer Availability Inspector */}
                <section className="admin-panel avail-panel">
                  <div className="avail-panel-head">
                    <div>
                      <h2>Check customer availability</h2>
                      <p>Inspect why each start time is open or excluded on a given date.</p>
                    </div>
                  </div>

                  <div className="avail-review-controls">
                    <label className="avail-field">
                      <span>Date</span>
                      <input
                        type="date"
                        value={reviewDate}
                        onChange={(e) => setReviewDate(e.target.value)}
                      />
                    </label>
                    <label className="avail-field">
                      <span>Session length</span>
                      <select
                        value={reviewDuration}
                        onChange={(e) => setReviewDuration(Number(e.target.value))}
                      >
                        {settings.sessionDurations.map((duration) => (
                          <option key={duration} value={duration}>
                            {formatDuration(duration)}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  {availabilityReview.error && (
                    <p className="admin-error-banner" role="alert">
                      {availabilityReview.error}
                    </p>
                  )}
                  {availabilityReview.loading && (
                    <p className="admin-empty-text">Checking start times…</p>
                  )}
                  {!availabilityReview.loading &&
                    !availabilityReview.error &&
                    availabilityReview.items.length === 0 && (
                      <p className="admin-empty-text">
                        No start times fall within the configured hours for this date and session
                        length.
                      </p>
                    )}

                  {!availabilityReview.loading && availabilityReview.items.length > 0 && (
                    <ul className="avail-slot-timeline">
                      {availabilityReview.items.map((item) => (
                        <li
                          key={item.time}
                          className={`avail-slot-row ${
                            item.available ? "is-available" : "is-unavailable"
                          }`}
                        >
                          <div className="avail-slot-info">
                            <span className="avail-slot-time">{formatTime(item.time)}</span>
                            <span className="avail-slot-reason">
                              {item.available
                                ? `Available · ${item.remaining} registration${
                                    item.remaining === 1 ? "" : "s"
                                  } left`
                                : formatUnavailableReason(item)}
                              {!item.available &&
                                item.reason === "blocked-range" &&
                                " Remove the matching period and save to reopen."}
                            </span>
                          </div>

                          {!readOnly && item.reason === "blocked-slot" && (
                            <button
                              type="button"
                              className="avail-mini-action"
                              disabled={busy}
                              onClick={() => unblockTimeSlot(item.blockedSlot.id)}
                            >
                              <Unlock size={13} /> Unblock
                            </button>
                          )}
                          {!readOnly &&
                            ["capacity", "booked-slot", "booking-overlap"].includes(
                              item.reason
                            ) && (
                              <Link to="/admin/appointments" className="avail-mini-action">
                                Review appointments
                              </Link>
                            )}
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                {/* Right: Block Specific Dates & Times */}
                <section className="admin-panel avail-panel">
                  <div className="avail-panel-head">
                    <div>
                      <h2>Block specific dates &amp; times</h2>
                      <p>Use 12:00 AM–11:59 PM to close an entire day.</p>
                    </div>
                  </div>

                  {!readOnly && (
                    <div className="avail-block-builder">
                      <div className="avail-block-inputs">
                        <label className="avail-field">
                          <span>Date</span>
                          <input
                            type="date"
                            value={blockDraft.date}
                            onChange={(e) =>
                              setBlockDraft((c) => ({ ...c, date: e.target.value }))
                            }
                          />
                        </label>
                        <label className="avail-field">
                          <span>From</span>
                          <input
                            type="time"
                            value={blockDraft.startTime}
                            onChange={(e) =>
                              setBlockDraft((c) => ({ ...c, startTime: e.target.value }))
                            }
                          />
                        </label>
                        <label className="avail-field">
                          <span>Until</span>
                          <input
                            type="time"
                            value={blockDraft.endTime}
                            onChange={(e) =>
                              setBlockDraft((c) => ({ ...c, endTime: e.target.value }))
                            }
                          />
                        </label>
                        <label className="avail-field avail-field-full">
                          <span>Note (optional)</span>
                          <input
                            maxLength={80}
                            placeholder="e.g. Personal leave, Public holiday"
                            value={blockDraft.label}
                            onChange={(e) =>
                              setBlockDraft((c) => ({ ...c, label: e.target.value }))
                            }
                          />
                        </label>
                      </div>

                      <div className="avail-block-actions">
                        <button
                          type="button"
                          className="button button-outline"
                          onClick={() =>
                            setBlockDraft((c) => ({
                              ...c,
                              startTime: "00:00",
                              endTime: "23:59",
                            }))
                          }
                        >
                          <CalendarOff size={14} /> Full day
                        </button>
                        <button
                          type="button"
                          className="button button-dark"
                          onClick={addBlockedRange}
                        >
                          <Plus size={15} /> Add block
                        </button>
                      </div>
                    </div>
                  )}

                  <div className="avail-blocks-list-wrap">
                    <h3>Scheduled blocks ({settings.blockedRanges.length})</h3>
                    {settings.blockedRanges.length === 0 ? (
                      <p className="admin-empty-text">No date-specific blocks configured.</p>
                    ) : (
                      <ul className="avail-blocks-list">
                        {settings.blockedRanges.map((range, index) => (
                          <li key={`${range.date}-${range.startTime}-${index}`}>
                            <div>
                              <strong>{range.date}</strong>
                              <span>
                                {formatTime(range.startTime)}–{formatTime(range.endTime)}
                                {range.label ? ` · ${range.label}` : ""}
                              </span>
                            </div>
                            {!readOnly && (
                              <button
                                type="button"
                                className="delete-button"
                                aria-label={`Remove block on ${range.date}`}
                                onClick={() =>
                                  setSettings((c) => ({
                                    ...c,
                                    blockedRanges: c.blockedRanges.filter(
                                      (_, blockIndex) => blockIndex !== index
                                    ),
                                  }))
                                }
                              >
                                <Trash2 size={15} /> Remove
                              </button>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                    {settings.blockedRanges.length > 0 && !readOnly && (
                      <p className="avail-save-hint">
                        Remember to click <strong>Save changes</strong> above to publish updates.
                      </p>
                    )}
                  </div>
                </section>
              </div>
            )}
          </form>
        </>
      )}
    </main>
  );
}
