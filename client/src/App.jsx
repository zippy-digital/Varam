import { useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import { ArrowUpRight, ChevronDown, Menu, X } from "lucide-react";
import api from "./services/api";
import AboutPage from "./pages/AboutPage";
import HomePage from "./pages/BuilderHomePage";
import ApproachPage from "./pages/BuilderApproachPage";
import ContactPage from "./pages/ContactPage";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminBrandingEditor from "./pages/AdminBrandingEditor";
import AdminContactEditor from "./pages/AdminContactEditor";
import AdminScheduleEditor from "./pages/AdminScheduleEditor";
import AdminAppointments from "./pages/AdminAppointments";
import AdminPageBuilder from "./pages/AdminPageBuilder";
import BrandLogo from "./components/BrandLogo";
import Footer from "./components/Footer";
import { SiteSettingsProvider, useSiteSettings } from "./context/SiteSettingsContext";

const initialServices = [
  { _id: "demo-1", slug: "addiction-counselling", title: "Addiction Counselling", description: "A supportive space to explore patterns, understand your experiences and consider meaningful next steps.", details: "" },
  { _id: "demo-2", slug: "identity-work", title: "Identity Work", description: "Space to explore identity, relationships, personal values and a deeper understanding of yourself.", details: "" },
];

function Header() {
  const [open, setOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [services, setServices] = useState(initialServices);
  const { settings } = useSiteSettings();
  const ctaPath = settings.navigation.ctaPath === "/book" ? "/contact?tab=booking" : settings.navigation.ctaPath;
  useEffect(() => {
    api.get("/services").then((response) => {
      if (Array.isArray(response.data) && response.data.length > 0) setServices(response.data);
    }).catch(() => {});
  }, []);

  function closeNavigation() {
    setOpen(false);
    setServicesOpen(false);
  }

  return <header className="site-header"><Link to="/" className="brand" aria-label={`${settings.brand.name} home`} onClick={() => setOpen(false)}><BrandLogo brand={settings.brand} /></Link>
    <button className="mobile-toggle" onClick={() => setOpen(!open)} aria-label={open ? "Close navigation" : "Open navigation"} aria-expanded={open}>{open ? <X/> : <Menu/>}</button>
    <nav className={open ? "nav-links open" : "nav-links"} aria-label="Main navigation">{settings.navigation.links.map(({label,path}, index) => path === "/services" ? <div className={`nav-service-menu ${servicesOpen ? "is-open" : ""}`} key={`${path}-${index}`}>
      <div className="nav-service-main">
        <Link to="/services" onClick={closeNavigation}>{label}</Link>
        <button type="button" className="nav-service-toggle" aria-label={`Browse ${label}`} aria-expanded={servicesOpen} onClick={() => setServicesOpen(!servicesOpen)}><ChevronDown size={15}/></button>
      </div>
      <div className="nav-service-dropdown">
        <Link to="/services" onClick={closeNavigation}>All services</Link>
        {services.map((service) => <Link key={service._id || service.slug} to={`/services/${service.slug}`} onClick={closeNavigation}>{service.title}</Link>)}
      </div>
    </div> : <Link key={`${path}-${index}`} to={path === "/book" ? "/contact?tab=booking" : path} onClick={closeNavigation}>{label}</Link>)}<Link className="nav-cta" to={ctaPath} onClick={closeNavigation}>{settings.navigation.ctaLabel} <ArrowUpRight size={16}/></Link></nav>
  </header>;
}

function SimplePage({title, intro, children}) { return <main className="simple-page section"><span className="eyebrow">VARAM LIFE RESET</span><h1>{title}</h1><p className="page-intro">{intro}</p>{children}</main>; }
function ScrollToTop() {
  const location = useLocation();

  useEffect(() => {
    if (location.hash) {
      const targetId = decodeURIComponent(location.hash.slice(1));
      requestAnimationFrame(() => {
        const target = document.getElementById(targetId);
        if (target) target.scrollIntoView();
        else window.scrollTo({ top: 0, left: 0, behavior: "auto" });
      });
      return;
    }
    window.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }, [location.key, location.pathname, location.search, location.hash]);

  return null;
}

function Services() {
 const [items,setItems]=useState(initialServices);
 useEffect(()=>{api.get("/services").then(r=>{if(Array.isArray(r.data)&&r.data.length>0)setItems(r.data);}).catch(()=>{});},[]);
 return <SimplePage title="Our Services" intro="A supportive space to explore what is happening in your life, at a pace that feels right for you."><div className="service-grid">{items.map((s,i)=><Link className="service-card service-card-link" key={s._id || s.slug} to={`/services/${s.slug}`} aria-label={`View ${s.title} details`}>{s.image ? <img className="service-card-image" src={new URL(s.image, api.defaults.baseURL || window.location.origin).href} alt="" /> : <div className="service-card-art"><span>VARAM LIFE RESET</span></div>}<div className="service-card-copy"><span className="service-number service-card-index">0{i+1}</span><h3>{s.title}</h3><p>{s.description}</p><span className="text-link">Explore service <ArrowUpRight size={16}/></span></div></Link>)}</div></SimplePage>;
}
function ServiceDetail() {
  const { slug } = useParams();
  const [service, setService] = useState(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    setService(null);
    setNotFound(false);
    api.get(`/services/${encodeURIComponent(slug)}`).then(({ data }) => {
      if (active) setService(data);
    }).catch(() => {
      const sample = initialServices.find((item) => item.slug === slug);
      if (!active) return;
      if (sample) setService(sample);
      else setNotFound(true);
    });
    return () => { active = false; };
  }, [slug]);

  if (notFound) return <SimplePage title="Service not found" intro="This service may have been removed or is not currently available." />;
  if (!service) return <SimplePage title="Loading service" intro="Please wait while we load the service details." />;
  return <main className="service-detail-page section">
    <Link className="service-back-link" to="/services">Back to all services</Link>
    {service.image && <img className="service-detail-image" src={new URL(service.image, api.defaults.baseURL || window.location.origin).href} alt={service.title} />}
    <span className="eyebrow">VARAM LIFE RESET / SERVICE</span>
    <h1>{service.title}</h1>
    <p className="service-detail-intro">{service.description}</p>
    {service.details ? <div className="service-detail-content">{service.details.split(/\n{2,}/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div> : <div className="service-detail-content"><p>For more information about this service and whether it may be right for you, please get in touch.</p></div>}
    <Link className="button button-dark" to="/contact">Enquire about this service <ArrowUpRight size={16}/></Link>
  </main>;
}
function SiteLayout(){return <><ScrollToTop/><Header/><Routes><Route path="/" element={<HomePage/>}/><Route path="/about" element={<AboutPage/>}/><Route path="/services" element={<Services/>}/><Route path="/services/:slug" element={<ServiceDetail/>}/><Route path="/approach" element={<ApproachPage/>}/><Route path="/contact" element={<ContactPage/>}/><Route path="/book" element={<Navigate to="/contact?tab=booking" replace/>}/><Route path="/admin/login" element={<AdminLogin/>}/><Route path="/admin/dashboard" element={<AdminDashboard/>}/><Route path="/admin/pages" element={<AdminPageBuilder/>}/><Route path="/admin/appointments" element={<AdminAppointments/>}/><Route path="/admin/about" element={<Navigate to="/admin/pages?page=about" replace/>}/><Route path="/admin/branding" element={<AdminBrandingEditor/>}/><Route path="/admin/contact" element={<AdminContactEditor/>}/><Route path="/admin/availability" element={<AdminScheduleEditor/>}/><Route path="*" element={<SimplePage title="Page not found" intro="The page you are looking for does not exist."/>}/></Routes><Footer/></>}
export default function App(){return <SiteSettingsProvider><SiteLayout/></SiteSettingsProvider>}
