import Roster from "./team/Roster.jsx";
import "./team/intro.css";
import { teamRows } from "./team/members.js";
import { PageBody, usePageContent } from "../components/ContentPage.jsx";

export default function Team() {
  const content = usePageContent("team");
  if (!content) return <p className="page-status">Loading…</p>;
  const rows = teamRows(
    content.items.map((text, i) => ({ text, photo: content.images?.[i] })),
  );
  const extra = rows.filter((row) => !row.role);
  const photos = new Map(
    rows.filter((row) => row.role).map((row) => [row.text.trim(), row.photo]),
  );
  return (
    <>
      <PageBody
        page="team"
        content={{
          ...content,
          items: extra.map((row) => row.text),
          images: extra.map((row) => row.photo),
        }}
      />
      <Roster photos={photos} />
    </>
  );
}
