import { useEffect, useState } from "react";
import { getPageContent } from "../lib/content.js";

export default function ContentPage({ page }) {
  const [content, setContent] = useState(null);

  useEffect(() => {
    let active = true;

    getPageContent(page).then((result) => {
      if (active) setContent(result);
    });

    return () => {
      active = false;
    };
  }, [page]);

  if (!content) return <p className="page-status">Loading…</p>;

  return (
    <section className="page">
      <p className="eyebrow">Nexus Space-Tech Club</p>
      <h1>{content.title}</h1>
      <p className="page-intro">{content.description}</p>
      {content.items.length > 0 && (
        <ul className="content-list">
          {content.items.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
