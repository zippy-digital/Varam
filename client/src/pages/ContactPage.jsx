import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowUpRight,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flower2,
  Mail,
  MessageSquareHeart,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import api from "../services/api";
import { useSiteSettings } from "../context/SiteSettingsContext";
import contactFormDefaults from "../data/contactFormDefaults";

function initialValues(fields) {
  return Object.fromEntries(fields.map(field => [
    field.key,
    field.type === "checkbox" ? false : "",
  ]));
}

function formatTime(time) {
  const [hours, minutes] = time.split(":").map(Number);
  const period = hours >= 12 ? "PM" : "AM";
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${period}`;
}

function formatBookingDate(date) {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T12:00:00.000Z`));
}

function getCalendarCells(month) {
  const [year, monthNumber] = month.split("-").map(Number);
  const firstDay = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay();
  const offset = (firstDay + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate();
  return [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => {
      const day = String(index + 1).padStart(2, "0");
      return `${month}-${day}`;
    }),
  ];
}

function shiftCalendarMonth(month, amount) {
  const [year, monthNumber] = month.split("-").map(Number);
  const next = new Date(Date.UTC(year, monthNumber - 1 + amount, 1));
  return `${next.getUTCFullYear()}-${String(next.getUTCMonth() + 1).padStart(2, "0")}`;
}

export default function ContactPage() {
  const { settings } = useSiteSettings();
  const [searchParams] = useSearchParams();
  const contact = { ...contactFormDefaults, ...settings.contactForm };
  const enabledFields = contact.fields.filter(field => field.enabled);
  const hasReplyPreference = enabledFields.some(field => field.key === "subject");
  const [form, setForm] = useState(() => initialValues(enabledFields));
  const [formMode, setFormMode] = useState(() => searchParams.get("tab") === "booking" ? "booking" : "enquiry");
  const [replyPreference, setReplyPreference] = useState("Email");
  const [status, setStatus] = useState("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [bookingOptions, setBookingOptions] = useState({ sessionDurations: [], timezone: "Asia/Kolkata" });
  const [bookingOptionsError, setBookingOptionsError] = useState("");
  const [services, setServices] = useState(["Addiction Counselling", "Identity Work"]);
  const [calendarMonth, setCalendarMonth] = useState(() =>
    new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 7));
  const [availableDates, setAvailableDates] = useState([]);
  const [calendarLoading, setCalendarLoading] = useState(false);
  const [calendarError, setCalendarError] = useState("");
  const [bookingForm, setBookingForm] = useState({
    name: "",
    email: "",
    phone: "",
    service: "Addiction Counselling",
    date: new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }),
    time: "",
    durationMinutes: 30,
    mode: "Online",
    message: "",
    consent: false,
  });
  const [availableSlots, setAvailableSlots] = useState([]);
  const [slotRefresh, setSlotRefresh] = useState(0);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [slotsError, setSlotsError] = useState("");
  const [bookingStage, setBookingStage] = useState("");
  const [bookingBusy, setBookingBusy] = useState(false);
  const calendarCells = useMemo(() => getCalendarCells(calendarMonth), [calendarMonth]);
  const availableDateSet = useMemo(() => new Set(availableDates), [availableDates]);
  const todayDate = new Date().toLocaleDateString("en-CA", { timeZone: bookingOptions.timezone });
  const calendarMonthLabel = useMemo(() => {
    const [year, month] = calendarMonth.split("-").map(Number);
    return new Intl.DateTimeFormat("en-US", {
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(Date.UTC(year, month - 1, 1)));
  }, [calendarMonth]);

  const todayStamp = useMemo(() => new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }), []);

  useEffect(() => {
    setReplyPreference(previous =>
      contact.replyOptions.includes(previous) ? previous : contact.replyOptions[0]);
  }, [contact.replyOptions]);

  useEffect(() => {
    if (searchParams.get("tab") === "booking") {
      setFormMode("booking");
      setBookingStage("date");
    }
  }, [searchParams]);

  useEffect(() => {
    if (formMode !== "booking") return undefined;
    const refreshSlots = () => {
      if (document.visibilityState === "visible") {
        setSlotRefresh(current => current + 1);
      }
    };
    window.addEventListener("focus", refreshSlots);
    const refreshInterval = window.setInterval(refreshSlots, 15000);
    return () => {
      window.removeEventListener("focus", refreshSlots);
      window.clearInterval(refreshInterval);
    };
  }, [formMode]);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get("/booking-options"),
      api.get("/services").catch(() => ({ data: [] })),
    ]).then(([optionsResponse, servicesResponse]) => {
      if (!active) return;
      const options = optionsResponse.data;
      setBookingOptions(options);
      setBookingForm(previous => ({
        ...previous,
        durationMinutes: options.sessionDurations[0] || 30,
        service: servicesResponse.data?.[0]?.title || previous.service,
      }));
      if (servicesResponse.data?.length) {
        setServices(servicesResponse.data.map(service => service.title));
      }
    }).catch(error => {
      if (active) {
        setBookingOptionsError(error.response?.data?.message || "Booking options are unavailable right now.");
      }
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (formMode !== "booking" || !bookingForm.date || !bookingForm.durationMinutes) return undefined;
    let active = true;
    setSlotsLoading(true);
    setSlotsError("");
    setAvailableSlots([]);
    api.get("/slots", {
      params: { date: bookingForm.date, durationMinutes: bookingForm.durationMinutes },
    }).then(({ data }) => {
      if (active) {
        setAvailableSlots(data);
        setBookingForm(previous => data.some(slot => slot.time === previous.time)
          ? previous
          : { ...previous, time: "" });
      }
    }).catch(error => {
      if (active) setSlotsError(error.response?.data?.message || "Could not load available times.");
    }).finally(() => {
      if (active) setSlotsLoading(false);
    });
    return () => { active = false; };
  }, [formMode, bookingForm.date, bookingForm.durationMinutes, slotRefresh]);

  useEffect(() => {
    if (bookingStage !== "date") return undefined;
    let active = true;
    setCalendarLoading(true);
    setCalendarError("");
    api.get("/calendar", { params: { month: calendarMonth } })
      .then(({ data }) => {
        if (active) setAvailableDates(data.availableDates || []);
      })
      .catch(error => {
        if (active) {
          setCalendarError(error.response?.data?.message || "Could not load available dates.");
        }
      })
      .finally(() => {
        if (active) setCalendarLoading(false);
      });
    return () => { active = false; };
  }, [bookingStage, calendarMonth, slotRefresh]);

  function updateBooking(field, value) {
    setBookingForm(previous => ({ ...previous, [field]: value }));
  }

  function openBookingCalendar() {
    setFormMode("booking");
    setCalendarMonth((bookingForm.date || todayDate).slice(0, 7));
    setBookingStage("date");
  }

  function selectBookingDate(date) {
    setBookingForm(previous => ({
      ...previous,
      date,
      time: "",
      durationMinutes: bookingOptions.sessionDurations.includes(previous.durationMinutes)
        ? previous.durationMinutes
        : bookingOptions.sessionDurations[0] || 30,
    }));
    setSlotsError("");
    setBookingStage("time");
  }

  function closeBookingFlow() {
    if (bookingBusy) return;
    setBookingStage("");
    if (bookingStage === "success") {
      setBookingForm(previous => ({
        ...previous,
        name: "",
        email: "",
        phone: "",
        time: "",
        message: "",
        consent: false,
      }));
    }
  }

  function handleChange(event) {
    const { name, value, type, checked } = event.target;
    setForm(previous => ({ ...previous, [name]: type === "checkbox" ? checked : value }));
  }

  function handleTopicSelect(topic) {
    setForm(previous => ({ ...previous, subject: previous.subject === topic ? "" : topic }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus("submitting");
    setErrorMsg("");
    const payload = { ...form };
    if (payload.subject !== undefined) {
      payload.subject = payload.subject.trim()
        ? `${payload.subject.trim()} (Preferred: ${replyPreference})`
        : `Preferred reply: ${replyPreference}`;
    }

    try {
      await api.post("/contact", payload);
      setStatus("success");
      setForm(initialValues(enabledFields));
    } catch (error) {
      setStatus("error");
      setErrorMsg(
        error.response?.data?.message ||
          "Unable to send right now. Please try again in a moment."
      );
    }
  }

  async function submitBooking() {
    setBookingBusy(true);
    setSlotsError("");
    try {
      await api.post("/bookings", bookingForm);
      setBookingStage("success");
    } catch (error) {
      setBookingStage("details");
      setSlotsError(error.response?.data?.message || "Could not submit the booking request.");
      setSlotRefresh(current => current + 1);
    } finally {
      setBookingBusy(false);
    }
  }

  useEffect(() => {
    if (!bookingStage) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function handleKeyDown(event) {
      if (event.key === "Escape" && !bookingBusy) closeBookingFlow();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [bookingStage, bookingBusy]);

  return (
    <main className="contact-page section">
      <div className="contact-backdrop-sun" aria-hidden="true" />
      <div className="contact-layout">
        <section className="contact-editorial">
          <span className="eyebrow">{contact.eyebrow}</span>
          <h1>{contact.heading}</h1>
          <p className="contact-lead">{contact.intro}</p>

          {enabledFields.some(field => field.key === "subject") && contact.topics.length > 0 && (
            <div className="contact-topics">
              <span className="contact-topics-label">{contact.topicsLabel}</span>
              <div className="contact-topic-pills">
                {contact.topics.map(topic => {
                  const active = form.subject === topic ||
                    form.subject?.startsWith(`${topic} (Preferred:`);
                  return (
                    <button
                      key={topic}
                      type="button"
                      className={`contact-pill ${active ? "is-active" : ""}`}
                      onClick={() => handleTopicSelect(topic)}
                    >
                      {active && <Check size={13} strokeWidth={2.5} />}
                      <span>{topic}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="contact-sanctuary-card">
            <div className="contact-sanctuary-watermark" aria-hidden="true">
              <Flower2 size={110} strokeWidth={0.7} />
            </div>
            <div className="contact-detail-row">
              <div className="contact-detail-icon"><Mail size={17} /></div>
              <div>
                <span className="contact-detail-label">{contact.emailLabel}</span>
                <a href={`mailto:${contact.emailAddress}`} className="contact-detail-value">{contact.emailAddress}</a>
              </div>
            </div>
            <div className="contact-detail-row">
              <div className="contact-detail-icon"><Clock size={17} /></div>
              <div>
                <span className="contact-detail-label">{contact.responseLabel}</span>
                <p className="contact-detail-value">{contact.responseText}</p>
              </div>
            </div>
            <div className="contact-detail-row">
              <div className="contact-detail-icon"><ShieldCheck size={17} /></div>
              <div>
                <span className="contact-detail-label">{contact.privacyLabel}</span>
                <p className="contact-detail-value">{contact.privacyText}</p>
              </div>
            </div>
            <div className="contact-book-nudge">
              <span>{contact.approachText}</span>
              <Link to="/approach" className="text-link">{contact.approachLinkLabel} <ArrowUpRight size={15} /></Link>
            </div>
          </div>
        </section>

        <section className="contact-letter-wrap" aria-label="Contact and booking forms">
          <div className="contact-form-mode-tabs" role="tablist" aria-label="Choose a contact option">
            <button type="button" role="tab" aria-selected={formMode === "enquiry"} className={formMode === "enquiry" ? "is-active" : ""} onClick={() => { setFormMode("enquiry"); setBookingStage(""); }}>Send an enquiry</button>
            <button type="button" role="tab" aria-selected={formMode === "booking"} className={formMode === "booking" ? "is-active" : ""} onClick={openBookingCalendar}>Book a session</button>
          </div>
          <div className="contact-letter-card">
            <div className="contact-letter-header">
              <div className="contact-letter-brand"><Flower2 size={18} strokeWidth={1.6} /><span>{contact.formBrand}</span></div>
              <div className="contact-postmark" aria-label={`Date ${todayStamp}`}><span>{todayStamp}</span></div>
            </div>
            {formMode === "enquiry" && status === "success" ? (
              <div className="contact-success-state" role="status">
                <div className="contact-success-seal"><Sparkles size={26} strokeWidth={1.5} /></div>
                <h2>{contact.successTitle}</h2>
                <p>{contact.successMessage}{hasReplyPreference && <> We will reply via <strong>{replyPreference.toLowerCase()}</strong>.</>}</p>
                <div className="contact-success-actions">
                  <button type="button" className="button button-dark" onClick={() => setStatus("idle")}>{contact.sendAnotherLabel}</button>
                  <Link to="/services" className="text-link">{contact.servicesLinkLabel} <ArrowUpRight size={15} /></Link>
                </div>
              </div>
            ) : formMode === "enquiry" ? (
              <form className="contact-letter-form" onSubmit={handleSubmit}>
                <div className="contact-field-grid">
                  {enabledFields.filter(field => field.key !== "consent" && field.type !== "checkbox").map(field => (
                    <label className={`contact-field ${field.key === "message" || field.type === "textarea" ? "contact-field-full" : ""}`} key={field.key}>
                      <span className="contact-field-label">{field.label}{field.required ? " *" : ""}</span>
                      {field.type === "textarea" ? (
                        <textarea
                          required={field.required}
                          rows={5}
                          name={field.key}
                          maxLength={field.key === "message" ? 4000 : 1000}
                          placeholder={field.placeholder}
                          value={form[field.key] || ""}
                          onChange={handleChange}
                        />
                      ) : field.type === "select" ? (
                        <select required={field.required} name={field.key} value={form[field.key] || ""} onChange={handleChange}>
                          <option value="">Select an option</option>
                          {field.options.map(option => <option key={option} value={option}>{option}</option>)}
                        </select>
                      ) : (
                        <input
                          required={field.required}
                          type={field.type}
                          name={field.key}
                          placeholder={field.placeholder}
                          value={form[field.key] || ""}
                          onChange={handleChange}
                          maxLength={field.key === "name" ? 120 : 1000}
                        />
                      )}
                    </label>
                  ))}
                </div>

                {hasReplyPreference && <div className="contact-reply-pref">
                  <span className="contact-field-label">{contact.replyPreferenceLabel}</span>
                  <div className="contact-reply-toggle" role="group" aria-label={contact.replyPreferenceLabel}>
                    {contact.replyOptions.map((id, index) => {
                      const Icon = [Mail, Phone, MessageSquareHeart][index];
                      return (
                      <button
                        key={id}
                        type="button"
                        className={`contact-reply-option ${replyPreference === id ? "is-selected" : ""}`}
                        onClick={() => setReplyPreference(id)}
                      >
                        <Icon size={14} /><span>{id}</span>
                      </button>
                    );})}
                  </div>
                </div>}

                {enabledFields.filter(field => field.type === "checkbox").map(field => (
                  <label className="contact-consent" key={field.key}>
                    <input type="checkbox" name={field.key} checked={Boolean(form[field.key])} onChange={handleChange} required={field.required} />
                    <span className="contact-consent-box" aria-hidden="true">
                      {form[field.key] && <Check size={12} strokeWidth={3} />}
                    </span>
                    <span className="contact-consent-text">{field.key === "consent" ? contact.consentText : field.label}</span>
                  </label>
                ))}

                {status === "error" && <p className="contact-error-banner" role="alert">{errorMsg}</p>}
                <div className="contact-submit-row">
                  <button type="submit" className="button button-dark contact-submit-btn" disabled={status === "submitting"}>
                    <span>{status === "submitting" ? "Sending note..." : contact.submitLabel}</span><Send size={15} />
                  </button>
                  <span className="contact-submit-hint">{contact.submitHint}</span>
                </div>
              </form>
            ) : (
              <div className="booking-launch-panel">
                <div className="booking-launch-icon"><CalendarDays size={23} /></div>
                <h2>Find a time that feels right</h2>
                <p>Choose an available day and time, then share a few details to send your session request.</p>
                {bookingOptionsError && <p className="contact-error-banner" role="alert">{bookingOptionsError}</p>}
                {bookingOptions.sessionDurations.length === 0 && !bookingOptionsError
                  ? <p className="contact-error-banner" role="status">Online booking is not set up yet. Please contact us directly.</p>
                  : <button type="button" className="button button-dark" onClick={openBookingCalendar}>
                      Choose a date <ArrowUpRight size={16} />
                    </button>}
              </div>
            )}
          </div>
        </section>
      </div>
      {bookingStage && (
        <div className="booking-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) closeBookingFlow(); }}>
          <section className="booking-flow-modal" role="dialog" aria-modal="true" aria-labelledby="booking-modal-title">
            <header className="booking-flow-header">
              <div>
                <span className="eyebrow">{bookingStage === "success" ? "REQUEST RECEIVED" : "VARAM LIFE RESET · SESSION BOOKING"}</span>
                <h2 id="booking-modal-title">
                  {bookingStage === "date" && "Choose a day"}
                  {bookingStage === "time" && "Choose a time"}
                  {bookingStage === "details" && "Your details"}
                  {bookingStage === "review" && "Review your request"}
                  {bookingStage === "success" && "Your request is on its way"}
                </h2>
                <p>
                  {bookingStage === "date" && "Select an available day to see appointment times."}
                  {bookingStage === "time" && "Choose a session length and an available start time."}
                  {bookingStage === "details" && "Tell us how to reach you and prepare for your session."}
                  {bookingStage === "review" && "Check your details before sending the request."}
                  {bookingStage === "success" && "We received your request. The practice will contact you to confirm the appointment."}
                </p>
              </div>
              <button type="button" className="booking-modal-close" aria-label="Close booking dialog" disabled={bookingBusy} onClick={closeBookingFlow}>×</button>
            </header>

            {["date", "time", "details"].includes(bookingStage) && (
              <div className="booking-stepper" aria-label="Booking steps">
                {["Choose day", "Choose time", "Your details"].map((label, index) => {
                  const stepIndex = { date: 0, time: 1, details: 2 }[bookingStage];
                  return <div key={label} className={index === stepIndex ? "is-current" : index < stepIndex ? "is-complete" : ""}>
                    <span>{index < stepIndex ? <Check size={13} /> : index + 1}</span>{label}
                  </div>;
                })}
              </div>
            )}

            {bookingStage === "date" && (
              <div className="booking-calendar-view">
                <div className="booking-calendar-month">
                  <button type="button" className="booking-icon-button" aria-label="Previous month" disabled={calendarMonth <= todayDate.slice(0, 7) || calendarLoading} onClick={() => setCalendarMonth(month => shiftCalendarMonth(month, -1))}><ChevronLeft size={20} /></button>
                  <h3>{calendarMonthLabel}</h3>
                  <button type="button" className="booking-icon-button" aria-label="Next month" disabled={calendarLoading} onClick={() => setCalendarMonth(month => shiftCalendarMonth(month, 1))}><ChevronRight size={20} /></button>
                </div>
                <div className="booking-calendar-grid" aria-label="Choose an available day">
                  {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map(day => <span className="booking-calendar-weekday" key={day}>{day}</span>)}
                  {calendarCells.map((date, index) => date ? (
                    <button
                      type="button"
                      key={date}
                      disabled={calendarLoading || date < todayDate || !availableDateSet.has(date)}
                      className={`${availableDateSet.has(date) ? "has-availability" : ""} ${date === bookingForm.date ? "is-selected" : ""}`}
                      aria-label={formatBookingDate(date)}
                      aria-pressed={date === bookingForm.date}
                      onClick={() => selectBookingDate(date)}
                    >
                      {Number(date.slice(-2))}
                    </button>
                  ) : <span className="booking-calendar-empty" key={`empty-${index}`} />)}
                </div>
                {calendarLoading && <p className="booking-flow-note">Finding available days…</p>}
                {calendarError && <p className="contact-error-banner" role="alert">{calendarError}</p>}
                {!calendarLoading && !calendarError && availableDates.length === 0 && <p className="booking-flow-note">No days have available sessions this month. Try another month.</p>}
                {bookingOptionsError && <p className="contact-error-banner" role="alert">{bookingOptionsError}</p>}
              </div>
            )}

            {bookingStage === "time" && (
              <div className="booking-time-view">
                <button type="button" className="booking-back-link" onClick={() => setBookingStage("date")}><ArrowLeft size={15} /> Change day</button>
                <h3>{formatBookingDate(bookingForm.date)}</h3>
                <label className="contact-field booking-duration-field">
                  <span className="contact-field-label">Session length</span>
                  <select value={bookingForm.durationMinutes} disabled={bookingOptions.sessionDurations.length === 0} onChange={event => setBookingForm(previous => ({ ...previous, durationMinutes: Number(event.target.value), time: "" }))}>
                    {bookingOptions.sessionDurations.map(duration => <option key={duration} value={duration}>{duration >= 60 ? `${duration / 60} hour${duration > 60 ? "s" : ""}` : `${duration} minutes`}</option>)}
                  </select>
                </label>
                {slotsLoading && <p className="booking-flow-note">Loading times…</p>}
                {slotsError && <p className="contact-error-banner" role="alert">{slotsError}</p>}
                {!slotsLoading && !slotsError && availableSlots.length === 0 && <p className="booking-flow-note">No times are available for this day and session length. Go back to choose another day.</p>}
                <div className="booking-time-options">
                  {availableSlots.map(slot => <button
                    type="button"
                    key={slot.time}
                    className={bookingForm.time === slot.time ? "is-selected" : ""}
                    aria-pressed={bookingForm.time === slot.time}
                    onClick={() => updateBooking("time", slot.time)}
                  >
                    {formatTime(slot.time)}
                    <span>{slot.remaining} spot{slot.remaining === 1 ? "" : "s"}</span>
                  </button>)}
                </div>
                <div className="booking-modal-actions">
                  <button type="button" className="button button-outline" onClick={() => setBookingStage("date")}>Back</button>
                  <button type="button" className="button button-dark" disabled={!bookingForm.time || slotsLoading} onClick={() => setBookingStage("details")}>Continue</button>
                </div>
              </div>
            )}

            {bookingStage === "details" && (
              <form className="booking-details-form" onSubmit={event => { event.preventDefault(); setBookingStage("review"); }}>
                <div className="booking-selected-summary">
                  <CalendarDays size={18} />
                  <span>{formatBookingDate(bookingForm.date)} · {formatTime(bookingForm.time)} · {bookingForm.durationMinutes} min</span>
                  <button type="button" onClick={() => setBookingStage("time")}>Change</button>
                </div>
                <div className="contact-field-grid">
                  <label className="contact-field"><span className="contact-field-label">Your name *</span><input required maxLength={120} value={bookingForm.name} onChange={event => updateBooking("name", event.target.value)} /></label>
                  <label className="contact-field"><span className="contact-field-label">Email address *</span><input required type="email" value={bookingForm.email} onChange={event => updateBooking("email", event.target.value)} /></label>
                  <label className="contact-field"><span className="contact-field-label">Phone number *</span><input required type="tel" value={bookingForm.phone} onChange={event => updateBooking("phone", event.target.value)} /></label>
                  <label className="contact-field"><span className="contact-field-label">Service *</span><select required value={bookingForm.service} onChange={event => updateBooking("service", event.target.value)}>{services.map(service => <option key={service} value={service}>{service}</option>)}</select></label>
                  <label className="contact-field"><span className="contact-field-label">Session mode *</span><select required value={bookingForm.mode} onChange={event => updateBooking("mode", event.target.value)}><option value="Online">Online</option><option value="In-person">In-person</option></select></label>
                  <label className="contact-field contact-field-full"><span className="contact-field-label">Anything you would like us to know? (optional)</span><textarea rows={3} maxLength={2000} value={bookingForm.message} onChange={event => updateBooking("message", event.target.value)} /></label>
                </div>
                <label className="contact-consent"><input type="checkbox" checked={bookingForm.consent} onChange={event => updateBooking("consent", event.target.checked)} required /><span className="contact-consent-box" aria-hidden="true">{bookingForm.consent && <Check size={12} strokeWidth={3} />}</span><span className="contact-consent-text">I agree to be contacted about this booking request.</span></label>
                {slotsError && <p className="contact-error-banner" role="alert">{slotsError}</p>}
                <div className="booking-modal-actions">
                  <button type="button" className="button button-outline" onClick={() => setBookingStage("time")}>Back</button>
                  <button type="submit" className="button button-dark">Review request</button>
                </div>
              </form>
            )}

            {["review", "success"].includes(bookingStage) && (
              <>
                <dl className="booking-confirm-details">
                  <div><dt>Name</dt><dd>{bookingForm.name}</dd></div>
                  <div><dt>Email</dt><dd>{bookingForm.email}</dd></div>
                  <div><dt>Phone</dt><dd>{bookingForm.phone}</dd></div>
                  <div><dt>Service</dt><dd>{bookingForm.service}</dd></div>
                  <div><dt>Date</dt><dd>{formatBookingDate(bookingForm.date)}</dd></div>
                  <div><dt>Start time</dt><dd>{formatTime(bookingForm.time)}</dd></div>
                  <div><dt>Session length</dt><dd>{bookingForm.durationMinutes} minutes</dd></div>
                  <div><dt>Mode</dt><dd>{bookingForm.mode}</dd></div>
                  <div><dt>Message</dt><dd>{bookingForm.message || "None"}</dd></div>
                  <div><dt>Contact consent</dt><dd>{bookingForm.consent ? "Given" : "Not given"}</dd></div>
                </dl>
                <div className="booking-modal-actions">
                  {bookingStage === "review" ? <>
                    <button type="button" className="button button-outline" disabled={bookingBusy} onClick={() => setBookingStage("details")}>Edit details</button>
                    <button type="button" className="button button-dark" disabled={bookingBusy} onClick={submitBooking}>{bookingBusy ? "Sending request…" : "Confirm & send request"}</button>
                  </> : <button type="button" className="button button-dark" onClick={closeBookingFlow}>Close</button>}
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
