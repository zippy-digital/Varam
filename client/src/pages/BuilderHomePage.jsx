import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowUpRight,
  Flower2,
  HeartHandshake,
  Laptop,
  Leaf,
  RotateCcw,
  Sparkles,
  Sun,
} from "lucide-react";
import api from "../services/api";
import AdditionalPageSection from "../components/AdditionalPageSection";
import { useBuilderSections } from "../hooks/useBuilderSections";
import pageImageUrl from "../utils/pageImageUrl";

const initialServices = [
  {
    _id: "demo-1",
    slug: "addiction-counselling",
    title: "Addiction Counselling",
    description: "A supportive space to explore patterns, understand your experiences and consider meaningful next steps.",
  },
  {
    _id: "demo-2",
    slug: "identity-work",
    title: "Identity Work",
    description: "Space to explore identity, relationships, personal values and a deeper understanding of yourself.",
  },
];

function Reveal({ as: Element = "div", className = "", children, ...props }) {
  const [visible, setVisible] = useState(false);
  const [refElement, setRefElement] = useState(null);

  useEffect(() => {
    if (!refElement || !("IntersectionObserver" in window)) {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setVisible(true);
        observer.disconnect();
      }
    }, { threshold: 0.12 });
    observer.observe(refElement);
    return () => observer.disconnect();
  }, [refElement]);

  return <Element {...props} ref={setRefElement} className={`about-reveal ${visible ? "is-visible" : ""} ${className}`}>{children}</Element>;
}

function HomeHero({ section }) {
  const [imageFailed, setImageFailed] = useState(false);
  const image = pageImageUrl(section.image);
  useEffect(() => setImageFailed(false), [image]);

  return <section className="home-hero">
    <div className="home-hero-copy">
      <span className="eyebrow">{section.eyebrow}</span>
      <h1>{section.line1}<br />{section.line2} <em>{section.emphasis}</em></h1>
      <p className="home-hero-lead">{section.body}</p>
      <div className="home-hero-actions">
        <Link className="button button-dark" to="/contact">{section.primaryCta} <ArrowUpRight size={17} /></Link>
        <Link className="about-scroll-link" to="/about">{section.secondaryCta} <ArrowUpRight size={15} /></Link>
        <a className="about-scroll-link" href="#logo-story">{section.logoLink} <ArrowDown size={15} /></a>
      </div>
    </div>
    <div className="home-hero-visual">
      <span className="about-hero-sun" aria-hidden="true" />
      {image && !imageFailed ? (
        <img className="home-hero-image" src={image} alt={section.imageAlt} onError={() => setImageFailed(true)} />
      ) : (
        <div className="about-art about-art-hero home-reset-fallback" role="img" aria-label={section.imageAlt}>
          <span className="about-art-orbit" />
          <div className="home-reset-badge"><RotateCcw size={34} strokeWidth={1.3} /><span>RESET</span></div>
        </div>
      )}
      <span className="about-hero-note">{section.imageCaption}</span>
    </div>
  </section>;
}

function HomeSection({ section, index, services }) {
  if (section.type === "homeHero") return <HomeHero section={section} />;

  if (section.type === "homeAffirmation") {
    return <section className="dark-section home-affirmation">
      <Reveal className="home-affirmation-inner">
        <div className="home-affirmation-left">
          <span className="eyebrow light">{section.eyebrow}</span>
          <h2>{section.title}</h2>
          <p className="home-affirmation-accent">{section.accent}</p>
        </div>
        <div className="home-affirmation-right">
          {(section.paragraphs || []).map((paragraph, paragraphIndex) => <p key={paragraphIndex}>{paragraph}</p>)}
        </div>
      </Reveal>
    </section>;
  }

  if (section.type === "homeApproach") {
    return <section className="home-approach">
      <Reveal className="home-approach-grid">
        <div className="home-approach-copy">
          <span className="eyebrow">{section.eyebrow}</span>
          <h2>{section.title}</h2>
          <p>{section.body}</p>
          <div className="home-online-card">
            <span className="home-online-icon"><Laptop size={20} strokeWidth={1.4} /></span>
            <p>{section.onlineText}</p>
          </div>
          <div className="home-approach-links">
            <Link className="about-secondary-link" to={section.aboutHref || "/about"}>{section.aboutLink} <ArrowUpRight size={15} /></Link>
            <a className="about-secondary-link" href="#logo-story">{section.logoLink} <ArrowDown size={15} /></a>
          </div>
        </div>
        <div className="home-approach-pillars">
          <div className="home-quote-card">
            <Flower2 className="home-quote-flower" size={30} strokeWidth={1.1} aria-hidden="true" />
            <blockquote>{section.quote}</blockquote>
          </div>
          <ul className="home-pillar-list">
            {(section.pillars || []).map((pillar, pillarIndex) => <li key={`${pillar}-${pillarIndex}`}>
              <span className="about-point-number">0{pillarIndex + 1}</span><span>{pillar}</span>
            </li>)}
          </ul>
        </div>
      </Reveal>
    </section>;
  }

  if (section.type === "homeServices") {
    return <section className="section services-section">
      <Reveal className="section-heading">
        <div><span className="eyebrow">{section.eyebrow}</span><h2>{section.title}</h2></div>
        <Link className="text-link" to="/services">{section.viewAllLabel} <ArrowUpRight size={16} /></Link>
      </Reveal>
      <div className="service-grid">
        {services.map((service, serviceIndex) => <Reveal
          as={Link}
          to={`/services/${service.slug}`}
          className="service-card home-service-card"
          key={service._id || service.slug}
          aria-label={`View ${service.title} details`}
        >
          <span className="service-number">0{serviceIndex + 1}</span>
          {service.image
            ? <img className="home-service-image" src={pageImageUrl(service.image)} alt="" />
            : <div className="service-icon">{serviceIndex === 0 ? <HeartHandshake /> : <Leaf />}</div>}
          <h3>{service.title}</h3>
          <p>{service.description}</p>
          <span className="text-link">Explore service <ArrowUpRight size={16} /></span>
        </Reveal>)}
      </div>
    </section>;
  }

  if (section.type === "homeLogo") {
    return <section className="about-logo-story home-logo-story" id="logo-story">
      <Reveal className="about-section-heading">
        <span className="eyebrow">{section.eyebrow}</span>
        <h2>{section.title}</h2>
        <p>{section.body}</p>
        <p className="home-logo-subcopy">{section.subcopy}</p>
      </Reveal>
      <Reveal className="about-logo-feature">
        <div className="about-art about-art-lotus" role="img" aria-label={section.imageAlt}>
          <span className="about-art-orbit" />
          {section.image
            ? <img className="home-logo-image" src={pageImageUrl(section.image)} alt={section.imageAlt} loading="lazy" />
            : <Flower2 aria-hidden="true" />}
          <span className="about-art-caption">{section.imageCaption}</span>
        </div>
        <div className="about-logo-points">
          {(section.points || []).map(({ title, body }, pointIndex) => {
            const Icon = [Sun, Flower2, Leaf][pointIndex % 3];
            return <article className="about-logo-point" key={`${title}-${pointIndex}`}>
              <span className="about-point-icon"><Icon size={21} strokeWidth={1.35} /></span>
              <div><span className="about-point-number">0{pointIndex + 1}</span><h3>{title}</h3><p>{body}</p></div>
            </article>;
          })}
        </div>
      </Reveal>
    </section>;
  }

  if (section.type === "homeMission") {
    return <section className="about-mission-section home-mission-section">
      <Reveal className="about-section-heading"><span className="eyebrow">{section.eyebrow}</span><h2>{section.title}</h2></Reveal>
      <div className="home-mission-grid">
        {(section.items || []).map((item, itemIndex) => {
          const Icon = [Sparkles, Flower2, Leaf][itemIndex % 3];
          return <Reveal className={`about-mission-card ${itemIndex === 1 ? "about-vision-card" : ""}`} key={`${item.title}-${itemIndex}`}>
            <span className="about-card-number">{item.number} · {item.label}</span>
            {item.image && <img className="home-mission-image" src={pageImageUrl(item.image)} alt={item.imageAlt || ""} loading="lazy" />}
            <h3>{item.title}</h3><p>{item.body}</p>
            <Icon size={24} strokeWidth={1.2} aria-hidden="true" />
          </Reveal>;
        })}
      </div>
    </section>;
  }

  if (section.type === "homePromise" || section.type === "approachPromise") {
    return <section className="about-promise">
      <Reveal className="about-promise-inner">
        <Flower2 className="about-promise-flower" size={44} strokeWidth={0.9} aria-hidden="true" />
        <span className="eyebrow">{section.eyebrow}</span>
        <h2>{section.title}</h2><p>{section.body}</p>
        <div className="about-promise-actions">
          <Link className="button button-dark" to="/contact">{section.primaryCta} <ArrowUpRight size={17} /></Link>
          <Link className="about-secondary-link" to="/services">{section.secondaryCta} <ArrowUpRight size={16} /></Link>
        </div>
      </Reveal>
    </section>;
  }

  return <AdditionalPageSection section={section} index={index} />;
}

export default function BuilderHomePage() {
  const [sections] = useBuilderSections("home");
  const [services, setServices] = useState(initialServices);

  useEffect(() => {
    api.get("/services").then(({ data }) => {
      if (Array.isArray(data) && data.length) setServices(data);
    }).catch(() => {});
  }, []);

  return <main className="home-page">
    {sections.map((section, index) => <HomeSection key={section.id} section={section} index={index} services={services} />)}
  </main>;
}
