import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";
import siteSettingsDefaults from "../data/siteSettingsDefaults";

const SiteSettingsContext = createContext(null);

export function SiteSettingsProvider({ children }) {
  const [settings, setSettings] = useState(siteSettingsDefaults);

  useEffect(() => {
    let active = true;
    api.get("/site-settings").then(({ data }) => {
      if (active && data) setSettings(data);
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  return <SiteSettingsContext.Provider value={{ settings, setSettings }}>
    {children}
  </SiteSettingsContext.Provider>;
}

export function useSiteSettings() {
  const context = useContext(SiteSettingsContext);
  if (!context) throw new Error("useSiteSettings must be used within SiteSettingsProvider");
  return context;
}
