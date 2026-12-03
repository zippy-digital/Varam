import { useEffect, useRef, useState } from "react";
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

const initialServices = [
  {
    _id: "demo-1",
    slug: "addiction-counselling",
    title: "Addiction Counselling",
    description:
      "A supportive space to explore patterns, understand your experiences and consider meaningful next steps.",
  },
  {
    _id: "demo-2",
    slug: "identity-work",
    title: "Identity Work",
    description:
      "Space to explore identity, relationships, personal values and a deeper understanding of yourself.",
  },
];

function Reveal({ as: Element = "div", className = "", children, ...props }) {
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
      {...props}
      ref={ref}
      className={`about-reveal ${visible ? "is-visible" : ""} ${className}`}
    >
      {children}
    </Element>
  );
}

const APPROACH_PILLARS = [
  "Attachment Styles",
  "Relational Work",
  "Early Childhood Experiences",
  "Mind-Body Connection",
];

const LOGO_POINTS = [
  {
    title: "A Fresh Start",
    body: "Because the lotus closes at night and sinks underwater, only to rise and reopen at dawn, it symbolizes a fresh start.",
    Icon: Sun,
  },
  {
    title: "Unfolding & Inner Calm",
    body: 'The symmetrical, open petals represent the "unfolding" of the mind. Counseling is often about peeling back layers and finding a sense of inner calm and centeredness, much like the stillness associated with a lotus in bloom.',
    Icon: Flower2,
  },
];

const MISSION_PILLARS = [
  {
    number: "01",
    label: "THE INTENT",
    title: "A Boon of Support",
    body: 'To provide a "Boon" (Varam) of support during life’s most difficult transitions.',
    Icon: Sparkles,
  },
  {
    number: "02",
    label: "THE APPROACH",
    title: "Gentle & Resilient",
    body: "Gentle, professional, and resilient—mirroring the lotus that remains pure despite its surroundings.",
    Icon: Flower2,
  },
  {
    number: "03",
    label: "THE PROMISE",
    title: "Soil for Growth",
    body: 'Helping people realize that their current "mud" is actually the soil they need to grow.',
    Icon: Leaf,
  },
];

export default function HomePage() {
  const [services, setServices] = useState(initialServices);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    api
      .get("/services")
      .then((r) => {
        if (Array.isArray(r.data) && r.data.length > 0) setServices(r.data);
      })
      .catch(() => {});
  }, []);

  return (
    <main className="home-page">
      {/* Hero Section */}
      <section className="home-hero">
        <div className="home-hero-copy">
          <span className="eyebrow">A COMPASSIONATE SPACE · VARAM LIFE RESET</span>
          <h1>
            Sometimes,
            <br />
            Life Needs a <em>Reset.</em>
          </h1>
          <p className="home-hero-lead">
            I welcome you to this compassionate space, let us work together to
            navigate the deeper layers of your inner world at your pace that
            promotes healing.
          </p>

          <div className="home-hero-actions">
            <Link className="button button-dark" to="/contact">
              Begin Your Journey <ArrowUpRight size={17} />
            </Link>
            <Link className="about-scroll-link" to="/about">
              Want to know more about me? <ArrowUpRight size={15} />
            </Link>
            <a className="about-scroll-link" href="#logo-story">
              About the logo <ArrowDown size={15} />
            </a>
          </div>
        </div>

        <div className="home-hero-visual">
          <span className="about-hero-sun" aria-hidden="true" />
          {!imgFailed ? (
            <img
              className="home-hero-image"
              src="/images/reset-button.jpg"
              alt="A finger gently pressing a warm reset button symbolizing a fresh start"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <div
              className="about-art about-art-hero home-reset-fallback"
              role="img"
              aria-label="Reset button illustration"
            >
              <span className="about-art-orbit" />
              <div className="home-reset-badge">
                <RotateCcw size={34} strokeWidth={1.3} />
                <span>RESET</span>
              </div>
            </div>
          )}
          <span className="about-hero-note">
            ROOTS IN THE MUD,
            <br />
            HEART IN THE SUN
          </span>
        </div>
      </section>

      {/* Dark Affirmation & Mind-Body Section */}
      <section className="dark-section home-affirmation">
        <Reveal className="home-affirmation-inner">
          <div className="home-affirmation-left">
            <span className="eyebrow light">A GENTLE AFFIRMATION</span>
            <h2>
              Have you ever wondered why am I where I am? Why am I not okay?
            </h2>
            <p className="home-affirmation-accent">
              I just want to affirm that it is okay to not be okay.
            </p>
          </div>
          <div className="home-affirmation-right">
            <p>
              Whatever the circumstance that has driven you here, you have a way
              out. Mind and body don&apos;t exist in isolation and the human
              experience is a culmination of the two.
            </p>
            <p>
              I can work with you to explore and understand how your mind and
              body influence each other, helping you navigate toward healing and
              clarity.
            </p>
          </div>
        </Reveal>
      </section>

      {/* Integrative Approach & Online Sanctuary Section */}
      <section className="home-approach">
        <Reveal className="home-approach-grid">
          <div className="home-approach-copy">
            <span className="eyebrow">INTEGRATIVE PSYCHOTHERAPY</span>
            <h2>
              Grounded in your story, from the comfort of your own space.
            </h2>
            <p>
              I am an integrative psychotherapist with my approach centred on
              attachment styles, relational work, early childhood experiences
              and the mind-body experience.
            </p>
            <div className="home-online-card">
              <span className="home-online-icon">
                <Laptop size={20} strokeWidth={1.4} />
              </span>
              <p>
                Currently I offer services online where you are ensconced in the
                comfort of your own living space.
              </p>
            </div>
            <div className="home-approach-links">
              <Link className="about-secondary-link" to="/about">
                Want to know more about me? <ArrowUpRight size={15} />
              </Link>
              <a className="about-secondary-link" href="#logo-story">
                About the logo <ArrowDown size={15} />
              </a>
            </div>
          </div>

          <div className="home-approach-pillars">
            <div className="home-quote-card">
              <Flower2
                className="home-quote-flower"
                size={30}
                strokeWidth={1.1}
                aria-hidden="true"
              />
              <blockquote>
                Therapy is the deepest form of self-care you could offer
                yourself. This could be the beginning to a new life and a new
                you.
              </blockquote>
            </div>
            <ul className="home-pillar-list">
              {APPROACH_PILLARS.map((pillar, i) => (
                <li key={pillar}>
                  <span className="about-point-number">0{i + 1}</span>
                  <span>{pillar}</span>
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </section>

      {/* Dynamic Services Section */}
      <section className="section services-section">
        <Reveal className="section-heading">
          <div>
            <span className="eyebrow">HOW WE CAN WORK TOGETHER</span>
            <h2>Our Services</h2>
          </div>
          <Link className="text-link" to="/services">
            View all services <ArrowUpRight size={16} />
          </Link>
        </Reveal>
        <div className="service-grid">
          {services.map((s, i) => (
            <Reveal as={Link} to={`/services/${s.slug}`} className="service-card home-service-card" key={s._id || s.slug} aria-label={`View ${s.title} details`}>
              <span className="service-number">0{i + 1}</span>
              {s.image ? (
                <img
                  className="home-service-image"
                  src={new URL(s.image, api.defaults.baseURL || window.location.origin).href}
                  alt=""
                />
              ) : (
                <div className="service-icon">
                  {i === 0 ? <HeartHandshake /> : <Leaf />}
                </div>
              )}
              <h3>{s.title}</h3>
              <p>{s.description}</p>
              <span className="text-link">Explore service <ArrowUpRight size={16} /></span>
            </Reveal>
          ))}
        </div>
      </section>

      {/* The Story Behind Our Logo: Roots in the Mud, Heart in the Sun */}
      <section className="about-logo-story home-logo-story" id="logo-story">
        <Reveal className="about-section-heading">
          <span className="eyebrow">THE STORY BEHIND OUR LOGO</span>
          <h2>Roots in the Mud, Heart in the Sun</h2>
          <p>
            The lotus is a rare wonder of nature. It begins its life in murky,
            stagnant waters, yet it possesses the strength to push through the
            darkness and bloom on the surface, untouched by the mud it grew
            from.
          </p>
          <p className="home-logo-subcopy">
            In counseling, we see this same strength in the human spirit. No
            matter how heavy or &ldquo;murky&rdquo; life feels right now, you
            have the innate capacity to rise, heal, and find your own clarity.
          </p>
        </Reveal>

        <Reveal className="about-logo-feature">
          <div
            className="about-art about-art-lotus"
            role="img"
            aria-label="Lotus emblem representing rising through murky water into sunlight"
          >
            <span className="about-art-orbit" />
            <Flower2 aria-hidden="true" />
            <span className="about-art-caption">VARAM LOTUS EMBLEM</span>
          </div>

          <div className="about-logo-points">
            {LOGO_POINTS.map(({ title, body, Icon }, index) => (
              <article className="about-logo-point" key={title}>
                <span className="about-point-icon">
                  <Icon size={21} strokeWidth={1.35} />
                </span>
                <div>
                  <span className="about-point-number">0{index + 1}</span>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </div>
              </article>
            ))}
          </div>
        </Reveal>
      </section>

      {/* Varam: The Mission Behind the Name */}
      <section className="about-mission-section home-mission-section">
        <Reveal className="about-section-heading">
          <span className="eyebrow">THE NAME &amp; PROMISE</span>
          <h2>Varam: The Mission Behind the Name</h2>
        </Reveal>
        <div className="home-mission-grid">
          {MISSION_PILLARS.map(({ number, label, title, body, Icon }, i) => (
            <Reveal
              className={`about-mission-card ${
                i === 1 ? "about-vision-card" : ""
              }`}
              key={label}
            >
              <span className="about-card-number">
                {number} · {label}
              </span>
              <h3>{title}</h3>
              <p>{body}</p>
              <Icon size={24} strokeWidth={1.2} aria-hidden="true" />
            </Reveal>
          ))}
        </div>
      </section>

      {/* Closing Promise / Booking Strip */}
      <section className="about-promise home-promise">
        <Reveal className="about-promise-inner">
          <Flower2
            className="about-promise-flower"
            size={44}
            strokeWidth={0.9}
            aria-hidden="true"
          />
          <span className="eyebrow">WHENEVER YOU FEEL READY</span>
          <h2>Your journey towards a fresh start begins here.</h2>
          <p>
            Taking the first step can feel difficult. Whenever you feel ready,
            we are here to listen.
          </p>
          <div className="about-promise-actions">
            <Link className="button button-dark" to="/contact">
              Book a Counselling Session <ArrowUpRight size={17} />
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
