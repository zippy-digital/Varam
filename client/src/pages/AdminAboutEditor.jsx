import { useEffect, useState } from "react";
import { ArrowLeft, ArrowUpRight, ImagePlus, Save } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";
import aboutPageDefaults from "../data/aboutPageDefaults";

const editorSections = [
  {
    title: "Hero — our story",
    fields: [
      ["hero.eyebrow", "Section label"],
      ["hero.title", "Headline"],
      ["hero.body", "Subheading", true],
      ["hero.discoverLink", "Story link label"],
      ["hero.imageAlt", "Hero image description"],
      ["hero.imageCaption", "Image caption"],
    ],
    image: ["hero.image", "Hero image"],
  },
  {
    title: "The meaning behind Varam",
    fields: [
      ["meaning.eyebrow", "Section label"],
      ["meaning.title", "Heading"],
      ["meaning.body", "Body text", true],
      ["meaning.signature", "Closing line"],
      ["meaning.imageAlt", "Image description"],
      ["meaning.imageCaption", "Image caption"],
    ],
    image: ["meaning.image", "Meaning section image"],
  },
  {
    title: "The story behind our logo",
    fields: [
      ["logo.eyebrow", "Section label"],
      ["logo.title", "Heading"],
      ["logo.body", "Introduction", true],
      ["logo.imageAlt", "Lotus image description"],
    ],
    image: ["logo.image", "Lotus image"],
    rows: ["logo.points", "Logo story blocks"],
  },
  {
    title: "Our philosophy",
    fields: [
      ["philosophy.eyebrow", "Section label"],
      ["philosophy.title", "Heading"],
      ["philosophy.body", "Body text", true],
      ["philosophy.visualCaption", "Illustration caption"],
    ],
    list: ["philosophy.principles", "Principles"],
  },
  {
    title: "Our mission and vision",
    fields: [
      ["missionVision.eyebrow", "Section label"],
      ["missionVision.heading", "Section heading"],
      ["missionVision.missionLabel", "Mission card label"],
      ["missionVision.missionTitle", "Mission heading"],
      ["missionVision.mission", "Mission text", true],
      ["missionVision.visionLabel", "Vision card label"],
      ["missionVision.visionTitle", "Vision heading"],
      ["missionVision.vision", "Vision text", true],
    ],
  },
  {
    title: "Our core values",
    fields: [
      ["values.eyebrow", "Section label"],
      ["values.title", "Section heading"],
    ],
    rows: ["values.items", "Core values"],
  },
  {
    title: "Our promise and calls to action",
    fields: [
      ["promise.eyebrow", "Section label"],
      ["promise.title", "Headline"],
      ["promise.body", "Supporting text", true],
      ["promise.primaryCta", "Primary button label"],
      ["promise.secondaryCta", "Secondary button label"],
    ],
  },
];

function updateAtPath(source, path, value) {
  const [key, ...remaining] = path.split(".");
  if (Array.isArray(source)) {
    return source.map((item, index) => String(index) === key
      ? remaining.length ? updateAtPath(item, remaining.join("."), value) : value
      : item);
  }
  return {
    ...source,
    [key]: remaining.length ? updateAtPath(source[key], remaining.join("."), value) : value,
  };
}

function readAtPath(source, path) {
  return path.split(".").reduce((value, key) => value[key], source);
}

function ContentField({ field, content, onChange }) {
  const [path, label, multiline] = field;
  const value = readAtPath(content, path) || "";
  const Control = multiline ? "textarea" : "input";
  return <label className="about-editor-field">{label}
    <Control value={value} rows={multiline ? 4 : undefined} onChange={event => onChange(path, event.target.value)} />
  </label>;
}

function ImageField({ path, label, content, onUpload, uploading }) {
  const imagePath = readAtPath(content, path);
  const imageUrl = imagePath ? new URL(imagePath, api.defaults.baseURL).href : "";
  return <div className="about-editor-image">
    <div><b>{label}</b><p>Upload a JPG, PNG, WebP or AVIF image (maximum 5 MB).</p></div>
    {imageUrl && <img src={imageUrl} alt={`Current ${label.toLowerCase()}`} loading="lazy" />}
    <label className="about-upload-button"><ImagePlus size={17} />{uploading ? "Uploading…" : imageUrl ? "Replace image" : "Choose image"}
      <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading} onChange={event => { onUpload(path, event.target.files?.[0]); event.target.value = ""; }} />
    </label>
  </div>;
}

export default function AdminAboutEditor({ embedded = false }) {
  const [content, setContent] = useState(aboutPageDefaults);
  const [status, setStatus] = useState("Loading About page content…");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState("");
  const [accessGranted, setAccessGranted] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const { data: account } = await api.get("/auth/me");
        if (account.role !== "admin") {
          setStatus("Editing the About page requires an admin account.");
          return;
        }
        const { data } = await api.get("/about");
        if (active) {
          setContent(data);
          setAccessGranted(true);
          setStatus("");
        }
      } catch {
        if (active) {
          setStatus("Please sign in as an admin to edit the About page.");
          localStorage.removeItem("varam_admin_token");
        }
      }
    }
    load();
    return () => { active = false; };
  }, []);

  function changeField(path, value) {
    setContent(current => updateAtPath(current, path, value));
  }

  async function uploadImage(path, file) {
    if (!file) return;
    setUploading(path);
    setStatus("");
    try {
      const form = new FormData();
      form.append("image", file);
      const { data } = await api.post("/about/image", form);
      changeField(path, data.url);
      setStatus("Image uploaded. Save the page to publish your changes.");
    } catch (error) {
      setStatus(error.response?.data?.message || "Image upload failed. Please try another image.");
    } finally {
      setUploading("");
    }
  }

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setStatus("");
    try {
      const { data } = await api.put("/about", content);
      setContent(data);
      setStatus("About page saved and published.");
    } catch (error) {
      setStatus(error.response?.data?.message || "Could not save the About page. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  function renderRows(path, label) {
    const items = readAtPath(content, path);
    return <fieldset className="about-editor-rows"><legend>{label}</legend>
      {items.map((item, index) => <div className="about-editor-row" key={`${path}-${index}`}>
        <span className="about-editor-row-number">{String(index + 1).padStart(2, "0")}</span>
        {Object.keys(item).map(key => <label className="about-editor-field" key={key}>{key === "title" ? "Title" : "Description"}
          <textarea rows={key === "title" ? 2 : 3} value={item[key]} onChange={event => changeField(`${path}.${index}.${key}`, event.target.value)} />
        </label>)}
      </div>)}
    </fieldset>;
  }

  const Container = embedded ? "div" : "main";

  return <Container className={embedded ? "about-editor-embedded" : "admin-page section"}>
    {!embedded && <div className="admin-top">
      <div><span className="eyebrow">VARAM LIFE RESET</span><h1>About page editor</h1><p className="page-intro">Edit every section, update your images and publish the About page.</p></div>
      <Link to="/admin/dashboard" className="button button-outline"><ArrowLeft size={16} /> Dashboard</Link>
    </div>}
    {status && <p className="about-editor-status" role="status">{status}</p>}
    {!accessGranted
      ? (status.includes("requires an admin") || status.includes("sign in as an admin")
        ? <button className="button button-dark" onClick={() => navigate("/admin/login")}>Go to admin login</button>
        : null)
      : <form className="about-editor-form" onSubmit={save}>
          {editorSections.map(section => <section className="about-editor-section" key={section.title}>
            <h2>{section.title}</h2>
            {section.fields.map(field => <ContentField key={field[0]} field={field} content={content} onChange={changeField} />)}
            {section.image && <ImageField path={section.image[0]} label={section.image[1]} content={content} onUpload={uploadImage} uploading={uploading === section.image[0]} />}
            {section.rows && renderRows(...section.rows)}
            {section.list && <fieldset className="about-editor-rows"><legend>{section.list[1]}</legend>
              {readAtPath(content, section.list[0]).map((item, index) => <label className="about-editor-field" key={`${section.list[0]}-${index}`}>Principle {index + 1}
                <input value={item} onChange={event => changeField(`${section.list[0]}.${index}`, event.target.value)} />
              </label>)}
            </fieldset>}
          </section>)}
          <div className="about-editor-actions"><button className="button button-dark" disabled={busy || Boolean(uploading)}><Save size={16} />{busy ? "Saving…" : "Save and publish"}</button><Link className="about-secondary-link" to="/about" target="_blank" rel="noreferrer">Preview About page <ArrowUpRight size={16} /></Link></div>
        </form>}
  </Container>;
}
