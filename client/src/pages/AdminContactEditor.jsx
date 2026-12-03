import { useEffect, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, Plus, Save, Trash2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import contactFormDefaults from "../data/contactFormDefaults";

const COPY_FIELDS = [
  ["eyebrow", "Top eyebrow"],
  ["heading", "Page heading"],
  ["intro", "Introductory text"],
  ["topicsLabel", "Topic prompt"],
  ["emailLabel", "Email detail label"],
  ["emailAddress", "Contact email"],
  ["responseLabel", "Response-time label"],
  ["responseText", "Response-time text"],
  ["privacyLabel", "Privacy label"],
  ["privacyText", "Privacy text"],
  ["approachText", "Approach prompt"],
  ["approachLinkLabel", "Approach link label"],
  ["formBrand", "Form heading"],
  ["successTitle", "Success heading"],
  ["successMessage", "Success message"],
  ["submitLabel", "Submit button"],
  ["submitHint", "Submit hint"],
  ["consentText", "Consent wording"],
  ["replyPreferenceLabel", "Reply preference prompt"],
  ["sendAnotherLabel", "Send another button"],
  ["servicesLinkLabel", "Services link"],
];

const FIXED_FIELDS = new Set(["name", "email", "message", "consent"]);

export default function AdminContactEditor() {
  const [draft, setDraft] = useState(contactFormDefaults);
  const [status, setStatus] = useState("Checking admin access…");
  const [accessGranted, setAccessGranted] = useState(false);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const { data: account } = await api.get("/auth/me");
        if (account.role !== "admin") {
          setStatus("Editing the contact form requires an admin account.");
          return;
        }
        const { data } = await api.get("/site-settings");
        if (active) {
          setDraft({ ...contactFormDefaults, ...data.contactForm });
          setAccessGranted(true);
          setStatus("");
        }
      } catch {
        if (active) {
          setStatus("Please sign in as an admin to edit the contact form.");
          localStorage.removeItem("varam_admin_token");
        }
      }
    }
    load();
    return () => { active = false; };
  }, []);

  function updateCopy(key, value) {
    setDraft(current => ({ ...current, [key]: value }));
  }

  function updateReplyOption(index, value) {
    updateCopy("replyOptions", draft.replyOptions.map((option, optionIndex) =>
      optionIndex === index ? value : option));
  }

  function updateField(index, key, value) {
    setDraft(current => ({
      ...current,
      fields: current.fields.map((field, fieldIndex) =>
        fieldIndex === index ? { ...field, [key]: value } : field),
    }));
  }

  function moveField(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= draft.fields.length) return;
    const fields = [...draft.fields];
    [fields[index], fields[target]] = [fields[target], fields[index]];
    setDraft(current => ({ ...current, fields }));
  }

  function addField() {
    const key = `custom_${Date.now().toString(36)}`;
    setDraft(current => ({
      ...current,
      fields: [...current.fields, {
        key,
        label: "New question",
        type: "text",
        placeholder: "",
        required: false,
        enabled: true,
        options: [],
      }],
    }));
  }

  function removeField(index) {
    setDraft(current => ({
      ...current,
      fields: current.fields.filter((_, fieldIndex) => fieldIndex !== index),
    }));
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setStatus("");
    try {
      const { data } = await api.put("/site-settings/contact-form", draft);
      setDraft(data);
      setStatus("Contact page and form saved and published.");
    } catch (error) {
      setStatus(error.response?.data?.message || "Could not save contact form settings.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="admin-page section">
    <div className="admin-top">
      <div><span className="eyebrow">VARAM LIFE RESET</span><h1>Contact page &amp; form editor</h1><p className="page-intro">Edit the page copy, form fields, choices, and confirmation text.</p></div>
      <Link to="/admin/dashboard" className="button button-outline"><ArrowLeft size={16} /> Dashboard</Link>
    </div>
    {status && <p className="about-editor-status" role="status">{status}</p>}
    {!accessGranted
      ? (status.includes("requires an admin") || status.includes("sign in as an admin")
        ? <button className="button button-dark" onClick={() => navigate("/admin/login")}>Go to admin login</button>
        : null)
      : <form className="about-editor-form contact-admin-form" onSubmit={save}>
          <section className="about-editor-section">
            <h2>Page copy</h2>
            <div className="contact-admin-copy-grid">
              {COPY_FIELDS.map(([key, label]) => <label className="about-editor-field" key={key}>{label}
                {["intro", "responseText", "privacyText", "successMessage", "consentText"].includes(key)
                  ? <textarea maxLength={1000} required value={draft[key]} onChange={event => updateCopy(key, event.target.value)} />
                  : <input maxLength={1000} required value={draft[key]} onChange={event => updateCopy(key, event.target.value)} />}
              </label>)}
            </div>
          </section>

          <section className="about-editor-section">
            <h2>Reply options</h2>
            <div className="contact-admin-copy-grid">
              {draft.replyOptions.map((option, index) => <label className="about-editor-field" key={`reply-${index}`}>Option {index + 1}
                <input maxLength={40} required value={option} onChange={event => updateReplyOption(index, event.target.value)} />
              </label>)}
            </div>
          </section>

          <section className="about-editor-section">
            <h2>Topic choices</h2>
            <p className="branding-help">These choices appear on the public contact page and prefill the subject.</p>
            {draft.topics.map((topic, index) => <div className="contact-admin-topic-row" key={`topic-${index}`}>
              <label className="about-editor-field">Topic {index + 1}
                <input maxLength={80} required value={topic} onChange={event => updateCopy("topics", draft.topics.map((item, topicIndex) => topicIndex === index ? event.target.value : item))} />
              </label>
              <button className="delete-button" type="button" disabled={draft.topics.length <= 1} aria-label={`Remove topic ${topic}`} onClick={() => updateCopy("topics", draft.topics.filter((_, topicIndex) => topicIndex !== index))}><Trash2 size={17} /> Remove</button>
            </div>)}
            <button className="button button-outline" type="button" disabled={draft.topics.length >= 12} onClick={() => updateCopy("topics", [...draft.topics, "New topic"])}><Plus size={16} /> Add topic</button>
          </section>

          <section className="about-editor-section">
            <div className="contact-admin-fields-heading">
              <div><h2>Form builder</h2><p className="branding-help">Add custom questions, change wording, reorder fields, and choose which ones are optional. Name, email, message, and consent stay required.</p></div>
              <button className="button button-outline" type="button" onClick={addField}><Plus size={16} /> Add field</button>
            </div>
            <div className="contact-admin-fields">
              {draft.fields.map((field, index) => <article className="contact-admin-field-card" key={field.key}>
                <div className="contact-admin-field-top">
                  <strong>{field.label || field.key}</strong>
                  <div className="contact-admin-reorder">
                    <button className="button button-outline" type="button" aria-label={`Move ${field.label} up`} disabled={index === 0} onClick={() => moveField(index, -1)}><ArrowUp size={15} /></button>
                    <button className="button button-outline" type="button" aria-label={`Move ${field.label} down`} disabled={index === draft.fields.length - 1} onClick={() => moveField(index, 1)}><ArrowDown size={15} /></button>
                    {!FIXED_FIELDS.has(field.key) && <button className="delete-button" type="button" aria-label={`Remove ${field.label}`} onClick={() => removeField(index)}><Trash2 size={16} /> Remove</button>}
                  </div>
                </div>
                <div className="contact-admin-field-controls">
                  <label className="about-editor-field">Label
                    <input maxLength={80} required value={field.label} onChange={event => updateField(index, "label", event.target.value)} />
                  </label>
                  <label className="about-editor-field">Field type
                    <select value={field.type} disabled={FIXED_FIELDS.has(field.key)} onChange={event => updateField(index, "type", event.target.value)}>
                      <option value="text">Short text</option><option value="email">Email</option><option value="tel">Phone</option><option value="textarea">Long text</option><option value="select">Dropdown</option><option value="checkbox">Checkbox</option>
                    </select>
                  </label>
                  {field.type !== "checkbox" && <label className="about-editor-field">Placeholder
                    <input maxLength={200} value={field.placeholder} onChange={event => updateField(index, "placeholder", event.target.value)} />
                  </label>}
                  {field.type === "select" && <label className="about-editor-field">Choices (one per line)
                    <textarea required value={(field.options || []).join("\n")} onChange={event => updateField(index, "options", event.target.value.split("\n").map(option => option.trim()).filter(Boolean))} />
                  </label>}
                  <label className="contact-admin-toggle"><input type="checkbox" checked={field.enabled} disabled={FIXED_FIELDS.has(field.key)} onChange={event => updateField(index, "enabled", event.target.checked)} /> Show this field</label>
                  <label className="contact-admin-toggle"><input type="checkbox" checked={field.required} disabled={FIXED_FIELDS.has(field.key)} onChange={event => updateField(index, "required", event.target.checked)} /> Required</label>
                </div>
              </article>)}
            </div>
          </section>

          <div className="about-editor-actions"><button className="button button-dark" disabled={busy}><Save size={16} />{busy ? "Saving…" : "Save and publish"}</button></div>
        </form>}
  </main>;
}
