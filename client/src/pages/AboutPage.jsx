import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUpRight, Flower2, Heart, Leaf, LockKeyhole, Sprout, Sun, UsersRound } from "lucide-react";
import { Link } from "react-router-dom";
import api from "../services/api";
import aboutPageDefaults from "../data/aboutPageDefaults";

const valueIcons = [Heart, UsersRound, LockKeyhole, Sun, Sprout, Leaf];

function Reveal({ as: Element = "div", className = "", children }) {
  const [visible, setVisible] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!("IntersectionObserver" in window)) {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.12 });
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return <Element ref={ref} className={`about-reveal ${visible ? "is-visible" : ""} ${className}`}>{children}</Element>;
}

function ImageOrIllustration({ src, alt, variant }) {
  let imageUrl = "";
  try {
    if (src) imageUrl = new URL(src, api.defaults.baseURL).href;
  } catch {
    imageUrl = "";
  }
  return imageUrl
    ? <img className={`about-image about-image-${variant}`} src={imageUrl} alt={alt} loading={variant === "hero" ? "eager" : "lazy"} />
    : <div className={`about-art about-art-${variant}`} role="img" aria-label={alt}>
        <span className="about-art-orbit" />
          <Flower2 aria-hidden="true" />
        </div>;
}

export default function AboutPage() {
  const [content, setContent] = useState(aboutPageDefaults);

  useEffect(() => {
    let active = true;
    api.get("/about").then(({ data }) => {
      if (active && data) setContent(data);
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  return <main className="about-page">
    <section className="about-hero">
      <div className="about-hero-copy">
        <span className="eyebrow">{content.hero.eyebrow}</span>
        <h1>{content.hero.title}</h1>
        <p>{content.hero.body}</p>
        <a className="about-scroll-link" href="#meaning">{content.hero.discoverLink} <ArrowDown size={15} /></a>
      </div>
      <div className="about-hero-visual">
        <span className="about-hero-sun" />
        <ImageOrIllustration src={content.hero.image} alt={content.hero.imageAlt} variant="hero" />
        <span className="about-hero-note">{content.hero.imageCaption}</span>
      </div>
    </section>

    <Reveal as="section" className="about-meaning" >
      <div className="about-meaning-image">
        <ImageOrIllustration src={content.meaning.image} alt={content.meaning.imageAlt} variant="meaning" />
        <span className="about-image-note">{content.meaning.imageCaption}</span>
      </div>
      <div className="about-meaning-copy" id="meaning">
        <span className="eyebrow">{content.meaning.eyebrow}</span>
        <h2>{content.meaning.title}</h2>
        <p>{content.meaning.body}</p>
        <span className="about-lotus-mark"><Flower2 size={26} strokeWidth={1.2} /> {content.meaning.signature}</span>
      </div>
    </Reveal>

    <section className="about-logo-story">
      <Reveal className="about-section-heading">
        <span className="eyebrow">{content.logo.eyebrow}</span>
        <h2>{content.logo.title}</h2>
        <p>{content.logo.body}</p>
      </Reveal>
      <Reveal className="about-logo-feature">
        <ImageOrIllustration src={content.logo.image} alt={content.logo.imageAlt} variant="lotus" />
        <div className="about-logo-points">
          {content.logo.points.map((point, index) => {
            const Icon = [Sun, Flower2, Leaf][index % 3];
            return <article className="about-logo-point" key={`${point.title}-${index}`}>
              <span className="about-point-icon"><Icon size={21} strokeWidth={1.35} /></span>
              <div><span className="about-point-number">0{index + 1}</span><h3>{point.title}</h3><p>{point.body}</p></div>
            </article>;
          })}
        </div>
      </Reveal>
    </section>

    <Reveal as="section" className="about-philosophy">
      <div className="about-philosophy-mark"><Flower2 size={70} strokeWidth={0.8} /><span>{content.philosophy.visualCaption}</span></div>
      <div className="about-philosophy-copy">
        <span className="eyebrow">{content.philosophy.eyebrow}</span>
        <h2>{content.philosophy.title}</h2>
        <p>{content.philosophy.body}</p>
        <ul>{content.philosophy.principles.map((principle, index) => <li key={`${principle}-${index}`}>{principle}</li>)}</ul>
      </div>
    </Reveal>

    <section className="about-mission-section">
      <Reveal className="about-section-heading">
        <span className="eyebrow">{content.missionVision.eyebrow}</span>
        <h2>{content.missionVision.heading}</h2>
      </Reveal>
      <div className="about-mission-grid">
        <Reveal className="about-mission-card">
          <span className="about-card-number">{content.missionVision.missionLabel}</span>
          <h3>{content.missionVision.missionTitle}</h3>
          <p>{content.missionVision.mission}</p>
          <Flower2 size={25} strokeWidth={1.2} aria-hidden="true" />
        </Reveal>
        <Reveal className="about-mission-card about-vision-card">
          <span className="about-card-number">{content.missionVision.visionLabel}</span>
          <h3>{content.missionVision.visionTitle}</h3>
          <p>{content.missionVision.vision}</p>
          <Sun size={25} strokeWidth={1.2} aria-hidden="true" />
        </Reveal>
      </div>
    </section>

    <section className="about-values-section">
      <Reveal className="about-section-heading">
        <span className="eyebrow">{content.values.eyebrow}</span>
        <h2>{content.values.title}</h2>
      </Reveal>
      <div className="about-values-grid">
        {content.values.items.map((item, index) => {
          const Icon = valueIcons[index % valueIcons.length];
          return <Reveal className="about-value" key={`${item.title}-${index}`}>
            <Icon size={23} strokeWidth={1.3} aria-hidden="true" />
            <h3>{item.title}</h3>
            <p>{item.description}</p>
          </Reveal>;
        })}
      </div>
    </section>

    <section className="about-promise">
      <Reveal className="about-promise-inner">
        <Flower2 className="about-promise-flower" size={44} strokeWidth={0.9} aria-hidden="true" />
        <span className="eyebrow">{content.promise.eyebrow}</span>
        <h2>{content.promise.title}</h2>
        <p>{content.promise.body}</p>
        <div className="about-promise-actions">
          <Link className="button button-dark" to="/contact">{content.promise.primaryCta}<ArrowUpRight size={16} /></Link>
          <Link className="about-secondary-link" to="/services">{content.promise.secondaryCta}<ArrowUpRight size={16} /></Link>
        </div>
      </Reveal>
    </section>
  </main>;
}
