import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  CalendarDays,
  Check,
  Clock,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Inbox,
  ImagePlus,
  Layers,
  LogOut,
  Mail,
  PanelsTopLeft,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import api from "../services/api";

function serviceFormData(service) {
  const formData = new FormData();
  formData.append("title", service.title);
  formData.append("description", service.description);
  formData.append("details", service.details || "");
  formData.append("order", String(Number(service.order) || 0));
  formData.append("published", String(service.published));
  formData.append("image", service.image || "");
  if (service.imageFile) formData.append("image", service.imageFile);
  return formData;
}

function ServiceImagePicker({ image, file, onImageChange, onFileChange }) {
  const [filePreview, setFilePreview] = useState("");

  useEffect(() => {
    if (!file) {
      setFilePreview("");
      return undefined;
    }
    const previewUrl = URL.createObjectURL(file);
    setFilePreview(previewUrl);
    return () => URL.revokeObjectURL(previewUrl);
  }, [file]);

  const savedImageUrl = image
    ? new URL(image, api.defaults.baseURL || window.location.origin).href
    : "";
  const previewUrl = filePreview || savedImageUrl;

  return (
    <div className="admin-service-image-field">
      {previewUrl && (
        <img className="admin-service-image-preview" src={previewUrl} alt="Service preview" />
      )}
      <label className="admin-field">
        <span>Service image (optional, JPG/PNG/WebP/AVIF, up to 5 MB)</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif"
          onChange={(event) => {
            onFileChange(event.target.files?.[0] || null);
            event.target.value = "";
          }}
        />
      </label>
      {(file || image) && (
        <button
          type="button"
          className="admin-mini-btn"
          onClick={() => {
            onFileChange(null);
            onImageChange("");
          }}
        >
          <X size={13} /> Remove image
        </button>
      )}
      {!previewUrl && <span className="admin-image-placeholder"><ImagePlus size={20} /> No image selected</span>}
    </div>
  );
}

const SAMPLE_SERVICES = [
  {
    _id: "demo-1",
    title: "Addiction Counselling",
    description:
      "A supportive space to explore patterns, understand your experiences and consider meaningful next steps.",
    details: "",
    image: "",
    published: true,
    order: 1,
  },
  {
    _id: "demo-2",
    title: "Identity Work",
    description:
      "Space to explore identity, relationships, personal values and a deeper understanding of yourself.",
    details: "",
    image: "",
    published: true,
    order: 2,
  },
];

const SAMPLE_ENQUIRIES = [
  {
    _id: "enq-1",
    name: "Meera Nair",
    email: "meera@example.com",
    phone: "+91 98765 43210",
    subject: "Addiction Counselling (Preferred: Email)",
    message: "I would like to know more about online weekly sessions.",
    status: "New",
    createdAt: new Date().toISOString(),
  },
];

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [account, setAccount] = useState({ email: "", role: "admin" });
  const [readOnly, setReadOnly] = useState(null);
  const [activeTab, setActiveTab] = useState("services"); // services | enquiries | schedule
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  // Data
  const [services, setServices] = useState([]);
  const [enquiries, setEnquiries] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [apptSummary, setApptSummary] = useState({
    pending: 0,
    confirmed: 0,
    todayCount: 0,
    availableSlots: 0,
  });

  // Create Service Form
  const [newService, setNewService] = useState({
    title: "",
    description: "",
    details: "",
    image: "",
    imageFile: null,
    order: 0,
    published: true,
  });

  // Inline Edit Service
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({
    title: "",
    description: "",
    details: "",
    image: "",
    imageFile: null,
    order: 0,
    published: true,
  });

  // Enquiry Filters
  const [enquiryStatusFilter, setEnquiryStatusFilter] = useState("All");
  const [enquirySearch, setEnquirySearch] = useState("");

  async function loadDashboard() {
    if (localStorage.getItem("varam_admin_guest_preview") === "true") {
      setReadOnly(true);
      setAccount({ email: "guest-preview@varamlifereset.com", role: "guest" });
      setServices(SAMPLE_SERVICES);
      setEnquiries(SAMPLE_ENQUIRIES);
      setMessage("Guest preview: sample data shown. Editing is disabled.");
      return;
    }

    try {
      const { data: me } = await api.get("/auth/me");
      setAccount(me);
      setReadOnly(me.role === "guest");

      const [svcRes, enqRes, apptRes] = await Promise.all([
        api.get("/services?all=true"),
        api.get("/enquiries").catch(() => ({ data: [] })),
        api.get("/appointments").catch(() => ({ data: { appointments: [], summary: {} } })),
      ]);

      setServices(svcRes.data || []);
      setEnquiries(enqRes.data || []);
      setAppointments(apptRes.data?.appointments || []);
      if (apptRes.data?.summary) setApptSummary(apptRes.data.summary);
    } catch {
      localStorage.removeItem("varam_admin_token");
      navigate("/admin/login");
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  async function handleCreateService(e) {
    e.preventDefault();
    if (readOnly) return;
    setBusy(true);
    setMessage("");
    try {
      await api.post("/services", serviceFormData(newService));
      setNewService({
        title: "",
        description: "",
        details: "",
        image: "",
        imageFile: null,
        order: 0,
        published: true,
      });
      setMessage("Service created and synced to your website.");
      await loadDashboard();
    } catch (err) {
      setMessage(err.response?.data?.message || "Could not create service.");
    } finally {
      setBusy(false);
    }
  }

  function startEditService(svc) {
    setEditingId(svc._id);
    setEditDraft({
      title: svc.title,
      description: svc.description,
      details: svc.details || "",
      image: svc.image || "",
      imageFile: null,
      order: svc.order ?? 0,
      published: svc.published !== false,
    });
  }

  async function saveEditService(id) {
    if (readOnly) return;
    setBusy(true);
    setMessage("");
    try {
      await api.put(`/services/${id}`, serviceFormData(editDraft));
      setEditingId(null);
      setMessage("Service updated.");
      await loadDashboard();
    } catch (err) {
      setMessage(err.response?.data?.message || "Could not update service.");
    } finally {
      setBusy(false);
    }
  }

  async function togglePublishService(svc) {
    if (readOnly) return;
    setBusy(true);
    setMessage("");
    try {
      await api.put(`/services/${svc._id}`, { published: !svc.published });
      setMessage(
        svc.published
          ? `"${svc.title}" hidden from public pages.`
          : `"${svc.title}" published to public pages.`
      );
      await loadDashboard();
    } catch {
      setMessage("Could not update service visibility.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteService(id) {
    if (readOnly) return;
    if (!window.confirm("Delete this service permanently?")) return;
    setBusy(true);
    setMessage("");
    try {
      await api.delete(`/services/${id}`);
      setMessage("Service deleted.");
      await loadDashboard();
    } catch {
      setMessage("Could not delete service.");
    } finally {
      setBusy(false);
    }
  }

  async function updateEnquiryStatus(id, status) {
    if (readOnly) return;
    setBusy(true);
    setMessage("");
    try {
      await api.patch(`/enquiries/${id}`, { status });
      setMessage(`Enquiry marked as ${status}.`);
      await loadDashboard();
    } catch {
      setMessage("Could not update enquiry status.");
    } finally {
      setBusy(false);
    }
  }

  async function deleteEnquiry(id) {
    if (readOnly) return;
    if (!window.confirm("Delete this enquiry?")) return;
    setBusy(true);
    setMessage("");
    try {
      await api.delete(`/enquiries/${id}`);
      setMessage("Enquiry deleted.");
      await loadDashboard();
    } catch {
      setMessage("Could not delete enquiry.");
    } finally {
      setBusy(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem("varam_admin_token");
    localStorage.removeItem("varam_admin_guest_preview");
    navigate("/admin/login");
  }

  const publishedCount = useMemo(
    () => services.filter((s) => s.published !== false).length,
    [services]
  );

  const newEnquiriesCount = useMemo(
    () => enquiries.filter((e) => e.status === "New").length,
    [enquiries]
  );

  const filteredEnquiries = useMemo(() => {
    const q = enquirySearch.trim().toLowerCase();
    return enquiries.filter((e) => {
      if (enquiryStatusFilter !== "All" && e.status !== enquiryStatusFilter) {
        return false;
      }
      if (q) {
        const hay = `${e.name} ${e.email} ${e.subject || ""} ${e.message}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enquiries, enquiryStatusFilter, enquirySearch]);

  const upcomingAppointments = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return appointments
      .filter((a) => a.date >= today && ["Pending", "Confirmed", "Rescheduled"].includes(a.status))
      .slice(0, 6);
  }, [appointments]);

  return (
    <main className="admin-page section admin-dash-page">
      {/* Top Workspace Header */}
      <div className="admin-dash-header">
        <div>
          <span className="eyebrow">
            VARAM LIFE RESET · {readOnly ? "GUEST PREVIEW" : "ADMINISTRATOR"}
          </span>
          <h1>Practice Dashboard</h1>
          <p className="admin-dash-sub">
            Signed in as <strong>{account.email || "Admin"}</strong>
          </p>
        </div>

        <div className="admin-dash-nav">
          <Link className="button button-dark" to="/admin/appointments">
            <CalendarDays size={16} /> Appointments &amp; Slots
          </Link>
          {readOnly === false && (
            <>
              <Link className="button button-outline" to="/admin/availability">
                <Clock size={16} /> Booking Availability
              </Link>
              <Link className="button button-outline" to="/admin/contact">
                <Mail size={16} /> Contact Form
              </Link>
              <Link className="button button-outline" to="/admin/pages">
                <PanelsTopLeft size={16} /> Page Edits
              </Link>
              <Link className="button button-outline" to="/admin/branding">
                <PanelsTopLeft size={16} /> Logo &amp; Navbar
              </Link>
            </>
          )}
          <Link className="button button-outline" to="/">
            <ExternalLink size={15} /> Live Site
          </Link>
          <button type="button" className="button button-outline" onClick={handleLogout}>
            <LogOut size={16} /> Log out
          </button>
        </div>
      </div>

      {/* Live Metrics Strip */}
      <section className="admin-metrics-grid" aria-label="Dashboard summary">
        <div className="admin-metric-card">
          <span className="admin-metric-label">PUBLISHED SERVICES</span>
          <strong>{publishedCount}</strong>
          <small>{services.length} total configured</small>
        </div>
        <div className="admin-metric-card">
          <span className="admin-metric-label">NEW ENQUIRIES</span>
          <strong>{newEnquiriesCount}</strong>
          <small>{enquiries.length} total messages</small>
        </div>
        <div className="admin-metric-card">
          <span className="admin-metric-label">PENDING APPOINTMENTS</span>
          <strong>{apptSummary.pending || 0}</strong>
          <small>{apptSummary.confirmed || 0} confirmed upcoming</small>
        </div>
        <div className="admin-metric-card">
          <span className="admin-metric-label">OPEN TIME SLOTS</span>
          <strong>{apptSummary.availableSlots || 0}</strong>
          <small>{apptSummary.todayCount || 0} sessions today</small>
        </div>
      </section>

      {message && (
        <div className="notice admin-dash-notice" role="status">
          {message}
        </div>
      )}

      {/* Workspace Tabs */}
      <div className="admin-dash-tabs" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "services"}
          className={`admin-dash-tab ${activeTab === "services" ? "is-active" : ""}`}
          onClick={() => setActiveTab("services")}
        >
          <Layers size={15} /> Services ({services.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "enquiries"}
          className={`admin-dash-tab ${activeTab === "enquiries" ? "is-active" : ""}`}
          onClick={() => setActiveTab("enquiries")}
        >
          <Inbox size={15} /> Client Enquiries ({enquiries.length})
          {newEnquiriesCount > 0 && (
            <span className="admin-tab-badge">{newEnquiriesCount}</span>
          )}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "schedule"}
          className={`admin-dash-tab ${activeTab === "schedule" ? "is-active" : ""}`}
          onClick={() => setActiveTab("schedule")}
        >
          <CalendarDays size={15} /> Upcoming Schedule ({upcomingAppointments.length})
        </button>
      </div>

      {/* Tab 1: Services Management */}
      {activeTab === "services" && (
        <div className="admin-services-layout">
          {readOnly === false && (
            <section className="admin-panel admin-create-card">
              <h2>Create New Service</h2>
              <p className="admin-panel-desc">
                Published services immediately appear on the Home page and
                Services page.
              </p>
              <form className="admin-create-form" onSubmit={handleCreateService}>
                <label className="admin-field">
                  <span>Service title *</span>
                  <input
                    required
                    maxLength={120}
                    placeholder="e.g. Trauma-Informed Psychotherapy"
                    value={newService.title}
                    onChange={(e) =>
                      setNewService({ ...newService, title: e.target.value })
                    }
                  />
                </label>

                <label className="admin-field">
                  <span>Short description *</span>
                  <textarea
                    required
                    rows={3}
                    maxLength={1000}
                    placeholder="Describe who this service supports and how sessions work..."
                    value={newService.description}
                    onChange={(e) =>
                      setNewService({
                        ...newService,
                        description: e.target.value,
                      })
                    }
                  />
                </label>

                <label className="admin-field">
                  <span>Detailed service information</span>
                  <textarea
                    rows={6}
                    maxLength={10000}
                    placeholder="Add what clients can expect, who the service is for, and any other details..."
                    value={newService.details}
                    onChange={(e) =>
                      setNewService({ ...newService, details: e.target.value })
                    }
                  />
                </label>

                <ServiceImagePicker
                  image={newService.image}
                  file={newService.imageFile}
                  onImageChange={(image) =>
                    setNewService((current) => ({ ...current, image }))
                  }
                  onFileChange={(imageFile) =>
                    setNewService((current) => ({ ...current, imageFile }))
                  }
                />

                <div className="admin-create-row">
                  <label className="admin-field">
                    <span>Display order</span>
                    <input
                      type="number"
                      min={0}
                      value={newService.order}
                      onChange={(e) =>
                        setNewService({ ...newService, order: e.target.value })
                      }
                    />
                  </label>

                  <label className="admin-checkbox-label">
                    <input
                      type="checkbox"
                      checked={newService.published}
                      onChange={(e) =>
                        setNewService({
                          ...newService,
                          published: e.target.checked,
                        })
                      }
                    />
                    <span>Publish immediately</span>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="button button-dark admin-create-btn"
                >
                  <Plus size={16} /> {busy ? "Creating..." : "Create Service"}
                </button>
              </form>
            </section>
          )}

          <section className="admin-panel admin-services-list-panel">
            <div className="admin-panel-head">
              <h2>Existing Services</h2>
              <Link to="/services" className="text-link">
                Preview public page <ArrowUpRight size={15} />
              </Link>
            </div>

            {services.length === 0 ? (
              <p className="admin-empty-text">
                No services in the database yet. Create your first service on
                the left to feature it on the website.
              </p>
            ) : (
              <div className="admin-service-cards">
                {services.map((svc, idx) => {
                  const isEditing = editingId === svc._id;
                  return (
                    <article className="admin-service-item" key={svc._id}>
                      {isEditing ? (
                        <div className="admin-service-edit">
                          <label className="admin-field">
                            <span>Title</span>
                            <input
                              maxLength={120}
                              value={editDraft.title}
                              onChange={(e) =>
                                setEditDraft({ ...editDraft, title: e.target.value })
                              }
                            />
                          </label>
                          <label className="admin-field">
                            <span>Description</span>
                            <textarea
                              rows={3}
                              maxLength={1000}
                              value={editDraft.description}
                              onChange={(e) =>
                                setEditDraft({
                                  ...editDraft,
                                  description: e.target.value,
                                })
                              }
                            />
                          </label>
                          <label className="admin-field">
                            <span>Detailed service information</span>
                            <textarea
                              rows={6}
                              maxLength={10000}
                              value={editDraft.details}
                              onChange={(e) =>
                                setEditDraft({
                                  ...editDraft,
                                  details: e.target.value,
                                })
                              }
                            />
                          </label>
                          <ServiceImagePicker
                            image={editDraft.image}
                            file={editDraft.imageFile}
                            onImageChange={(image) =>
                              setEditDraft((current) => ({ ...current, image }))
                            }
                            onFileChange={(imageFile) =>
                              setEditDraft((current) => ({ ...current, imageFile }))
                            }
                          />
                          <div className="admin-create-row">
                            <label className="admin-field">
                              <span>Order</span>
                              <input
                                type="number"
                                value={editDraft.order}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    order: e.target.value,
                                  })
                                }
                              />
                            </label>
                            <label className="admin-checkbox-label">
                              <input
                                type="checkbox"
                                checked={editDraft.published}
                                onChange={(e) =>
                                  setEditDraft({
                                    ...editDraft,
                                    published: e.target.checked,
                                  })
                                }
                              />
                              <span>Published</span>
                            </label>
                          </div>
                          <div className="admin-service-edit-actions">
                            <button
                              type="button"
                              disabled={busy}
                              className="button button-dark"
                              onClick={() => saveEditService(svc._id)}
                            >
                              <Check size={14} /> Save
                            </button>
                            <button
                              type="button"
                              className="button button-outline"
                              onClick={() => setEditingId(null)}
                            >
                              <X size={14} /> Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="admin-service-top">
                            <div>
                              <span className="admin-service-idx">
                                0{idx + 1} · Order {svc.order ?? 0}
                              </span>
                              <h3>{svc.title}</h3>
                            </div>
                            <span
                              className={`admin-status-pill ${
                                svc.published === false ? "is-hidden" : "is-live"
                              }`}
                            >
                              {svc.published === false ? "Hidden" : "Published"}
                            </span>
                          </div>
                          <p>{svc.description}</p>
                          {svc.details && <p className="admin-service-details">{svc.details}</p>}
                          {svc.image && (
                            <img
                              className="admin-service-card-image"
                              src={new URL(svc.image, api.defaults.baseURL || window.location.origin).href}
                              alt={`${svc.title} service`}
                            />
                          )}
                          {readOnly === false && (
                            <div className="admin-service-actions">
                              <button
                                type="button"
                                className="admin-mini-btn"
                                onClick={() => startEditService(svc)}
                              >
                                <Edit3 size={13} /> Edit
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                className="admin-mini-btn"
                                onClick={() => togglePublishService(svc)}
                              >
                                {svc.published === false ? (
                                  <>
                                    <Eye size={13} /> Publish
                                  </>
                                ) : (
                                  <>
                                    <EyeOff size={13} /> Hide
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                disabled={busy}
                                className="delete-button"
                                onClick={() => deleteService(svc._id)}
                              >
                                <Trash2 size={14} /> Delete
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Tab 2: Client Enquiries */}
      {activeTab === "enquiries" && (
        <section className="admin-panel admin-enquiries-panel">
          <div className="admin-enquiries-toolbar">
            <div className="appt-search-box">
              <Search size={15} />
              <input
                type="search"
                placeholder="Search enquiries by name, email, subject, or message..."
                value={enquirySearch}
                onChange={(e) => setEnquirySearch(e.target.value)}
              />
            </div>

            <div className="appt-status-pills">
              {["All", "New", "In Progress", "Closed"].map((st) => (
                <button
                  key={st}
                  type="button"
                  className={`appt-filter-pill ${
                    enquiryStatusFilter === st ? "is-active" : ""
                  }`}
                  onClick={() => setEnquiryStatusFilter(st)}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {filteredEnquiries.length === 0 ? (
            <p className="admin-empty-text">
              No client enquiries match your filter.
            </p>
          ) : (
            <div className="admin-enquiry-list">
              {filteredEnquiries.map((enq) => (
                <article className="admin-enquiry-card" key={enq._id}>
                  <div className="admin-enquiry-head">
                    <div>
                      <h3>{enq.name}</h3>
                      <div className="admin-enquiry-meta">
                        <a href={`mailto:${enq.email}`}>
                          <Mail size={13} /> {enq.email}
                        </a>
                        {enq.phone && <span>· {enq.phone}</span>}
                        <span>
                          ·{" "}
                          {new Date(enq.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                    </div>

                    <div className="admin-enquiry-controls">
                      <select
                        disabled={readOnly || busy}
                        value={enq.status}
                        onChange={(e) =>
                          updateEnquiryStatus(enq._id, e.target.value)
                        }
                      >
                        <option>New</option>
                        <option>In Progress</option>
                        <option>Closed</option>
                      </select>
                      {readOnly === false && (
                        <button
                          type="button"
                          disabled={busy}
                          className="delete-button"
                          onClick={() => deleteEnquiry(enq._id)}
                          aria-label="Delete enquiry"
                        >
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </div>

                  {enq.subject && (
                    <div className="admin-enquiry-subject">{enq.subject}</div>
                  )}
                  <p className="admin-enquiry-body">{enq.message}</p>
                  {enq.formData && Object.entries(enq.formData)
                    .filter(([key, value]) => !["name", "email", "phone", "subject", "message", "consent"].includes(key) && value !== "" && value !== false)
                    .map(([key, value]) => <p className="admin-enquiry-body" key={key}><strong>{enq.formFieldLabels?.[key] || key}:</strong> {String(value)}</p>)}
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Tab 3: Schedule Snapshot */}
      {activeTab === "schedule" && (
        <section className="admin-panel admin-schedule-panel">
          <div className="admin-panel-head">
            <div>
              <h2>Upcoming Appointments</h2>
              <p className="admin-panel-desc">
                Quick view of pending and confirmed sessions. Open the full
                Appointments &amp; Slots workspace to assign time slots or
                update notes.
              </p>
            </div>
            <Link className="button button-dark" to="/admin/appointments">
              <CalendarDays size={16} /> Open Full Calendar
            </Link>
          </div>

          {upcomingAppointments.length === 0 ? (
            <p className="admin-empty-text">
              No upcoming appointments scheduled yet.
            </p>
          ) : (
            <div className="admin-schedule-list">
              {upcomingAppointments.map((a) => (
                <div className="admin-schedule-row" key={a._id}>
                  <div>
                    <strong>{a.name}</strong>
                    <p>
                      {a.service} · {a.date} at {a.time} ({a.mode})
                    </p>
                  </div>
                  <span className={`appt-badge status-${a.status.toLowerCase()}`}>
                    {a.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </main>
  );
}
