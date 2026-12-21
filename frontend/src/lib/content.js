import { editingEnabled, imageUrl, pageUrl } from "./api.js";
import amongUs from "../pages/home/assets/events/among-us.webp";
import sherlock from "../pages/home/assets/events/sherlock.webp";
import upsideDown from "../pages/home/assets/events/upside-down-banner.webp";

const people = (group, entries) =>
  entries.map(([name, role]) => [name, { role, group }]);
const finance = "Finance and Registration & Sponsorship and Curation";

const roster = [
  ...people("executive", [
    ["Aaroh Sinha", "President"],
    ["Vedant Mohan Sharma", "Vice President"],
    ["Renesh Balaji Lachireddy", "Technical Secretary"],
    ["Maulik Sharma", "General Secretary"],
    ["Eeshaan Singh", "Managing Director"],
    ["Shrikar Chennamsetty", "Events Director"],
    ["Saket Sharma", "Creative Director"],
    ["Rahul Kumawat", "Treasurer"],
  ]),
  ...people("core", [
    ["Tejas Narula", "TechOps Lead"],
    ["Kavyansh", "Finance Head"],
  ]),
  ...people("head", [
    ["Labya Chandrakar", "Events"],
    ["Aryan Tyagi", "Events"],
    ["Lakshita", "Events"],
    ["Reneeka Sharma", "Events"],
    ["Dishi", "Events"],
    ["Prachi", "Events"],
    ["Rashi", "Marketing"],
    ["Preksha Jain", finance],
    ["Aditya Sarkar", finance],
    ["Sarvagya Singh", "Operations & Logistics"],
    ["Devpriy", "Operations & Logistics"],
    ["Dhruv", "Operations & Logistics"],
    ["Ridhima Gupta", "Social Media"],
    ["Anwesha", "Graphic Design"],
    ["Kaustav Paul", "Web Development"],
    ["Shaaz Adil", "Web Development"],
    ["Kaustav", "Web Development"],
  ]),
];

/** Taken from @nexus_muj posts, like the Dispatch on the home page. */
const events = [
  [
    "Sherlock Holmes: A Tech Mystery",
    {
      starts_at: "2026-10-10T12:00+05:30",
      ends_at: "2026-10-10T18:00+05:30",
      venue: "AB1 lobby",
      summary:
        "Clues, codes and secrets. Teams followed a trail of technical puzzles to close the case. Part of TechIdeate ’26 × Nexus, with a ₹15,000 prize pool.",
    },
    sherlock,
  ],
  [
    "Among Us: Coded Chaos",
    {
      starts_at: "2026-10-09T12:00+05:30",
      ends_at: "2026-10-09T18:00+05:30",
      venue: "AB1 lobby",
      summary:
        "Deceive, discuss, decipher, survive. An afternoon of social deduction with code at its core. Part of TechIdeate ’26 × Nexus, with a ₹15,000 prize pool.",
    },
    amongUs,
  ],
  [
    "Into the Upside Down",
    {
      starts_at: "2026-08-08",
      venue: "AB1, ground floor",
      summary:
        "Our Stranger Things-inspired treasure hunt. Teams of one to four raced to crack codes and escape before the gate closed, for a ₹10,000 prize pool.",
    },
    upsideDown,
  ],
];

const collection = (entries) => ({
  items: entries.map(([text]) => text),
  details: entries.map(([, detail]) => detail),
  images: entries.map(([, , image]) => image ?? null),
});

/**
 * Copy shown until an editor publishes a page, and whenever the API cannot be
 * reached. The editor starts from it too, so nothing is typed twice.
 */
export const fallbackContent = {
  home: {
    title: "Nexus · Satellite & Space-Tech Club",
    description:
      "Nexus is the satellite and space-tech chapter of Manipal University Jaipur: a student crew exploring how things reach orbit, how they talk to the ground and what they see from up there.",
    items: [
      "TechIdeate ’26 × Nexus · Among Us: Coded Chaos & Sherlock Holmes: A Tech Mystery",
      "Into the Upside Down · our Stranger Things treasure hunt in AB1",
      "Meet our team heads · one team, one vision",
      "Follow @nexus_muj for event drops and recaps",
    ],
  },
  about: {
    title: "About Nexus",
    description:
      "We are the satellite and space-tech chapter of Manipal University Jaipur. We want space to feel less like something you watch and more like something you work on.",
    items: [
      "Run original events, from treasure hunts to code-driven mysteries",
      "Explore satellites, ground stations and the data they send back",
      "Meet students who like the same questions you do",
    ],
  },
  projects: {
    title: "Built to leave the ground",
    description:
      "What Nexus members design, code and test, from a first sketch to a finished build.",
    items: [],
  },
  events: {
    title: "Events",
    description:
      "Treasure hunts, tech mysteries, talks and workshops. See what is coming up and what you missed.",
    ...collection(events),
  },
  team: {
    title: "Meet the Team",
    description:
      "The students who plan the events, run the committees and keep Nexus in orbit.",
    ...collection(roster),
  },
  contact: {
    title: "Contact us",
    description:
      "Have a question, an idea, or want to build something together? We’d love to hear from you.",
    items: [],
  },
};

/** Descriptions seeded by the first migration, before anyone edits a page. */
const seeds = {
  home: "Welcome to Nexus, the space-tech community at Manipal University Jaipur.",
  about: "Learn about our club, community, and work in space technology.",
  projects: "Explore the projects and missions our members are working on.",
  events: "Find workshops, talks, and upcoming club events.",
  team: "Meet the people building and supporting the Nexus community.",
  contact: "Get in touch with the Nexus Space-Tech Club.",
};

/** Replace untouched database seeds with the club's own starting copy. */
export function withStarter(page, content) {
  const untouched =
    content.version === 1 ||
    (!content.items.length && content.description === seeds[page]);
  const base = { images: [], details: [], ...content };
  return untouched ? { ...base, ...fallbackContent[page] } : base;
}

/** One object per entry: its name, photo and typed details. */
export function entriesOf({ items, images = [], details = [] }) {
  return items.map((title, index) => ({
    ...details[index],
    title,
    image: imageUrl(images[index] ?? null),
    key: index,
  }));
}

export async function getPageContent(page) {
  if (!fallbackContent[page]) throw new Error(`Unknown page: ${page}`);
  if (!editingEnabled) return fallbackContent[page];

  try {
    const response = await fetch(pageUrl(page), { cache: "no-store" });
    if (!response.ok) return null;
    const content = await response.json();
    if (!Array.isArray(content.items)) return null;
    return withStarter(page, content);
  } catch {
    return null;
  }
}
