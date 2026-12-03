import { useEffect, useState } from "react";
import { ArrowLeft, ImagePlus, Plus, Save, Trash2 } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import siteSettingsDefaults from "../data/siteSettingsDefaults";
import { useSiteSettings } from "../context/SiteSettingsContext";
import BrandLogo from "../components/BrandLogo";

const routeOptions = [
  ["/", "Home"],
  ["/about", "About"],
  ["/services", "Services"],
  ["/approach", "My Approach"],
  ["/contact", "Contact"],
  ["/book", "Book a session"],
];

export default function AdminBrandingEditor() {
  const { settings, setSettings } = useSiteSettings();
  const [draft, setDraft] = useState(settings);
  const [status, setStatus] = useState("Checking admin access…");
  const [accessGranted, setAccessGranted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const { data: account } = await api.get("/auth/me");
        if (account.role !== "admin") {
          setStatus("Editing site branding requires an admin account.");
          return;
        }
        const { data } = await api.get("/site-settings");
        if (active) {
          setDraft(data);
          setSettings(data);
          setAccessGranted(true);
          setStatus("");
        }
      } catch {
        if (active) {
          setStatus("Please sign in as an admin to edit site branding.");
          localStorage.removeItem("varam_admin_token");
        }
      }
    }
    load();
    return () => { active = false; };
  }, [setSettings]);

  function updateBrand(field, value) {
    setDraft(current => ({ ...current, brand: { ...current.brand, [field]: value } }));
  }

  function updateNavigation(field, value) {
    setDraft(current => ({ ...current, navigation: { ...current.navigation, [field]: value } }));
  }

  function updateLink(index, field, value) {
    setDraft(current => ({
      ...current,
      navigation: {
        ...current.navigation,
        links: current.navigation.links.map((link, linkIndex) =>
          linkIndex === index ? { ...link, [field]: value } : link),
      },
    }));
  }

  async function uploadLogo(file) {
    if (!file) return;
    setUploading(true);
    setStatus("");
    try {
      const form = new FormData();
      form.append("image", file);
      const { data } = await api.post("/site-settings/logo", form);
      updateBrand("logoImage", data.url);
      setStatus("Logo uploaded. Save and publish to update the website.");
    } catch (error) {
      setStatus(error.response?.data?.message || "Logo upload failed. Please choose another image.");
    } finally {
      setUploading(false);
    }
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setStatus("");
    try {
      const { data } = await api.put("/site-settings", draft);
      setDraft(data);
      setSettings(data);
      setStatus("Logo and navigation saved and published.");
    } catch (error) {
      setStatus(error.response?.data?.message || "Could not save branding settings.");
    } finally {
      setBusy(false);
    }
  }

  function removeLink(index) {
    updateNavigation("links", draft.navigation.links.filter((_, linkIndex) => linkIndex !== index));
  }

  const logoImageUrl = draft.brand.logoImage
    ? new URL(draft.brand.logoImage, api.defaults.baseURL).href
    : "";

  return <main className="admin-page section">
    <div className="admin-top">
      <div><span className="eyebrow">VARAM LIFE RESET</span><h1>Logo &amp; navbar editor</h1><p className="page-intro">Edit your logo, brand name, tagline and website navigation.</p></div>
      <Link to="/admin/dashboard" className="button button-outline"><ArrowLeft size={16} /> Dashboard</Link>
    </div>
    {status && <p className="about-editor-status" role="status">{status}</p>}
    {!accessGranted
      ? (status.includes("requires an admin") || status.includes("sign in as an admin")
        ? <button className="button button-dark" onClick={() => navigate("/admin/login")}>Go to admin login</button>
        : null)
      : <form className="about-editor-form" onSubmit={save}>
          <section className="about-editor-section branding-editor-section">
            <h2>Logo and brand</h2>
            <label className="about-editor-field">Brand name
              <input maxLength={60} required value={draft.brand.name} onChange={event => updateBrand("name", event.target.value)} />
            </label>
            <label className="about-editor-field">Tagline
              <input maxLength={80} value={draft.brand.tagline} onChange={event => updateBrand("tagline", event.target.value)} />
            </label>
            <label className="about-editor-field">Logo description for accessibility
              <input maxLength={120} required value={draft.brand.logoAlt} onChange={event => updateBrand("logoAlt", event.target.value)} />
            </label>
            <div className="branding-preview">
              <span className="eyebrow">LIVE PREVIEW</span>
              <BrandLogo brand={draft.brand} />
            </div>
            <div className="branding-upload">
              <div><b>Upload a logo image</b><p>PNG, JPG, WebP or AVIF · maximum 5 MB. Without an image, the original lotus mark is used.</p></div>
              {logoImageUrl && <img src={logoImageUrl} alt="Current logo" />}
              <label className="about-upload-button"><ImagePlus size={17} />{uploading ? "Uploading…" : logoImageUrl ? "Replace logo image" : "Choose logo image"}
                <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading} onChange={event => { uploadLogo(event.target.files?.[0]); event.target.value = ""; }} />
              </label>
              {draft.brand.logoImage && <button className="button button-outline branding-remove-image" type="button" onClick={() => updateBrand("logoImage", "")}>Use lotus mark instead</button>}
            </div>
          </section>

          <section className="about-editor-section branding-editor-section">
            <h2>Navigation links</h2>
            <p className="branding-help">Change each label and choose which existing page it opens. The menu supports up to six links.</p>
            {draft.navigation.links.map((link, index) => <div className="branding-nav-row" key={`navigation-${index}`}>
              <label className="about-editor-field">Link label
                <input maxLength={40} required value={link.label} onChange={event => updateLink(index, "label", event.target.value)} />
              </label>
              <label className="about-editor-field">Page
                <select value={link.path} onChange={event => updateLink(index, "path", event.target.value)}>
                  {routeOptions.map(([path, label]) => <option key={path} value={path}>{label}</option>)}
                </select>
              </label>
              <button className="delete-button branding-delete-link" type="button" aria-label={`Remove ${link.label} navigation link`} disabled={draft.navigation.links.length <= 1} onClick={() => removeLink(index)}><Trash2 size={17} /> Remove</button>
            </div>)}
            <button className="button button-outline branding-add-link" type="button" disabled={draft.navigation.links.length >= 6} onClick={() => updateNavigation("links", [...draft.navigation.links, { label: "New link", path: "/about" }])}><Plus size={16} /> Add navigation link</button>
          </section>

          <section className="about-editor-section branding-editor-section">
            <h2>Navigation button</h2>
            <label className="about-editor-field">Button label
              <input maxLength={40} required value={draft.navigation.ctaLabel} onChange={event => updateNavigation("ctaLabel", event.target.value)} />
            </label>
            <label className="about-editor-field">Button page
              <select value={draft.navigation.ctaPath} onChange={event => updateNavigation("ctaPath", event.target.value)}>
                {routeOptions.map(([path, label]) => <option key={path} value={path}>{label}</option>)}
              </select>
            </label>
          </section>

          <div className="about-editor-actions"><button className="button button-dark" disabled={busy || uploading}><Save size={16} />{busy ? "Saving…" : "Save and publish"}</button></div>
        </form>}
  </main>;
}
