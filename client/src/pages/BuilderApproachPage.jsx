import { useEffect, useState } from "react";
import { ArrowUpRight, Compass, Flower2, HeartHandshake, Leaf, Sparkles, Sun } from "lucide-react";
import { Link } from "react-router-dom";
import AdditionalPageSection from "../components/AdditionalPageSection";
import { useBuilderSections } from "../hooks/useBuilderSections";
import pageImageUrl from "../utils/pageImageUrl";

const approachIcons = [Compass, HeartHandshake, Sparkles, Sun, Leaf];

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

function ApproachOverview({ section }) {
  return <main className="about-page">
    <section className="simple-page section">
      <Reveal>
        <span className="eyebrow">{section.eyebrow}</span>
        <h1>{section.title}</h1>
        <p className="page-intro">{section.body}</p>
      </Reveal>
      <div className="service-grid">
        {(section.items || []).map((item, index) => {
          const Icon = approachIcons[index % approachIcons.length];
          return <Reveal as="article" className="service-card" key={`${item.title}-${index}`} style={{ transitionDelay: `${index * 75}ms` }}>
            {item.image && <img className="approach-card-image" src={pageImageUrl(item.image)} alt={item.imageAlt || ""} loading="lazy" />}
            <span className="service-number">0{index + 1}</span>
            <div className="service-icon"><Icon size={22} strokeWidth={1.5} /></div>
            <h3>{item.title}</h3>
            <p>{item.body}</p>
          </Reveal>;
        })}
      </div>
    </section>
  </main>;
}

function ApproachPromise({ section }) {
  return <section className="about-promise">
    <Reveal className="about-promise-inner">
      <Flower2 className="about-promise-flower" size={44} strokeWidth={0.9} aria-hidden="true" />
      <span className="eyebrow">{section.eyebrow}</span>
      <h2>{section.title}</h2><p>{section.body}</p>
      <div className="about-promise-actions">
        <Link className="button button-dark" to="/contact">{section.primaryCta} <ArrowUpRight size={16} /></Link>
        <Link className="about-secondary-link" to="/services">{section.secondaryCta} <ArrowUpRight size={16} /></Link>
      </div>
    </Reveal>
  </section>;
}

export default function BuilderApproachPage() {
  const [sections] = useBuilderSections("approach");
  return <>{sections.map((section, index) => {
    if (section.type === "approachOverview") return <ApproachOverview key={section.id} section={section} />;
    if (section.type === "approachPromise") return <ApproachPromise key={section.id} section={section} />;
    return <AdditionalPageSection key={section.id} section={section} index={index} />;
  })}</>;
}
