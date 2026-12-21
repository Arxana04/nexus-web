import { Access, Login, request } from "./Access.jsx";
import { teamRows } from "./team/members.js";
import PhotoEntries from "./PhotoEntries.jsx";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { pageUrl } from "../lib/api.js";
import "./Admin.css";

const sections = {
  home: "Home",
  about: "About Us",
  team: "Team",
  events: "Events",
  projects: "Projects",
  contact: "Contact",
};

export default function Admin() {
  const [slug, select] = useState("home");
  const [token, setToken] = useState("");
  const [user, login] = useState(null);
  if (!user) return <Login onLogin={login} />;
  const local = user.role === "local";
  const allowed =
    user.role === "editor" ? user.sections : Object.keys(sections);
  const selected =
    allowed.includes(slug) || (slug === "access" && user.role === "super_admin")
      ? slug
      : allowed[0];
  async function logout() {
    try {
      await request("logout", user.token, {});
    } catch {
      window.alert(
        "Server logout failed. The session will expire automatically.",
      );
    }
    window.google?.accounts.id.disableAutoSelect();
    login(null);
    select("home");
  }
  return (
    <main className="editor">
      <header>
        <strong>Nexus / MUJ</strong>
        {!local && (
          <>
            <span>
              {user.email} · {user.role.replace("_", " ")}
            </span>
            <button onClick={logout}>Sign out</button>
          </>
        )}
        {selected !== "access" && (
          <Link
            to={selected === "home" ? "/" : "/" + selected}
            target="_blank"
            rel="noreferrer"
          >
            View public page ↗
          </Link>
        )}
      </header>
      <p className="eyebrow">Club administration</p>
      <h1>
        {selected === "access"
          ? "Team and activity"
          : user.role === "viewer"
            ? "Page preview"
            : "Page editor"}
      </h1>
      <div className="workspace">
        <nav aria-label="Choose page">
          {Object.entries({
            ...sections,
            ...(user.role === "super_admin" ? { access: "Access & logs" } : {}),
          })
            .filter(([key]) => key === "access" || allowed.includes(key))
            .map(([key, name]) => (
              <button
                key={key}
                aria-pressed={key === selected}
                onClick={() => select(key)}
              >
                {name}
              </button>
            ))}
        </nav>
        {selected === "access" ? (
          <Access token={user.token} sections={sections} />
        ) : (
          <Editor
            key={selected}
            slug={selected}
            token={local ? token : user.token}
            setToken={local ? setToken : null}
            readonly={user.role === "viewer"}
          />
        )}
      </div>
    </main>
  );
}

function Editor({ slug, token, setToken, readonly }) {
  const [page, setPage] = useState(null);
  const [message, report] = useState("");
  const [saving, setSaving] = useState(false);
  const [rows, setRows] = useState([]);
  const [processing, setProcessing] = useState(false);
  const url = pageUrl(slug);
  const supportsPhotos =
    ["team", "events", "projects"].includes(slug) &&
    Array.isArray(page?.images);
  const load = useCallback(
    (data) => {
      const entries = data.items.map((text, index) => ({
        key: index,
        text,
        photo: data.images?.[index] ?? null,
      }));
      setRows(slug === "team" ? teamRows(entries) : entries);
      setPage(data);
    },
    [slug],
  );
  useEffect(() => {
    const controller = new AbortController();
    fetch(url, { signal: controller.signal, cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error();
        return response.json();
      })
      .then(load)
      .catch(() => {
        if (!controller.signal.aborted)
          report("Cannot load content. Check the API and reload.");
      });
    return () => controller.abort();
  }, [url, load]);

  async function publish(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const data = {
      title: values.get("title"),
      description: values.get("description"),
      images: supportsPhotos ? rows.map((row) => row.photo) : undefined,
      items: supportsPhotos
        ? rows.map((row) => row.text.trim())
        : values
            .get("items")
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean),
      version: page.version,
    };
    setSaving(true);
    report("");
    try {
      const response = await fetch(url, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + token.trim(),
        },
        body: JSON.stringify(data),
      });
      if (!response.ok) {
        report(
          {
            401: setToken
              ? "Check your editor token."
              : "Session ended. Sign out and sign in again.",
            403: "You cannot edit this page.",
            409: "Another editor saved first. Copy your changes and reload.",
            413: "Too much image data. Publish fewer photos at a time.",
            422: "Check names, formats and entry limits.",
            503: "Editing is disabled on the server.",
          }[response.status] || "Could not publish. Try again.",
        );
        return;
      }
      load(await response.json());
      report("Published to " + sections[slug] + ".");
    } catch {
      report("Connection lost. Check the public page before retrying.");
    } finally {
      setSaving(false);
    }
  }

  if (!page) return <p role="status">{message || "Loading…"}</p>;
  return (
    <form onSubmit={publish} onChange={() => report("")}>
      <fieldset disabled={readonly || saving || processing}>
        <legend>
          {sections[slug]} · Revision {page.version}
        </legend>
        <label>
          Title
          <input
            name="title"
            defaultValue={page.title}
            required
            maxLength={120}
          />
        </label>
        <label>
          Description
          <textarea
            name="description"
            rows={4}
            defaultValue={page.description}
            required
            maxLength={3000}
          />
        </label>
        {supportsPhotos ? (
          <PhotoEntries
            rows={rows}
            update={(next) => {
              setRows(next);
              report("");
            }}
            busy={setProcessing}
          />
        ) : (
          <label>
            Entries
            <span>
              One per line, up to 100 entries of 500 characters each. Remove a
              line to delete an entry.
            </span>
            <textarea
              name="items"
              rows={6}
              defaultValue={page.items.join("\n")}
            />
          </label>
        )}
        {setToken && (
          <label>
            Editor token
            <input
              type="password"
              autoComplete="off"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
          </label>
        )}
        {!readonly && (
          <>
            <span>
              Publishing updates the live page immediately. Switching pages
              discards unsaved edits.
            </span>
            <footer>
              <button type="submit">
                {processing
                  ? "Preparing image…"
                  : saving
                    ? "Publishing…"
                    : "Publish changes"}
              </button>
              {setToken && (
                <button type="button" onClick={() => setToken("")}>
                  Clear token
                </button>
              )}
            </footer>
          </>
        )}
      </fieldset>
      <p role="status">{message}</p>
    </form>
  );
}
