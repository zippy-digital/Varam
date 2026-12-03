import contactFormDefaults from "./contactFormDefaults";

const siteSettingsDefaults = {
  brand: {
    name: "Varam",
    tagline: "life reset",
    logoImage: "",
    logoAlt: "Varam lotus flower",
  },
  navigation: {
    links: [
      { label: "Home", path: "/" },
      { label: "About", path: "/about" },
      { label: "Services", path: "/services" },
      { label: "My Approach", path: "/approach" },
      { label: "Contact", path: "/contact" },
    ],
    ctaLabel: "Book a Session",
    ctaPath: "/book",
  },
  contactForm: contactFormDefaults,
};

export default siteSettingsDefaults;
