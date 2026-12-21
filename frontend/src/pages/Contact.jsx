import { useEffect, useRef, useState } from "react";
import "@fontsource-variable/space-grotesk";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource/instrument-serif/400.css";
import "@fontsource/instrument-serif/400-italic.css";
import "./contact.css";
import Starfield from "./home/components/Starfield.jsx";
import { getPageContent, fallbackContent } from "../lib/content.js";

const contacts = [
  { name: "Aaroh Sinha", role: "President", phone: "+91 78980 40053" },
  { name: "Vedant Sharma", role: "Vice President", phone: "+91 86270 83330" },
];

const faqs = [
  [
    "What is Nexus?",
    "Nexus is a student-led developer and technology community where members learn by building real projects, collaborating across disciplines, and hosting hands-on sessions.",
  ],
  [
    "What do I get as a member?",
    "Members get access to practical workshops, mentorship from senior builders, collaborative project teams, open-source sprints, and priority invitations to club talks and hackathons.",
  ],
  [
    "What kinds of events does Nexus organise?",
    "Nexus organises a variety of activities, including workshops, technical events, competitions, interactive sessions, team activities and fun community events.",
  ],
  [
    "Can non-engineering students join?",
    "Absolutely! Nexus welcomes students from all academic backgrounds. We believe that diverse perspectives, creativity and teamwork make our community stronger.",
  ],
  [
    "How can I contribute?",
    "Send us a message using the form above or reach out through any listed channel. You can help build club web projects, run a workshop, design event assets, or mentor newcomers.",
  ],
];

const channels = [
  {
    label: "Instagram",
    href: "https://www.instagram.com/nexus_muj/",
  },
  {
    label: "LinkedIn",
    href: "https://www.linkedin.com/company/nexus-manipal-jaipur/home/",
  },
  {
    label: "Outlook",
    href: "mailto:nexus@muj.manipal.edu",
  },
  {
    label: "Email",
    href: "mailto:manipalnexus@gmail.com",
  },
];

export default function Contact() {
  const [sent, setSent] = useState(false);
  const [content, setContent] = useState(fallbackContent.contact);
  const heroRef = useRef(null);

  useEffect(() => {
    let active = true;
    async function refresh() {
      const result = await getPageContent("contact");
      if (active && result) setContent(result);
    }
    refresh();
    document.addEventListener("visibilitychange", refresh);
    const timer = import.meta.env.VITE_API_URL
      ? setInterval(refresh, 30000)
      : null;
    return () => {
      active = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);

  function handleSubmit(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const subject = `Nexus website message from ${data.get("name")}`;
    const domain = data.get("domain");
    const body = `Name: ${data.get("name")}\nEmail: ${data.get("email")}${domain ? `\nDomain: ${domain}` : ""}\n\n${data.get("message")}`;
    window.location.href = `mailto:nexus@muj.manipal.edu?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setSent(true);
  }

  return (
    <div className="contact-page">
      <section
        className="contact-hero"
        ref={heroRef}
        aria-labelledby="contact-title"
      >
        <Starfield hostRef={heroRef} density={0.8} />
        <div className="contact-hero-content">
          <p className="contact-kicker">
            <span>NX / 06</span> · NEXUS / MANIPAL UNIVERSITY JAIPUR
          </p>
          <h1 id="contact-title">
            {content.title?.trim() || fallbackContent.contact.title}
            <span>.</span>
          </h1>
          <p className="contact-lede">
            {content.description?.trim() || fallbackContent.contact.description}
          </p>
          <a className="contact-hero-link" href="#contact-team">
            Meet the team <span aria-hidden="true">↓</span>
          </a>
        </div>
      </section>

      <section
        className="contact-section"
        id="contact-team"
        aria-labelledby="team-title"
      >
        <div className="contact-section-head">
          <p className="contact-kicker">01 / THE PEOPLE</p>
          <h2 id="team-title">
            Our team<span>.</span>
          </h2>
        </div>
        <div className="contact-team-grid">
          {contacts.map((person, index) => (
            <article className="contact-person" key={person.name}>
              <div className="contact-avatar" aria-hidden="true">
                {person.name.charAt(0)}
              </div>
              <div className="contact-person-copy">
                <p className="contact-person-index">NX / 0{index + 1}</p>
                <h3>{person.name}</h3>
                <p className="contact-role">{person.role}</p>
                <a
                  className="contact-phone"
                  href={`tel:${person.phone.replaceAll(" ", "")}`}
                >
                  {person.phone}
                  <span aria-hidden="true"> ↗</span>
                </a>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="contact-section" aria-labelledby="message-title">
        <div className="contact-section-head">
          <p className="contact-kicker">02 / YOUR MESSAGE</p>
          <h2 id="message-title">
            Get in touch<span>.</span>
          </h2>
        </div>
        <form className="contact-form" onSubmit={handleSubmit}>
          <label>
            <span>Full name</span>
            <input
              name="name"
              type="text"
              placeholder="Your name"
              autoComplete="name"
              required
            />
          </label>
          <label>
            <span>Email</span>
            <input
              name="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              required
            />
          </label>
          <label>
            <span>
              Domain <span className="contact-optional">(optional)</span>
            </span>
            <input
              name="domain"
              type="text"
              placeholder="What domain are you interested in?"
              autoComplete="off"
            />
          </label>
          <label className="contact-message-field">
            <span>Message</span>
            <textarea
              name="message"
              placeholder="What would you like to talk about?"
              rows="5"
              required
            />
          </label>
          <button className="contact-submit" type="submit">
            {sent ? "Opening your email app…" : "Send message"}
            <span aria-hidden="true">↗</span>
          </button>
          <p className="contact-form-note">
            This opens your email app with the message ready to send.
          </p>
        </form>
      </section>

      <section
        className="contact-section contact-faq-section"
        aria-labelledby="faq-title"
      >
        <div className="contact-section-head">
          <p className="contact-kicker">03 / QUICK ANSWERS</p>
          <h2 id="faq-title">
            Frequently asked questions<span>.</span>
          </h2>
        </div>
        <div className="contact-faq-list">
          {faqs.map(([question, answer], index) => (
            <details className="contact-faq" key={question}>
              <summary>
                <span className="contact-faq-number">0{index + 1}</span>
                <span>{question}</span>
                <span className="contact-faq-toggle" aria-hidden="true">
                  +
                </span>
              </summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section
        className="contact-section contact-reach"
        aria-labelledby="reach-title"
      >
        <div className="contact-section-head">
          <p className="contact-kicker">04 / OPEN CHANNELS</p>
          <h2 id="reach-title">
            Find us elsewhere<span>.</span>
          </h2>
        </div>
        <nav className="contact-channels" aria-label="Contact channels">
          {channels.map((channel) => (
            <a
              className="contact-channel"
              href={channel.href}
              key={channel.label}
              target={channel.href.startsWith("https:") ? "_blank" : undefined}
              rel={channel.href.startsWith("https:") ? "noreferrer" : undefined}
            >
              {channel.label}
              <span aria-hidden="true"> ↗</span>
            </a>
          ))}
        </nav>
      </section>
    </div>
  );
}
