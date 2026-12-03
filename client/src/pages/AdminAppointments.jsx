import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Calendar as CalendarIcon,
  CalendarPlus,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  History,
  Lock,
  Mail,
  MapPin,
  Phone,
  Plus,
  Search,
  Trash2,
  Unlock,
  Video,
  X,
} from "lucide-react";
import api from "../services/api";

const STATUS_OPTIONS = [
  "All",
  "Pending",
  "Confirmed",
  "Rescheduled",
  "Completed",
  "Cancelled",
  "Rejected",
];

const PAYMENT_OPTIONS = ["Unpaid", "Paid", "Waived", "Refunded"];
const SOURCE_OPTIONS = ["Admin", "Phone", "Email", "Website"];

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const SAMPLE_PREVIEW_DATA = {
  appointments: [
    {
      _id: "sample-1",
      name: "Ananya Rao",
      email: "ananya@example.com",
      phone: "+91 98450 11223",
      service: "Addiction Counselling",
      date: new Date().toISOString().slice(0, 10),
      time: "11:00",
      durationMinutes: 50,
      mode: "Online",
      status: "Pending",
      paymentStatus: "Unpaid",
      meetingLink: "",
      location: "",
      adminNotes: "First-time enquiry from website.",
      source: "Website",
      message: "Looking for a calm space to start weekly sessions.",
      activityLog: [
        {
          action: "Requested (Pending)",
          note: "Client submitted booking request via website",
          by: "Ananya Rao",
          at: new Date().toISOString(),
        },
      ],
    },
  ],
  slots: [
    {
      _id: "slot-1",
      date: new Date().toISOString().slice(0, 10),
      time: "15:00",
      durationMinutes: 50,
      mode: "Both",
      status: "Available",
      label: "Afternoon slot",
    },
  ],
  summary: {
    total: 1,
    pending: 1,
    confirmed: 0,
    completed: 0,
    cancelled: 0,
    todayCount: 1,
    availableSlots: 1,
  },
};

function formatDateHeading(isoDate) {
  if (!isoDate) return "";
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function getMonthDays(year, monthIndex) {
  const firstDay = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDay; i += 1) cells.push(null);
  for (let d = 1; d <= daysInMonth; d += 1) {
    const mm = String(monthIndex + 1).padStart(2, "0");
    const dd = String(d).padStart(2, "0");
    cells.push({ day: d, iso: `${year}-${mm}-${dd}` });
  }
  return cells;
}

export default function AdminAppointments() {
  const navigate = useNavigate();
  const todayIso = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

  const [readOnly, setReadOnly] = useState(null);
  const [activeTab, setActiveTab] = useState("appointments"); // appointments | slots
  const [appointments, setAppointments] = useState([]);
  const [slots, setSlots] = useState([]);
  const [services, setServices] = useState(["Addiction Counselling", "Identity Work"]);
  const [summary, setSummary] = useState({
    total: 0,
    pending: 0,
    confirmed: 0,
    completed: 0,
    cancelled: 0,
    todayCount: 0,
    availableSlots: 0,
  });

  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });

  const [selectedId, setSelectedId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);

  // New Appointment modal state
  const [showNewModal, setShowNewModal] = useState(false);
  const [newForm, setNewForm] = useState({
    name: "",
    email: "",
    phone: "",
    service: "Addiction Counselling",
    date: todayIso,
    time: "10:00",
    durationMinutes: 30,
    mode: "Online",
    status: "Confirmed",
    paymentStatus: "Unpaid",
    meetingLink: "",
    location: "",
    adminNotes: "",
    source: "Admin",
  });

  // Slot Generator state
  const [slotMode, setSlotMode] = useState("range"); // range | single
  const [slotForm, setSlotForm] = useState({
    date: todayIso,
    time: "10:00",
    startTime: "09:00",
    endTime: "17:00",
    intervalMinutes: 60,
    durationMinutes: 30,
    mode: "Both",
    label: "",
  });

  async function loadAll() {
    if (localStorage.getItem("varam_admin_guest_preview") === "true") {
      setReadOnly(true);
      setAppointments(SAMPLE_PREVIEW_DATA.appointments);
      setSlots(SAMPLE_PREVIEW_DATA.slots);
      setSummary(SAMPLE_PREVIEW_DATA.summary);
      setSelectedId(SAMPLE_PREVIEW_DATA.appointments[0]._id);
      setFeedback("Guest preview: sample appointments only. Changes are disabled.");
      return;
    }

    try {
      const { data: account } = await api.get("/auth/me");
      setReadOnly(account.role === "guest");

      const [apptRes, svcRes] = await Promise.all([
        api.get("/appointments"),
        api.get("/services?all=true").catch(() => ({ data: [] })),
      ]);

      setAppointments(apptRes.data.appointments || []);
      setSlots(apptRes.data.slots || []);
      if (apptRes.data.summary) setSummary(apptRes.data.summary);

      if (Array.isArray(svcRes.data) && svcRes.data.length > 0) {
        setServices(svcRes.data.map((s) => s.title));
      }
    } catch {
      localStorage.removeItem("varam_admin_token");
      navigate("/admin/login");
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  const selectedAppointment = useMemo(
    () => appointments.find((a) => a._id === selectedId) || null,
    [appointments, selectedId]
  );

  useEffect(() => {
    if (selectedAppointment) {
      setDraft({
        status: selectedAppointment.status,
        date: selectedAppointment.date,
        time: selectedAppointment.time,
        durationMinutes: selectedAppointment.durationMinutes || 50,
        mode: selectedAppointment.mode,
        service: selectedAppointment.service,
        paymentStatus: selectedAppointment.paymentStatus || "Unpaid",
        meetingLink: selectedAppointment.meetingLink || "",
        location: selectedAppointment.location || "",
        adminNotes: selectedAppointment.adminNotes || "",
      });
    } else {
      setDraft(null);
    }
  }, [selectedAppointment]);

  const filteredAppointments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return appointments.filter((a) => {
      if (statusFilter !== "All" && a.status !== statusFilter) return false;
      if (selectedDate && a.date !== selectedDate) return false;
      if (q) {
        const hay = `${a.name} ${a.email} ${a.phone} ${a.service}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [appointments, statusFilter, selectedDate, search]);

  const filteredSlots = useMemo(() => {
    return slots.filter((s) => !selectedDate || s.date === selectedDate);
  }, [slots, selectedDate]);

  const availableSlots = useMemo(
    () => slots.filter((s) => s.status === "Available" && s.date >= todayIso),
    [slots, todayIso]
  );

  // Calendar indicators map
  const calendarMap = useMemo(() => {
    const map = {};
    for (const a of appointments) {
      if (!map[a.date]) map[a.date] = { pending: 0, active: 0, openSlots: 0 };
      if (a.status === "Pending") map[a.date].pending += 1;
      else if (["Confirmed", "Rescheduled"].includes(a.status)) map[a.date].active += 1;
    }
    for (const s of slots) {
      if (s.status === "Available") {
        if (!map[s.date]) map[s.date] = { pending: 0, active: 0, openSlots: 0 };
        map[s.date].openSlots += 1;
      }
    }
    return map;
  }, [appointments, slots]);

  const monthCells = useMemo(
    () => getMonthDays(calendarMonth.year, calendarMonth.month),
    [calendarMonth]
  );

  const monthLabel = new Date(
    calendarMonth.year,
    calendarMonth.month,
    1
  ).toLocaleDateString("en-US", { month: "long", year: "numeric" });

  function shiftMonth(delta) {
    setCalendarMonth((prev) => {
      const d = new Date(prev.year, prev.month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  }

  async function saveAppointmentChanges(overrideFields = {}) {
    if (!selectedAppointment || !draft || readOnly) return;
    setBusy(true);
    setFeedback("");
    try {
      const payload = { ...draft, ...overrideFields };
      const { data } = await api.patch(`/appointments/${selectedAppointment._id}`, payload);
      setFeedback("Appointment updated and logged.");
      await loadAll();
      setSelectedId(data._id);
    } catch (err) {
      setFeedback(err.response?.data?.message || "Could not update appointment.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteAppointment(id) {
    if (readOnly) return;
    if (!window.confirm("Delete this appointment permanently?")) return;
    setBusy(true);
    setFeedback("");
    try {
      await api.delete(`/appointments/${id}`);
      setSelectedId(null);
      setFeedback("Appointment deleted and slot released.");
      await loadAll();
    } catch (err) {
      setFeedback(err.response?.data?.message || "Could not delete appointment.");
    } finally {
      setBusy(false);
    }
  }

  async function createAppointment(e) {
    e.preventDefault();
    if (readOnly) return;
    setBusy(true);
    setFeedback("");
    try {
      const { data } = await api.post("/appointments", newForm);
      setShowNewModal(false);
      setFeedback("New appointment created and slot assigned.");
      await loadAll();
      setSelectedId(data._id);
      setActiveTab("appointments");
    } catch (err) {
      setFeedback(err.response?.data?.message || "Could not create appointment.");
    } finally {
      setBusy(false);
    }
  }

  async function createSlots(e) {
    e.preventDefault();
    if (readOnly) return;
    setBusy(true);
    setFeedback("");
    try {
      const payload =
        slotMode === "range"
          ? {
              date: slotForm.date,
              startTime: slotForm.startTime,
              endTime: slotForm.endTime,
              intervalMinutes: slotForm.intervalMinutes,
              durationMinutes: slotForm.durationMinutes,
              mode: slotForm.mode,
              label: slotForm.label,
            }
          : {
              date: slotForm.date,
              time: slotForm.time,
              durationMinutes: slotForm.durationMinutes,
              mode: slotForm.mode,
              label: slotForm.label,
            };
      const { data } = await api.post("/appointments/slots", payload);
      setFeedback(data.message || "Time slots added.");
      await loadAll();
    } catch (err) {
      setFeedback(err.response?.data?.message || "Could not create time slots.");
    } finally {
      setBusy(false);
    }
  }

  async function toggleSlotBlock(slot) {
    if (readOnly) return;
    setBusy(true);
    setFeedback("");
    try {
      const nextStatus = slot.status === "Blocked" ? "Available" : "Blocked";
      await api.patch(`/appointments/slots/${slot._id}`, { status: nextStatus });
      setFeedback(`Slot ${slot.date} ${slot.time} marked ${nextStatus}.`);
      await loadAll();
    } catch (err) {
      setFeedback(err.response?.data?.message || "Could not update slot.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteSlot(slotId) {
    if (readOnly) return;
    setBusy(true);
    setFeedback("");
    try {
      await api.delete(`/appointments/slots/${slotId}`);
      setFeedback("Time slot removed.");
      await loadAll();
    } catch (err) {
      setFeedback(err.response?.data?.message || "Could not delete slot.");
    } finally {
      setBusy(false);
    }
  }

  function openNewModalForSlot(slot) {
    setNewForm((prev) => ({
      ...prev,
      date: slot.date,
      time: slot.time,
      durationMinutes: slot.durationMinutes || 50,
      mode: slot.mode === "In-person" ? "In-person" : "Online",
    }));
    setShowNewModal(true);
  }

  return (
    <main className="admin-page section appt-admin-page">
      <div className="admin-top">
        <div>
          <Link to="/admin/dashboard" className="text-link appt-back-link">
            <ArrowLeft size={15} /> Back to Dashboard
          </Link>
          <span className="eyebrow">VARAM LIFE RESET · SCHEDULING</span>
          <h1>Appointments &amp; Time Slots</h1>
          {readOnly === true && (
            <p className="notice">Guest preview · read-only access</p>
          )}
        </div>

        <div className="admin-actions">
          {readOnly === false && (
            <>
              <button
                type="button"
                className="button button-outline"
                onClick={() => setActiveTab("slots")}
              >
                <Clock size={16} /> Manage Time Slots
              </button>
              <button
                type="button"
                className="button button-dark"
                onClick={() => setShowNewModal(true)}
              >
                <CalendarPlus size={16} /> New Appointment
              </button>
            </>
          )}
        </div>
      </div>

      {/* Summary Cards */}
      <section className="appt-summary-grid" aria-label="Appointment summary">
        <div className="appt-stat-card">
          <span className="appt-stat-label">PENDING REQUESTS</span>
          <strong className="appt-stat-value">{summary.pending}</strong>
        </div>
        <div className="appt-stat-card">
          <span className="appt-stat-label">CONFIRMED UPCOMING</span>
          <strong className="appt-stat-value">{summary.confirmed}</strong>
        </div>
        <div className="appt-stat-card">
          <span className="appt-stat-label">TODAY&apos;S SESSIONS</span>
          <strong className="appt-stat-value">{summary.todayCount}</strong>
        </div>
        <div className="appt-stat-card">
          <span className="appt-stat-label">COMPLETED</span>
          <strong className="appt-stat-value">{summary.completed}</strong>
        </div>
        <div className="appt-stat-card">
          <span className="appt-stat-label">OPEN TIME SLOTS</span>
          <strong className="appt-stat-value">{summary.availableSlots}</strong>
        </div>
      </section>

      {feedback && (
        <div className="notice appt-feedback" role="status">
          {feedback}
        </div>
      )}

      {/* Tabs */}
      <div className="appt-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "appointments"}
          className={`appt-tab ${activeTab === "appointments" ? "is-active" : ""}`}
          onClick={() => setActiveTab("appointments")}
        >
          <CalendarIcon size={15} /> Appointments ({appointments.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "slots"}
          className={`appt-tab ${activeTab === "slots" ? "is-active" : ""}`}
          onClick={() => setActiveTab("slots")}
        >
          <Clock size={15} /> Time Slots ({slots.length})
        </button>
      </div>

      <div className="appt-workspace">
        {/* Left Sidebar: Interactive Calendar */}
        <aside className="admin-panel appt-calendar-panel">
          <div className="appt-cal-head">
            <h2>{monthLabel}</h2>
            <div className="appt-cal-nav">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => shiftMonth(-1)}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => shiftMonth(1)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          <div className="appt-cal-weekdays">
            {WEEKDAYS.map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>

          <div className="appt-cal-grid">
            {monthCells.map((cell, idx) => {
              if (!cell) return <span key={`empty-${idx}`} className="appt-cal-empty" />;
              const info = calendarMap[cell.iso];
              const isSelected = selectedDate === cell.iso;
              const isToday = cell.iso === todayIso;
              return (
                <button
                  key={cell.iso}
                  type="button"
                  className={`appt-cal-day ${isSelected ? "is-selected" : ""} ${
                    isToday ? "is-today" : ""
                  }`}
                  onClick={() =>
                    setSelectedDate((prev) => (prev === cell.iso ? "" : cell.iso))
                  }
                >
                  <span>{cell.day}</span>
                  {info && (
                    <span className="appt-cal-dots">
                      {info.pending > 0 && <i className="dot-pending" title="Pending" />}
                      {info.active > 0 && <i className="dot-active" title="Confirmed" />}
                      {info.openSlots > 0 && <i className="dot-slot" title="Open slot" />}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="appt-cal-legend">
            <span><i className="dot-pending" /> Pending</span>
            <span><i className="dot-active" /> Confirmed</span>
            <span><i className="dot-slot" /> Open slot</span>
          </div>

          {selectedDate && (
            <button
              type="button"
              className="button button-outline appt-clear-date"
              onClick={() => setSelectedDate("")}
            >
              Showing {formatDateHeading(selectedDate)} · Clear
            </button>
          )}
        </aside>

        {/* Main Content Area */}
        {activeTab === "appointments" ? (
          <div className="appt-main-grid">
            {/* List Column */}
            <section className="admin-panel appt-list-panel">
              <div className="appt-toolbar">
                <div className="appt-search-box">
                  <Search size={15} />
                  <input
                    type="search"
                    placeholder="Search client, email, phone, service..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <div className="appt-status-pills">
                  {STATUS_OPTIONS.map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`appt-filter-pill ${statusFilter === st ? "is-active" : ""}`}
                      onClick={() => setStatusFilter(st)}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              {filteredAppointments.length === 0 ? (
                <p className="appt-empty-msg">
                  No appointments match your current filters.
                </p>
              ) : (
                <div className="appt-cards-list">
                  {filteredAppointments.map((a) => (
                    <button
                      key={a._id}
                      type="button"
                      className={`appt-row-card ${selectedId === a._id ? "is-selected" : ""}`}
                      onClick={() => setSelectedId(a._id)}
                    >
                      <div className="appt-row-top">
                        <strong>{a.name}</strong>
                        <span className={`appt-badge status-${a.status.toLowerCase()}`}>
                          {a.status}
                        </span>
                      </div>
                      <div className="appt-row-meta">
                        <span>{a.service}</span>
                        <span>·</span>
                        <span>
                          {a.date} at {a.time}
                        </span>
                        <span>·</span>
                        <span>{a.mode}</span>
                      </div>
                      <div className="appt-row-foot">
                        <span className={`appt-pay-tag pay-${(a.paymentStatus || "Unpaid").toLowerCase()}`}>
                          {a.paymentStatus || "Unpaid"}
                        </span>
                        <span className="appt-source-tag">via {a.source || "Website"}</span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Inspector / Tracking Column */}
            <section className="admin-panel appt-inspector-panel">
              {!selectedAppointment || !draft ? (
                <div className="appt-inspector-empty">
                  <CalendarIcon size={28} strokeWidth={1.4} />
                  <h3>Select an appointment</h3>
                  <p>
                    Click any appointment on the left to assign a time slot,
                    update status, record session notes, or inspect its full
                    activity timeline.
                  </p>
                </div>
              ) : (
                <div className="appt-inspector">
                  <div className="appt-inspector-head">
                    <div>
                      <span className="eyebrow">CLIENT RECORD</span>
                      <h2>{selectedAppointment.name}</h2>
                      <div className="appt-client-links">
                        <a href={`mailto:${selectedAppointment.email}`}>
                          <Mail size={13} /> {selectedAppointment.email}
                        </a>
                        <a href={`tel:${selectedAppointment.phone}`}>
                          <Phone size={13} /> {selectedAppointment.phone}
                        </a>
                      </div>
                    </div>
                    <span className={`appt-badge status-${selectedAppointment.status.toLowerCase()}`}>
                      {selectedAppointment.status}
                    </span>
                  </div>

                  {selectedAppointment.message && (
                    <div className="appt-client-note">
                      <span>CLIENT MESSAGE</span>
                      <p>{selectedAppointment.message}</p>
                    </div>
                  )}

                  {readOnly === false && (
                    <div className="appt-quick-actions">
                      <button
                        type="button"
                        disabled={busy}
                        className="appt-action-btn is-confirm"
                        onClick={() => saveAppointmentChanges({ status: "Confirmed" })}
                      >
                        <CheckCircle2 size={14} /> Confirm
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        className="appt-action-btn"
                        onClick={() => saveAppointmentChanges({ status: "Completed" })}
                      >
                        Mark Completed
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        className="appt-action-btn"
                        onClick={() => saveAppointmentChanges({ status: "Cancelled" })}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        className="appt-action-btn is-danger"
                        onClick={() => saveAppointmentChanges({ status: "Rejected" })}
                      >
                        Reject
                      </button>
                    </div>
                  )}

                  {/* Assign / Edit Details Form */}
                  <div className="appt-edit-grid">
                    {availableSlots.length > 0 && readOnly === false && (
                      <label className="appt-field appt-field-full">
                        <span>Assign from open time slots</span>
                        <select
                          value=""
                          onChange={(e) => {
                            const picked = availableSlots.find((s) => s._id === e.target.value);
                            if (!picked) return;
                            setDraft((prev) => ({
                              ...prev,
                              date: picked.date,
                              time: picked.time,
                              durationMinutes: picked.durationMinutes || prev.durationMinutes,
                              status: prev.status === "Pending" ? "Confirmed" : "Rescheduled",
                            }));
                          }}
                        >
                          <option value="">— Pick an open slot to assign —</option>
                          {availableSlots.map((s) => (
                            <option key={s._id} value={s._id}>
                              {s.date} · {s.time} ({s.durationMinutes}m · {s.mode}
                              {s.label ? ` · ${s.label}` : ""})
                            </option>
                          ))}
                        </select>
                      </label>
                    )}

                    <label className="appt-field">
                      <span>Status</span>
                      <select
                        disabled={readOnly}
                        value={draft.status}
                        onChange={(e) => setDraft({ ...draft, status: e.target.value })}
                      >
                        {STATUS_OPTIONS.filter((s) => s !== "All").map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </label>

                    <label className="appt-field">
                      <span>Payment status</span>
                      <select
                        disabled={readOnly}
                        value={draft.paymentStatus}
                        onChange={(e) => setDraft({ ...draft, paymentStatus: e.target.value })}
                      >
                        {PAYMENT_OPTIONS.map((p) => (
                          <option key={p}>{p}</option>
                        ))}
                      </select>
                    </label>

                    <label className="appt-field">
                      <span>Date</span>
                      <input
                        type="date"
                        disabled={readOnly}
                        value={draft.date}
                        onChange={(e) => setDraft({ ...draft, date: e.target.value })}
                      />
                    </label>

                    <label className="appt-field">
                      <span>Time</span>
                      <input
                        type="time"
                        disabled={readOnly}
                        value={draft.time}
                        onChange={(e) => setDraft({ ...draft, time: e.target.value })}
                      />
                    </label>

                    <label className="appt-field">
                      <span>Service</span>
                      <select
                        disabled={readOnly}
                        value={draft.service}
                        onChange={(e) => setDraft({ ...draft, service: e.target.value })}
                      >
                        {services.map((s) => (
                          <option key={s}>{s}</option>
                        ))}
                      </select>
                    </label>

                    <label className="appt-field">
                      <span>Session mode</span>
                      <select
                        disabled={readOnly}
                        value={draft.mode}
                        onChange={(e) => setDraft({ ...draft, mode: e.target.value })}
                      >
                        <option>Online</option>
                        <option>In-person</option>
                      </select>
                    </label>

                    <label className="appt-field">
                      <span>Duration (minutes)</span>
                      <input
                        type="number"
                        min={15}
                        max={240}
                        step={5}
                        disabled={readOnly}
                        value={draft.durationMinutes}
                        onChange={(e) => setDraft({ ...draft, durationMinutes: e.target.value })}
                      />
                    </label>

                    <label className="appt-field">
                      <span>
                        {draft.mode === "Online" ? (
                          <><Video size={12} /> Meeting link</>
                        ) : (
                          <><MapPin size={12} /> Clinic / Location</>
                        )}
                      </span>
                      <input
                        disabled={readOnly}
                        placeholder={
                          draft.mode === "Online"
                            ? "https://meet.google.com/..."
                            : "Room / Address"
                        }
                        value={draft.mode === "Online" ? draft.meetingLink : draft.location}
                        onChange={(e) =>
                          setDraft(
                            draft.mode === "Online"
                              ? { ...draft, meetingLink: e.target.value }
                              : { ...draft, location: e.target.value }
                          )
                        }
                      />
                    </label>

                    <label className="appt-field appt-field-full">
                      <span>Private counsellor / admin notes</span>
                      <textarea
                        rows={3}
                        disabled={readOnly}
                        placeholder="Session preparation, follow-up reminders, intake context..."
                        value={draft.adminNotes}
                        onChange={(e) => setDraft({ ...draft, adminNotes: e.target.value })}
                      />
                    </label>
                  </div>

                  {readOnly === false && (
                    <div className="appt-inspector-footer">
                      <button
                        type="button"
                        disabled={busy}
                        className="button button-dark"
                        onClick={() => saveAppointmentChanges()}
                      >
                        {busy ? "Saving..." : "Save Changes"}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        className="delete-button"
                        onClick={() => deleteAppointment(selectedAppointment._id)}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  )}

                  {/* Activity Timeline */}
                  <div className="appt-timeline">
                    <h3>
                      <History size={15} /> Activity &amp; Audit Trail
                    </h3>
                    {(!selectedAppointment.activityLog ||
                      selectedAppointment.activityLog.length === 0) ? (
                      <p className="appt-empty-msg">No recorded events yet.</p>
                    ) : (
                      <ul>
                        {[...selectedAppointment.activityLog].reverse().map((item, i) => (
                          <li key={i}>
                            <div className="appt-timeline-top">
                              <strong>{item.action}</strong>
                              <span>
                                {new Date(item.at).toLocaleString("en-US", {
                                  month: "short",
                                  day: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            </div>
                            {item.note && <p>{item.note}</p>}
                            <small>by {item.by || "System"}</small>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}
            </section>
          </div>
        ) : (
          /* Time Slots Manager Tab */
          <div className="appt-slots-layout">
            {readOnly === false && (
              <section className="admin-panel appt-slot-creator">
                <div className="appt-slot-creator-head">
                  <h2>Create &amp; Assign Time Slots</h2>
                  <div className="appt-slot-mode-toggle">
                    <button
                      type="button"
                      className={slotMode === "range" ? "is-active" : ""}
                      onClick={() => setSlotMode("range")}
                    >
                      Bulk Range
                    </button>
                    <button
                      type="button"
                      className={slotMode === "single" ? "is-active" : ""}
                      onClick={() => setSlotMode("single")}
                    >
                      Single Slot
                    </button>
                  </div>
                </div>

                <form className="appt-slot-form" onSubmit={createSlots}>
                  <label className="appt-field">
                    <span>Date</span>
                    <input
                      type="date"
                      required
                      value={slotForm.date}
                      onChange={(e) => setSlotForm({ ...slotForm, date: e.target.value })}
                    />
                  </label>

                  {slotMode === "range" ? (
                    <>
                      <label className="appt-field">
                        <span>Start time</span>
                        <input
                          type="time"
                          required
                          value={slotForm.startTime}
                          onChange={(e) => setSlotForm({ ...slotForm, startTime: e.target.value })}
                        />
                      </label>
                      <label className="appt-field">
                        <span>End time</span>
                        <input
                          type="time"
                          required
                          value={slotForm.endTime}
                          onChange={(e) => setSlotForm({ ...slotForm, endTime: e.target.value })}
                        />
                      </label>
                      <label className="appt-field">
                        <span>Interval (min)</span>
                        <select
                          value={slotForm.intervalMinutes}
                          onChange={(e) =>
                            setSlotForm({ ...slotForm, intervalMinutes: Number(e.target.value) })
                          }
                        >
                          <option value={30}>30 min</option>
                          <option value={45}>45 min</option>
                          <option value={60}>60 min</option>
                          <option value={90}>90 min</option>
                        </select>
                      </label>
                    </>
                  ) : (
                    <label className="appt-field">
                      <span>Time</span>
                      <input
                        type="time"
                        required
                        value={slotForm.time}
                        onChange={(e) => setSlotForm({ ...slotForm, time: e.target.value })}
                      />
                    </label>
                  )}

                  <label className="appt-field">
                    <span>Session duration (min)</span>
                    <input
                      type="number"
                      min={15}
                      max={240}
                      step={5}
                      value={slotForm.durationMinutes}
                      onChange={(e) =>
                        setSlotForm({ ...slotForm, durationMinutes: Number(e.target.value) })
                      }
                    />
                  </label>

                  <label className="appt-field">
                    <span>Allowed mode</span>
                    <select
                      value={slotForm.mode}
                      onChange={(e) => setSlotForm({ ...slotForm, mode: e.target.value })}
                    >
                      <option value="Both">Both (Online &amp; In-person)</option>
                      <option value="Online">Online only</option>
                      <option value="In-person">In-person only</option>
                    </select>
                  </label>

                  <label className="appt-field">
                    <span>Label (optional)</span>
                    <input
                      placeholder="e.g. Morning block"
                      value={slotForm.label}
                      onChange={(e) => setSlotForm({ ...slotForm, label: e.target.value })}
                    />
                  </label>

                  <div className="appt-slot-submit">
                    <button type="submit" disabled={busy} className="button button-dark">
                      <Plus size={15} />{" "}
                      {slotMode === "range" ? "Generate Slots" : "Add Slot"}
                    </button>
                  </div>
                </form>
              </section>
            )}

            <section className="admin-panel">
              <div className="appt-slots-list-head">
                <h2>
                  {selectedDate
                    ? `Slots for ${formatDateHeading(selectedDate)}`
                    : "All Scheduled & Open Time Slots"}
                </h2>
                <span>{filteredSlots.length} total</span>
              </div>

              {filteredSlots.length === 0 ? (
                <p className="appt-empty-msg">
                  No time slots created yet for this selection.
                </p>
              ) : (
                <div className="appt-slot-grid">
                  {filteredSlots.map((slot) => (
                    <article
                      key={slot._id}
                      className={`appt-slot-card slot-${slot.status.toLowerCase()}`}
                    >
                      <div className="appt-slot-card-top">
                        <strong>{slot.date}</strong>
                        <span className={`appt-badge slot-badge-${slot.status.toLowerCase()}`}>
                          {slot.status}
                        </span>
                      </div>
                      <div className="appt-slot-time">
                        <Clock size={14} /> {slot.time} · {slot.durationMinutes} min
                      </div>
                      <div className="appt-slot-meta">
                        <span>{slot.mode}</span>
                        <span>· {Math.max(slot.bookingIds?.length || 0, slot.bookingId ? 1 : 0)}/{slot.capacity || 1} registrations</span>
                        {slot.label && <span>· {slot.label}</span>}
                      </div>

                      {readOnly === false && (
                        <div className="appt-slot-actions">
                          {slot.status === "Available" && (
                            <button
                              type="button"
                              className="appt-action-btn is-confirm"
                              onClick={() => openNewModalForSlot(slot)}
                            >
                              Assign Client
                            </button>
                          )}
                          {slot.status !== "Booked" && (
                            <button
                              type="button"
                              disabled={busy}
                              className="appt-action-btn"
                              onClick={() => toggleSlotBlock(slot)}
                            >
                              {slot.status === "Blocked" ? (
                                <><Unlock size={13} /> Unblock</>
                              ) : (
                                <><Lock size={13} /> Block</>
                              )}
                            </button>
                          )}
                          {slot.status !== "Booked" && (
                            <button
                              type="button"
                              disabled={busy}
                              className="delete-button"
                              onClick={() => deleteSlot(slot._id)}
                            >
                              <Trash2 size={14} />
                            </button>
                          )}
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>

      {/* New Appointment Modal */}
      {showNewModal && (
        <div className="appt-modal-backdrop" role="dialog" aria-modal="true" aria-label="New Appointment">
          <div className="appt-modal">
            <div className="appt-modal-head">
              <h2>New Appointment</h2>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setShowNewModal(false)}
              >
                <X size={18} />
              </button>
            </div>
            <form className="appt-modal-form" onSubmit={createAppointment}>
              <div className="appt-edit-grid">
                <label className="appt-field">
                  <span>Client name *</span>
                  <input
                    required
                    value={newForm.name}
                    onChange={(e) => setNewForm({ ...newForm, name: e.target.value })}
                  />
                </label>
                <label className="appt-field">
                  <span>Email *</span>
                  <input
                    required
                    type="email"
                    value={newForm.email}
                    onChange={(e) => setNewForm({ ...newForm, email: e.target.value })}
                  />
                </label>
                <label className="appt-field">
                  <span>Phone *</span>
                  <input
                    required
                    value={newForm.phone}
                    onChange={(e) => setNewForm({ ...newForm, phone: e.target.value })}
                  />
                </label>
                <label className="appt-field">
                  <span>Service</span>
                  <select
                    value={newForm.service}
                    onChange={(e) => setNewForm({ ...newForm, service: e.target.value })}
                  >
                    {services.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </label>
                <label className="appt-field">
                  <span>Date *</span>
                  <input
                    required
                    type="date"
                    value={newForm.date}
                    onChange={(e) => setNewForm({ ...newForm, date: e.target.value })}
                  />
                </label>
                <label className="appt-field">
                  <span>Time *</span>
                  <input
                    required
                    type="time"
                    value={newForm.time}
                    onChange={(e) => setNewForm({ ...newForm, time: e.target.value })}
                  />
                </label>
                <label className="appt-field">
                  <span>Mode</span>
                  <select
                    value={newForm.mode}
                    onChange={(e) => setNewForm({ ...newForm, mode: e.target.value })}
                  >
                    <option>Online</option>
                    <option>In-person</option>
                  </select>
                </label>
                <label className="appt-field">
                  <span>Source</span>
                  <select
                    value={newForm.source}
                    onChange={(e) => setNewForm({ ...newForm, source: e.target.value })}
                  >
                    {SOURCE_OPTIONS.map((src) => (
                      <option key={src}>{src}</option>
                    ))}
                  </select>
                </label>
                <label className="appt-field">
                  <span>Initial status</span>
                  <select
                    value={newForm.status}
                    onChange={(e) => setNewForm({ ...newForm, status: e.target.value })}
                  >
                    <option>Confirmed</option>
                    <option>Pending</option>
                  </select>
                </label>
                <label className="appt-field">
                  <span>Payment</span>
                  <select
                    value={newForm.paymentStatus}
                    onChange={(e) => setNewForm({ ...newForm, paymentStatus: e.target.value })}
                  >
                    {PAYMENT_OPTIONS.map((p) => (
                      <option key={p}>{p}</option>
                    ))}
                  </select>
                </label>
                <label className="appt-field appt-field-full">
                  <span>Admin notes (optional)</span>
                  <textarea
                    rows={3}
                    value={newForm.adminNotes}
                    onChange={(e) => setNewForm({ ...newForm, adminNotes: e.target.value })}
                  />
                </label>
              </div>
              <div className="appt-modal-actions">
                <button
                  type="button"
                  className="button button-outline"
                  onClick={() => setShowNewModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" disabled={busy} className="button button-dark">
                  {busy ? "Creating..." : "Create & Assign Slot"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
