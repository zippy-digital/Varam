import { useEffect, useState } from "react";
import api from "../services/api";
import pageBuilderDefaults from "../data/pageBuilderDefaults";

export function copySections(sections) {
  return JSON.parse(JSON.stringify(sections));
}

export function useBuilderSections(pageKey) {
  const [sections, setSections] = useState(() => copySections(pageBuilderDefaults[pageKey]));

  useEffect(() => {
    let active = true;
    api.get(`/pages/${pageKey}`).then(({ data }) => {
      if (active && Array.isArray(data?.sections)) setSections(data.sections);
    }).catch(() => {});
    return () => { active = false; };
  }, [pageKey]);

  return [sections, setSections];
}
