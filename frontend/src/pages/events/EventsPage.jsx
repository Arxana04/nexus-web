import { useEffect, useRef, useState } from "react";
import "./events.css";
import JumpLink from "../../components/JumpLink.jsx";
import PageHero, { SectionHead } from "../../components/PageHero.jsx";
import { entriesOf } from "../../lib/content.js";
import {
  calendarUrl,
  dateLabel,
  dayLabel,
  sortEvents,
  timeLabel,
} from "../../lib/events.js";
import { usePageContent } from "../../lib/usePageContent.js";
import auroraLimb from "../home/assets/eo/aurora-limb.webp";
import { links } from "../home/data.js";

const plural = (count, word) => count + " " + word + (count === 1 ? "" : "s");

/** Moves events between Upcoming and Past without a reload. */
function useNow() {
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function Countdown({ start }) {
  const cells = useRef(null);
  useEffect(() => {
    const tick = () => {
      const left = Math.max(0, Math.floor((start - Date.now()) / 1000));
      const values = [
        Math.floor(left / 86400),
        Math.floor(left / 3600) % 24,
        Math.floor(left / 60) % 60,
        left % 60,
      ];
      values.forEach((value, i) => {
        const text = String(value).padStart(2, "0");
        const cell = cells.current?.children[i].firstChild;
        if (cell && cell.textContent !== text) cell.textContent = text;
      });
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [start]);
  return (
    <div className="nx-count" ref={cells} aria-hidden="true">
      {["Days", "Hours", "Min", "Sec"].map((unit) => (
        <p key={unit}>
          <b>00</b>
          <span className="nx-mono">{unit}</span>
        </p>
      ))}
    </div>
  );
}

/** Shows the whole poster, with a blurred copy filling the frame behind it. */
function Poster({ src }) {
  return (
    <span className="nx-poster">
      <img src={src} alt="" loading="lazy" />
      <img src={src} alt="" loading="lazy" />
    </span>
  );
}

function Facts({ event }) {
  const time = timeLabel(event);
  return (
    <dl className="nx-ev-facts">
      <div>
        <dt className="nx-mono">Date</dt>
        <dd>{dateLabel(event)}</dd>
      </div>
      {time && (
        <div>
          <dt className="nx-mono">Time</dt>
          <dd>{time}</dd>
        </div>
      )}
      {event.venue && (
        <div>
          <dt className="nx-mono">Venue</dt>
          <dd>{event.venue}</dd>
        </div>
      )}
    </dl>
  );
}

function Register({ event, small }) {
  if (!event.registration_url) return null;
  return (
    <a
      className={"nx-btn" + (small ? " nx-btn-small" : "")}
      href={event.registration_url}
      target="_blank"
      rel="noreferrer"
      aria-label={"Register for " + event.title}
    >
      Register <span aria-hidden="true">→</span>
    </a>
  );
}

function CalendarLink({ event }) {
  return (
    <a
      className="nx-link"
      href={calendarUrl(event)}
      target="_blank"
      rel="noreferrer"
      aria-label={"Add " + event.title + " to Google Calendar"}
    >
      Add to calendar <span aria-hidden="true">↗</span>
    </a>
  );
}

function NextEvent({ event, now }) {
  const live = event.span.start <= now;
  return (
    <article className="nx-next" data-reveal>
      {event.image && (
        <figure className="nx-next-media">
          <Poster src={event.image} />
        </figure>
      )}
      <div className="nx-next-body">
        <p className="nx-next-state nx-mono">
          <i className={live ? "is-live" : undefined} aria-hidden="true" />
          {live ? "Happening now" : "Next event"}
        </p>
        <h3>{event.title}</h3>
        {event.summary && <p className="nx-next-text">{event.summary}</p>}
        <Facts event={event} />
        {!live && <Countdown start={event.span.start} />}
        <div className="nx-actions nx-next-actions">
          <Register event={event} />
          <CalendarLink event={event} />
        </div>
      </div>
    </article>
  );
}

function UpcomingRow({ event }) {
  return (
    <li className="nx-ev-row" data-reveal>
      <p className="nx-ev-day nx-mono">{dayLabel(event.span.start)}</p>
      <div>
        <h3>{event.title}</h3>
        {event.summary && <p>{event.summary}</p>}
        <p className="nx-ev-meta nx-mono">
          {[timeLabel(event), event.venue].filter(Boolean).join(" · ")}
        </p>
      </div>
      {event.image && <img src={event.image} alt="" loading="lazy" />}
      <div className="nx-ev-links">
        <Register event={event} small />
        <CalendarLink event={event} />
      </div>
    </li>
  );
}

function LogCard({ event, index }) {
  return (
    <li
      className="nx-log-card"
      data-reveal
      style={{ "--d": (index % 3) * 90 + "ms" }}
    >
      <figure>
        {event.image ? (
          <Poster src={event.image} />
        ) : (
          <span className="nx-log-blank" aria-hidden="true">
            {event.title.charAt(0)}
          </span>
        )}
      </figure>
      <p className="nx-mono">{dateLabel(event) || "Date not listed"}</p>
      <h3>{event.title}</h3>
      {event.summary && <p className="nx-log-text">{event.summary}</p>}
      {event.venue && <p className="nx-log-venue nx-mono">{event.venue}</p>}
    </li>
  );
}

export default function EventsPage() {
  const { content, ready } = usePageContent("events");
  const now = useNow();
  const { upcoming, past, undated } = sortEvents(entriesOf(content), now);
  const log = [...past, ...undated];
  const [next, ...later] = upcoming;
  const latest = past[0];

  return (
    <>
      <PageHero
        page="events"
        label="Workshops · Talks · Hunts"
        title={content.title}
        description={content.description}
        readout={[
          "Flight schedule",
          ready
            ? `${upcoming.length} upcoming · ${log.length} logged`
            : "Checking…",
        ]}
        photo={auroraLimb}
        credit="Aurora over the limb · NASA · ISS Expedition 58"
      >
        <JumpLink className="nx-btn" to="upcoming">
          What’s next <span aria-hidden="true">→</span>
        </JumpLink>
        {log.length > 0 && (
          <JumpLink className="nx-btn nx-btn-ghost" to="log">
            Past events
          </JumpLink>
        )}
      </PageHero>

      <section
        className="nx-section nx-ev-upcoming"
        id="upcoming"
        aria-labelledby="upcoming-title"
        aria-busy={!ready}
      >
        <div className="nx-wrap">
          <SectionHead
            id="upcoming-title"
            index="01"
            label="On the pad"
            title="Upcoming"
          >
            <p className="nx-lede" data-reveal>
              Every date and time here is Jaipur time, wherever you open this
              page.
            </p>
          </SectionHead>
          {!ready ? (
            <div className="nx-ev-wait" role="status">
              <span className="nx-sr">Loading events…</span>
            </div>
          ) : next ? (
            <>
              <NextEvent key={next.key} event={next} now={now} />
              {later.length > 0 && (
                <ul className="nx-ev-list">
                  {later.map((event) => (
                    <UpcomingRow key={event.key} event={event} />
                  ))}
                </ul>
              )}
            </>
          ) : (
            <div className="nx-empty">
              <p className="nx-mono">Pad is clear</p>
              <h3>The next launch date is not public yet.</h3>
              <p>
                {latest
                  ? `Our last event was ${latest.title}. New ones are announced on Instagram and Discord first.`
                  : "New events are announced on Instagram and Discord first."}
              </p>
              <div className="nx-actions">
                <a
                  className="nx-btn"
                  href={links.instagram}
                  target="_blank"
                  rel="noreferrer"
                >
                  Follow @nexus_muj <span aria-hidden="true">→</span>
                </a>
                <a
                  className="nx-btn nx-btn-ghost"
                  href={links.discord}
                  target="_blank"
                  rel="noreferrer"
                >
                  Join the Discord
                </a>
              </div>
            </div>
          )}
        </div>
      </section>

      {ready && log.length > 0 && (
        <section
          className="nx-section nx-log"
          id="log"
          aria-labelledby="log-title"
        >
          <div className="nx-wrap">
            <SectionHead
              id="log-title"
              index="02"
              label="Mission log"
              title="Past events"
            >
              <p className="nx-lede" data-reveal>
                {plural(log.length, "event")} on record, latest first.
              </p>
            </SectionHead>
            <ul className="nx-log-grid">
              {log.map((event, index) => (
                <LogCard key={event.key} event={event} index={index} />
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
