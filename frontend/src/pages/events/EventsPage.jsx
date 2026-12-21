import { usePageContent } from "../../lib/usePageContent.js";

/** Header and footer only. The page itself is issue #5. */
export default function EventsPage() {
  const { content } = usePageContent("events");
  return (
    <div className="nx-page-wait">
      <h1 className="nx-sr">{content.title}</h1>
    </div>
  );
}
