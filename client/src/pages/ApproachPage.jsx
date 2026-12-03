import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Compass,
  Flower2,
  HeartHandshake,
  Leaf,
  Sparkles,
  Sun,
} from "lucide-react";

function Reveal({ as: Element = "div", className = "", children, style }) {
  const [visible, setVisible] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!("IntersectionObserver" in window)) {
      setVisible(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <Element
      ref={ref}
      style={style}
      className={`about-reveal ${visible ? "is-visible" : ""} ${className}`}
    >
      {children}
    </Element>
  );
}

const APPROACH_PILLARS = [
  {
    title: "Integrative Psychotherapy",
    body: "Rather than fitting you into a single rigid method, we draw thoughtfully from evidence-based modalities tailored to your lived experience, pace, and goals.",
    Icon: Compass,
  },
  {
    title: "Attachment Styles",
    body: "Explore how early bonds shape the way you connect, trust, and protect yourself in present-day relationships—creating space for steadier, more secure connection.",
    Icon: HeartHandshake,
  },
  {
    title: "Relational Work",
    body: "The therapeutic relationship itself becomes a safe, honest mirror where old relational patterns can be gently noticed, understood, and rewritten.",
    Icon: Sparkles,
  },
  {
    title: "Mind-Body Connection",
    body: "Mind and body do not exist in isolation. We pay attention to how stress, emotion, and memory live in your nervous system, helping you find grounded calm.",
    Icon: Sun,
  },
  {
    title: "Personal Growth & Self-Understanding",
    body: "Peel back layers of self-doubt and survival habits to rediscover your values, voice, and innate capacity to grow through difficult seasons.",
    Icon: Leaf,
  },
];

export default function ApproachPage() {
  return (
    <main className="about-page">
      <section className="simple-page section">
        <Reveal>
          <span className="eyebrow">VARAM LIFE RESET · MY APPROACH</span>
          <h1>My Approach</h1>
          <p className="page-intro">
            An integrative approach that makes room for your individual story,
            early experiences, and the quiet wisdom of your mind-body
            connection.
          </p>
        </Reveal>

        <div className="service-grid">
          {APPROACH_PILLARS.map(({ title, body, Icon }, i) => (
            <Reveal
              as="article"
              className="service-card"
              key={title}
              style={{ transitionDelay: `${i * 75}ms` }}
            >
              <span className="service-number">0{i + 1}</span>
              <div className="service-icon">
                <Icon size={22} strokeWidth={1.5} />
              </div>
              <h3>{title}</h3>
              <p>{body}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="about-promise">
        <Reveal className="about-promise-inner">
          <Flower2
            className="about-promise-flower"
            size={44}
            strokeWidth={0.9}
            aria-hidden="true"
          />
          <span className="eyebrow">BEGIN AT YOUR PACE</span>
          <h2>Ready to explore what this looks like for you?</h2>
          <p>
            Every session is held online in the comfort of your own living
            space—confidential, unhurried, and centered on you.
          </p>
          <div className="about-promise-actions">
            <Link className="button button-dark" to="/contact">
              Get in touch <ArrowUpRight size={16} />
            </Link>
            <Link className="about-secondary-link" to="/services">
              Explore our services <ArrowUpRight size={16} />
            </Link>
          </div>
        </Reveal>
      </section>
    </main>
  );
}
