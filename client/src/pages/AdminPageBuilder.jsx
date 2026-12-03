import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowLeft, ArrowUp, ImagePlus, Plus, Save, Trash2 } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import api from "../services/api";
import pageBuilderDefaults from "../data/pageBuilderDefaults";
import { copySections } from "../hooks/useBuilderSections";
import pageImageUrl from "../utils/pageImageUrl";
import AdminAboutEditor from "./AdminAboutEditor";

const fieldSets = {
  homeHero: [
    ["line1", "Headline line 1"], ["line2", "Headline line 2"], ["emphasis", "Highlighted headline"],
    ["eyebrow", "Eyebrow"], ["body", "Supporting text", true], ["primaryCta", "Primary button label"],
    ["secondaryCta", "About link label"], ["logoLink", "Logo story link label"], ["imageAlt", "Image description"],
    ["imageCaption", "Image caption", true], ["image", "Hero image", "image"],
  ],
  homeAffirmation: [
    ["eyebrow", "Eyebrow"], ["title", "Heading", true], ["accent", "Highlighted text", true],
  ],
  homeApproach: [
    ["eyebrow", "Eyebrow"], ["title", "Heading", true], ["body", "Description", true],
    ["onlineText", "Online sessions text", true], ["quote", "Quote", true], ["aboutLink", "About link label"],
    ["aboutHref", "About link destination"], ["logoLink", "Logo story link label"],
  ],
  homeServices: [["eyebrow", "Eyebrow"], ["title", "Heading"], ["viewAllLabel", "View all link label"]],
  homeLogo: [
    ["eyebrow", "Eyebrow"], ["title", "Heading"], ["body", "Introduction", true], ["subcopy", "Additional text", true],
    ["imageAlt", "Image description"], ["imageCaption", "Image caption"], ["image", "Section image (optional)", "image"],
  ],
  homeMission: [["eyebrow", "Eyebrow"], ["title", "Heading"]],
  homePromise: [
    ["eyebrow", "Eyebrow"], ["title", "Heading", true], ["body", "Supporting text", true],
    ["primaryCta", "Primary button label"], ["secondaryCta", "Secondary link label"],
  ],
  approachOverview: [["eyebrow", "Eyebrow"], ["title", "Heading"], ["body", "Introduction", true]],
  approachPromise: [
    ["eyebrow", "Eyebrow"], ["title", "Heading", true], ["body", "Supporting text", true],
    ["primaryCta", "Primary button label"], ["secondaryCta", "Secondary link label"],
  ],
  text: [["eyebrow", "Eyebrow"], ["title", "Heading"], ["body", "Text", true]],
  imageText: [
    ["eyebrow", "Eyebrow"], ["title", "Heading"], ["body", "Text", true],
    ["imageAlt", "Image description"], ["image", "Section image", "image"],
    ["primaryCta", "Button label"], ["primaryHref", "Button destination"],
  ],
  cards: [["eyebrow", "Eyebrow"], ["title", "Heading"]],
  quote: [["eyebrow", "Eyebrow"], ["body", "Quote", true], ["attribution", "Attribution"]],
  cta: [
    ["eyebrow", "Eyebrow"], ["title", "Heading"], ["body", "Supporting text", true],
    ["primaryCta", "Primary button label"], ["primaryHref", "Primary button destination"],
    ["secondaryCta", "Secondary link label"], ["secondaryHref", "Secondary link destination"],
  ],
};

const repeaters = {
  homeAffirmation: [{ key: "paragraphs", label: "Body paragraphs", scalar: true }],
  homeApproach: [{ key: "pillars", label: "Approach topics", scalar: true }],
  homeLogo: [{ key: "points", label: "Logo story points", fields: [["title", "Title"], ["body", "Description", true]] }],
  homeMission: [{
    key: "items",
    label: "Mission cards",
    fields: [["number", "Number"], ["label", "Label"], ["title", "Title"], ["body", "Description", true], ["imageAlt", "Image description"], ["image", "Card image", "image"]],
  }],
  approachOverview: [{
    key: "items",
    label: "Approach cards",
    fields: [["title", "Title"], ["body", "Description", true], ["imageAlt", "Image description"], ["image", "Card image", "image"]],
  }],
  cards: [{
    key: "items",
    label: "Cards",
    fields: [["title", "Title"], ["body", "Description", true], ["imageAlt", "Image description"], ["image", "Card image", "image"], ["linkLabel", "Link label"], ["href", "Link destination"]],
  }],
};

const sectionTypeLabels = {
  text: "Text section",
  imageText: "Image with text",
  cards: "Card grid",
  quote: "Quote",
  cta: "Call to action",
};

function createSection(type) {
  const id = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const common = { id, type, label: sectionTypeLabels[type] };
  if (type === "text") return { ...common, eyebrow: "", title: "New section", body: "" };
  if (type === "imageText") return { ...common, eyebrow: "", title: "New section", body: "", image: "", imageAlt: "", primaryCta: "", primaryHref: "" };
  if (type === "cards") return { ...common, eyebrow: "", title: "New cards section", items: [] };
  if (type === "quote") return { ...common, eyebrow: "", body: "Add a quote", attribution: "" };
  return { ...common, eyebrow: "", title: "Ready when you are", body: "", primaryCta: "Get in touch", primaryHref: "/contact", secondaryCta: "", secondaryHref: "" };
}

function readPath(source, path) {
  return path.split(".").reduce((value, key) => value?.[key], source);
}

function updatePath(source, path, value) {
  const [key, ...remaining] = path.split(".");
  if (Array.isArray(source)) {
    return source.map((item, index) => String(index) === key
      ? remaining.length ? updatePath(item, remaining.join("."), value) : value
      : item);
  }
  return {
    ...source,
    [key]: remaining.length ? updatePath(source?.[key], remaining.join("."), value) : value,
  };
}

function ImageControl({ image, label, onUpload, onClear, uploading }) {
  const imageUrl = pageImageUrl(image);
  return <div className="page-builder-image-control">
    {imageUrl && <img src={imageUrl} alt={label} loading="lazy" />}
    <div>
      <label className="page-builder-upload">
        <ImagePlus size={16} /> {uploading ? "Uploading..." : imageUrl ? "Replace image" : `Add ${label.toLowerCase()}`}
        <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading} onChange={(event) => {
          onUpload(event.target.files?.[0]);
          event.target.value = "";
        }} />
      </label>
      {imageUrl && <button type="button" className="page-builder-remove-image" onClick={onClear}>Remove image</button>}
      <small>JPG, PNG, WebP or AVIF · 5 MB maximum</small>
    </div>
  </div>;
}

function TextControl({ label, value, multiline, onChange }) {
  const Control = multiline ? "textarea" : "input";
  return <label className="page-builder-field">{label}
    <Control value={value ?? ""} rows={multiline ? 4 : undefined} onChange={(event) => onChange(event.target.value)} />
  </label>;
}

export default function AdminPageBuilder() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialPageKey = searchParams.get("page") === "about" ? "about" : "home";
  const [pageKey, setPageKey] = useState(initialPageKey);
  const [sections, setSections] = useState(() => copySections(pageBuilderDefaults[initialPageKey]));
  const [status, setStatus] = useState("Sign in to edit your pages.");
  const [accessGranted, setAccessGranted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState("");
  const pageRequestId = useRef(0);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const { data: account } = await api.get("/auth/me");
        if (account.role !== "admin") {
          setStatus("Page editing requires an admin account.");
          return;
        }
        const { data } = initialPageKey === "about"
          ? { data: null }
          : await api.get(`/pages/${initialPageKey}`);
        if (!active) return;
        if (initialPageKey !== "about") {
          setSections(Array.isArray(data?.sections) ? data.sections : copySections(pageBuilderDefaults[initialPageKey]));
        }
        setAccessGranted(true);
        setStatus("");
      } catch {
        if (active) setStatus("Could not load the page builder. Please sign in as an admin and try again.");
      }
    }
    load();
    return () => { active = false; };
  }, []);

  async function selectPage(key) {
    const requestId = ++pageRequestId.current;
    setPageKey(key);
    setSearchParams(key === "home" ? {} : { page: key });
    if (key === "about") {
      setStatus("");
      return;
    }
    setSections(copySections(pageBuilderDefaults[key]));
    setStatus("Loading page content...");
    try {
      const { data } = await api.get(`/pages/${key}`);
      if (requestId !== pageRequestId.current) return;
      setSections(Array.isArray(data?.sections) ? data.sections : copySections(pageBuilderDefaults[key]));
      setStatus("");
    } catch (error) {
      if (requestId !== pageRequestId.current) return;
      setStatus(error.response?.data?.message || "Could not load this page.");
    }
  }

  function changeSection(sectionId, path, value) {
    setSections((current) => current.map((section) => section.id === sectionId
      ? updatePath(section, path, value)
      : section));
  }

  async function uploadImage(sectionId, path, file) {
    if (!file) return;
    const uploadKey = `${sectionId}.${path}`;
    setUploading(uploadKey);
    setStatus("");
    try {
      const formData = new FormData();
      formData.append("image", file);
      const { data } = await api.post("/pages/image", formData);
      changeSection(sectionId, path, data.url);
      setStatus("Image added. Save and publish to show it on the page.");
    } catch (error) {
      setStatus(error.response?.data?.message || "Image upload failed. Try another image.");
    } finally {
      setUploading("");
    }
  }

  function renderField(section, field, prefix = "") {
    const [key, label, multiline] = field;
    const path = prefix ? `${prefix}.${key}` : key;
    if (multiline === "image") {
      const image = readPath(section, path) || "";
      return <ImageControl
        key={path}
        image={image}
        label={label}
        uploading={uploading === `${section.id}.${path}`}
        onUpload={(file) => uploadImage(section.id, path, file)}
        onClear={() => changeSection(section.id, path, "")}
      />;
    }
    return <TextControl
      key={path}
      label={label}
      value={readPath(section, path)}
      multiline={Boolean(multiline)}
      onChange={(value) => changeSection(section.id, path, value)}
    />;
  }

  function renderRepeater(section, repeater) {
    const items = section[repeater.key] || [];
    return <fieldset className="page-builder-repeater" key={repeater.key}>
      <legend>{repeater.label}</legend>
      {items.map((item, index) => <div className="page-builder-repeater-item" key={`${section.id}-${repeater.key}-${index}`}>
        <div className="page-builder-repeater-heading">
          <strong>{repeater.label} {index + 1}</strong>
          <button type="button" className="page-builder-icon-button" aria-label={`Remove ${repeater.label} ${index + 1}`} onClick={() => changeSection(section.id, repeater.key, items.filter((_, itemIndex) => itemIndex !== index))}><Trash2 size={15} /></button>
        </div>
        {repeater.scalar
          ? <TextControl label={`Text ${index + 1}`} value={item} multiline onChange={(value) => changeSection(section.id, repeater.key, items.map((current, itemIndex) => itemIndex === index ? value : current))} />
          : repeater.fields.map((field) => renderField(section, field, `${repeater.key}.${index}`))}
      </div>)}
      <button type="button" className="page-builder-add-item" onClick={() => {
        const next = repeater.scalar ? "" : Object.fromEntries(repeater.fields.map(([key]) => [key, ""]));
        changeSection(section.id, repeater.key, [...items, next]);
      }}><Plus size={15} /> Add item</button>
    </fieldset>;
  }

  function moveSection(index, direction) {
    setSections((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setStatus("");
    try {
      const { data } = await api.put(`/pages/${pageKey}`, { sections });
      setSections(data.sections);
      setStatus(`${pageKey === "home" ? "Home" : "My Approach"} page saved and published.`);
    } catch (error) {
      setStatus(error.response?.data?.message || "Could not save this page. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="admin-page section page-builder-admin">
    <div className="admin-top">
      <div>
        <span className="eyebrow">VARAM LIFE RESET</span>
        <h1>Page edits</h1>
        <p className="page-intro">Choose Home, About, or My Approach to edit its content and images.</p>
      </div>
      <Link to="/admin/dashboard" className="button button-outline"><ArrowLeft size={16} /> Dashboard</Link>
    </div>

    {status && <p className="page-builder-status" role="status">{status}</p>}
    {!accessGranted ? (
      <button type="button" className="button button-dark" onClick={() => navigate("/admin/login")}>Go to admin login</button>
    ) : <>
      <div className="page-builder-toolbar">
        <div className="page-builder-page-switch" role="group" aria-label="Select page">
          {[["home", "Home"], ["about", "About"], ["approach", "My Approach"]].map(([key, label]) => <button
            type="button"
            key={key}
            className={pageKey === key ? "is-active" : ""}
            aria-pressed={pageKey === key}
            onClick={() => selectPage(key)}
            disabled={busy || Boolean(uploading)}
          >{label}</button>)}
        </div>
        <Link className="button button-outline" to={pageKey === "home" ? "/" : pageKey === "about" ? "/about" : "/approach"} target="_blank" rel="noreferrer">Preview live page</Link>
      </div>

      {pageKey === "about" ? <AdminAboutEditor embedded /> : <form className="page-builder-form" onSubmit={save}>
        <div className="page-builder-sections">
          {sections.map((section, index) => {
            const fields = fieldSets[section.type] || [];
            const sectionRepeaters = repeaters[section.type] || [];
            return <details className="page-builder-section" key={section.id} open={index === 0}>
              <summary>
                <span className="page-builder-section-title">{String(index + 1).padStart(2, "0")} · {section.label || section.title || sectionTypeLabels[section.type] || "Section"}</span>
                <span className="page-builder-section-controls">
                  <button type="button" className="page-builder-icon-button" aria-label="Move section up" disabled={index === 0} onClick={(event) => { event.preventDefault(); event.stopPropagation(); moveSection(index, -1); }}><ArrowUp size={15} /></button>
                  <button type="button" className="page-builder-icon-button" aria-label="Move section down" disabled={index === sections.length - 1} onClick={(event) => { event.preventDefault(); event.stopPropagation(); moveSection(index, 1); }}><ArrowDown size={15} /></button>
                  <button type="button" className="page-builder-icon-button is-danger" aria-label="Remove section" disabled={sections.length <= 1} onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    if (window.confirm(`Remove "${section.label || section.title || "this section"}" from the page?`)) {
                      setSections((current) => current.filter((item) => item.id !== section.id));
                    }
                  }}><Trash2 size={15} /></button>
                </span>
              </summary>
              <div className="page-builder-section-fields">
                <TextControl label="Section name (admin only)" value={section.label || ""} onChange={(value) => changeSection(section.id, "label", value)} />
                {fields.map((field) => renderField(section, field))}
                {sectionRepeaters.map((repeater) => renderRepeater(section, repeater))}
              </div>
            </details>;
          })}
        </div>

        <div className="page-builder-add-section">
          <label htmlFor="page-builder-section-type">Add a section</label>
          <select id="page-builder-section-type" defaultValue="" onChange={(event) => {
            const type = event.target.value;
            if (type) setSections((current) => [...current, createSection(type)]);
            event.target.value = "";
          }}>
            <option value="" disabled>Choose a section type...</option>
            {Object.entries(sectionTypeLabels).map(([type, label]) => <option value={type} key={type}>{label}</option>)}
          </select>
        </div>
        <div className="page-builder-save-row">
          <button type="submit" className="button button-dark" disabled={busy || Boolean(uploading)}><Save size={16} /> {busy ? "Publishing..." : "Save and publish"}</button>
        </div>
      </form>}
    </>}
  </main>;
}
