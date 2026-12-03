import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUp, ArrowUpRight, Flower2, Laptop, Mail, ShieldCheck } from "lucide-react";
import BrandLogo from "./BrandLogo";
import { useSiteSettings } from "../context/SiteSettingsContext";
import api from "../services/api";

export default function Footer() {
  const { settings } = useSiteSettings();
  const [services, setServices] = useState([]);

  useEffect(() => {
    api.get("/services").then(({ data }) => {
      if (Array.isArray(data)) setServices(data);
    }).catch(() => {});
  }, []);

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <footer className="site-footer">
      <div className="site-footer-glow" aria-hidden="true" />
      <div className="site-footer-lotus" aria-hidden="true">
        <Flower2 size={210} strokeWidth={0.55} />
      </div>

      <div className="site-footer-inner">
        {/* Top Editorial Invitation */}
        <div className="site-footer-banner">
          <div className="site-footer-banner-copy">
            <span className="eyebrow light">ROOTS IN THE MUD · HEART IN THE SUN</span>
            <h2>Take your first step, at your own pace.</h2>
          </div>
          <div className="site-footer-banner-actions">
            <Link
              className="site-footer-cta"
              to={settings.navigation.ctaPath === "/book" ? "/contact?tab=booking" : settings.navigation.ctaPath}
            >
              <span>{settings.navigation.ctaLabel}</span>
              <ArrowUpRight size={16} />
            </Link>
            <Link className="site-footer-ghost" to="/services">
              <span>Explore our services</span>
              <ArrowUpRight size={15} />
            </Link>
          </div>
        </div>

        {/* Main Columns */}
        <div className="site-footer-grid">
          <div className="site-footer-brand-col">
            <Link to="/" className="brand footer-brand">
              <BrandLogo brand={settings.brand} />
            </Link>
            <p className="site-footer-tagline">
              A compassionate space to pause, understand your inner world, and
              begin again.
            </p>
            <div className="site-footer-badges">
              <span>
                <Laptop size={13} /> Online Sessions
              </span>
              <span>
                <ShieldCheck size={13} /> Confidential Care
              </span>
            </div>
          </div>

          <div className="site-footer-col">
            <h3>Explore</h3>
            <ul>
              {settings.navigation.links.slice(0, 5).map(({ label, path }, index) => (
                <li key={`${path}-${index}`}>
                  <Link to={path}>{label}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="site-footer-col">
            <h3>Services</h3>
            <ul>
              <li><Link to="/services">All services</Link></li>
              {services.filter((service) => service.slug).map((service) => (
                <li key={service._id || service.slug}>
                  <Link to={`/services/${service.slug}`}>{service.title}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="site-footer-col">
            <h3>Get in Touch</h3>
            <ul>
              <li>
                <a href="mailto:hello@varamlifereset.com" className="site-footer-mail">
                  <Mail size={14} /> hello@varamlifereset.com
                </a>
              </li>
              <li>
                <Link to="/contact">Request a Session</Link>
              </li>
              <li>
                <Link to="/contact">Send an Enquiry</Link>
              </li>
              <li>
                <Link to="/admin/login">Admin Portal</Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="site-footer-bottom">
          <small>
            © {new Date().getFullYear()} {settings.brand.name} Life Reset. All
            rights reserved.
          </small>
          <span className="site-footer-note">
            Therapy is the deepest form of self-care you could offer yourself.
          </span>
          <button
            type="button"
            className="site-footer-top-btn"
            onClick={scrollToTop}
            aria-label="Back to top"
          >
            <span>Back to top</span>
            <ArrowUp size={14} />
          </button>
        </div>
      </div>
    </footer>
  );
}
