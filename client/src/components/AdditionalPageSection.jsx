import { ArrowUpRight, Flower2 } from "lucide-react";
import { Link } from "react-router-dom";
import pageImageUrl from "../utils/pageImageUrl";

function SectionLink({ href, children, className = "" }) {
  if (!href || !children) return null;
  return <Link className={className} to={href}>{children} <ArrowUpRight size={16} /></Link>;
}

export default function AdditionalPageSection({ section, index = 0 }) {
  if (section.type === "text") {
    return <section className="section builder-text-section">
      <div className="builder-text-inner">
        {section.eyebrow && <span className="eyebrow">{section.eyebrow}</span>}
        {section.title && <h2>{section.title}</h2>}
        {section.body && <p>{section.body}</p>}
      </div>
    </section>;
  }

  if (section.type === "imageText") {
    const image = pageImageUrl(section.image);
    return <section className="section builder-image-text">
      {image && <img src={image} alt={section.imageAlt || ""} loading="lazy" />}
      <div className="builder-image-text-copy">
        {section.eyebrow && <span className="eyebrow">{section.eyebrow}</span>}
        {section.title && <h2>{section.title}</h2>}
        {section.body && <p>{section.body}</p>}
        <SectionLink href={section.primaryHref} className="text-link">{section.primaryCta}</SectionLink>
      </div>
    </section>;
  }

  if (section.type === "cards") {
    return <section className="section builder-cards-section">
      <div className="builder-section-heading">
        {section.eyebrow && <span className="eyebrow">{section.eyebrow}</span>}
        {section.title && <h2>{section.title}</h2>}
      </div>
      <div className="service-grid">
        {(section.items || []).map((item, itemIndex) => (
          <article className="service-card builder-card" key={item.id || `${section.id}-${itemIndex}`}>
            {item.image && <img src={pageImageUrl(item.image)} alt={item.imageAlt || ""} loading="lazy" />}
            <span className="service-number">{String(itemIndex + 1).padStart(2, "0")}</span>
            {item.title && <h3>{item.title}</h3>}
            {item.body && <p>{item.body}</p>}
            <SectionLink href={item.href} className="text-link">{item.linkLabel}</SectionLink>
          </article>
        ))}
      </div>
    </section>;
  }

  if (section.type === "quote") {
    return <section className="dark-section builder-quote-section">
      <div>
        {section.eyebrow && <span className="eyebrow light">{section.eyebrow}</span>}
        <blockquote>{section.body}</blockquote>
        {section.attribution && <p className="builder-quote-attribution">{section.attribution}</p>}
      </div>
      <Flower2 size={40} strokeWidth={1} aria-hidden="true" />
    </section>;
  }

  if (section.type === "cta") {
    return <section className="about-promise">
      <div className="about-promise-inner">
        <Flower2 className="about-promise-flower" size={44} strokeWidth={0.9} aria-hidden="true" />
        {section.eyebrow && <span className="eyebrow">{section.eyebrow}</span>}
        {section.title && <h2>{section.title}</h2>}
        {section.body && <p>{section.body}</p>}
        <div className="about-promise-actions">
          <SectionLink href={section.primaryHref} className="button button-dark">{section.primaryCta}</SectionLink>
          <SectionLink href={section.secondaryHref} className="about-secondary-link">{section.secondaryCta}</SectionLink>
        </div>
      </div>
    </section>;
  }

  return <div className="builder-unsupported-section" data-section-index={index} />;
}
