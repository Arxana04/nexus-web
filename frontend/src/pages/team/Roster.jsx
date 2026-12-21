import { Instruments, Trajectories } from "./decorations/Instruments.jsx";
import { useEffect, useRef, useState } from "react";
import LogoMatrix from "../home/components/LogoMatrix.jsx";
import "./roster.css";

import { groups, heads, stockPhoto } from "./members.js";
import { imageUrl } from "../../lib/api.js";
function Portrait({ src, started }) {
  const slot = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) =>
      setVisible(entry.isIntersecting),
    );
    observer.observe(slot.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="member-photo">
      <div ref={slot} className="member-art">
        {started && <img src={src} alt="" />}
        {started && visible && (
          <LogoMatrix
            hostRef={slot}
            slotRef={slot}
            src={src}
            aspect={1}
            cols={36}
            portrait
          />
        )}
      </div>
      <svg viewBox="0 0 300 350" aria-hidden="true">
        <path d="M54 17H17V54 M246 17H283V54 M17 296V333H54 M246 333H283V296" />
      </svg>
    </div>
  );
}

function Cards({ members, photos }) {
  const list = useRef(null);
  const [started, setStarted] = useState(() => new Set());
  useEffect(() => {
    const timers = new Set();
    const observer = new IntersectionObserver((entries) => {
      let delay = 0;
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        const timer = setTimeout(() => {
          timers.delete(timer);
          setStarted((previous) =>
            new Set(previous).add(target.dataset.member),
          );
        }, delay);
        timers.add(timer);
        if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
          delay += 150;
      }
    });
    for (const card of list.current.children) observer.observe(card);
    return () => {
      observer.disconnect();
      timers.forEach(clearTimeout);
    };
  }, []);
  return (
    <ul ref={list}>
      {members.map(([name, role, photo]) => (
        <li key={name} data-member={name}>
          <Portrait
            started={started.has(name)}
            src={imageUrl(photos.get(name)) || stockPhoto(photo)}
          />
          <h3>{name}</h3>
          <div className="member-role">
            <span>{role}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}
export default function Roster({ photos }) {
  const executives = groups[0][1];
  return (
    <div className="roster">
      <Trajectories />
      <section className="command panel">
        <Instruments variant="command" />
        <div className="division">
          <h2>
            Command <br />
            Division
          </h2>
          <p>
            The executive leadership steering Nexus towards innovation, research
            and real-world impact.
          </p>
          <small>
            NX // MUJ
            <br />
            26.8432° N<br />
            75.5649° E
          </small>
        </div>
        <Cards members={executives.slice(0, 2)} photos={photos} />
      </section>
      {groups.map(([group, members], i) => (
        <section className="personnel" key={group}>
          <Instruments variant={i ? "core" : "executive"} />
          <h2>
            {i ? "Core" : "Executive"} Personnel{" "}
            <small>Nexus {i ? "Core" : "Executive"} Board</small>
          </h2>
          <Cards photos={photos} members={i ? members : members.slice(2)} />
        </section>
      ))}
      <section className="personnel team-heads">
        <Instruments variant="heads" />
        <h2>Team Heads</h2>
        <Cards photos={photos} members={heads} />
      </section>
    </div>
  );
}
