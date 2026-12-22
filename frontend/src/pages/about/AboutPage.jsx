import { usePageContent } from "../../lib/usePageContent.js";

/** Header and footer only. The page itself is issue #3. */
export default function AboutPage() {
  const { content } = usePageContent("about");
  return (
    <div className="nx-page-wait">
      <h1 className="nx-sr">{content.title}</h1>
    </div>
  );
}
