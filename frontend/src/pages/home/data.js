import artemisLaunch from "./assets/orbit/artemis-launch.webp";
import cleanroom from "./assets/orbit/cleanroom.webp";
import cosmicCliffs from "./assets/orbit/cosmic-cliffs.webp";
import dsnMadridNight from "./assets/orbit/dsn-madrid-night.webp";
import marcoCubesats from "./assets/orbit/marco-cubesats.webp";
import solarArray from "./assets/orbit/solar-array.webp";
import amongUs from "./assets/events/among-us.webp";
import designAThon from "./assets/events/design-a-thon.webp";
import sherlock from "./assets/events/sherlock.webp";
import techideate from "./assets/events/techideate.webp";
import upsideDown from "./assets/events/upside-down-banner.webp";

/** Manipal University Jaipur campus, used by the hero readout and the globe. */
export const MUJ = { lat: 26.8432, lon: 75.5649, label: "MUJ · Jaipur" };

export const links = {
  instagram: "https://www.instagram.com/nexus_muj/",
  linkedin: "https://www.linkedin.com/company/nexus-manipal-jaipur/home/",
  discord: "https://discord.gg/wuuAewDnq8",
};

/**
 * Pages that exist in the router today. Gallery and Blogs are planned by the
 * team: add them here once their routes land so the menu never links to a
 * page that redirects home.
 */
export const pages = [
  { to: "/", label: "Home", end: true },
  { to: "/about", label: "About Us" },
  { to: "/team", label: "Team" },
  { to: "/events", label: "Events" },
  { to: "/projects", label: "Projects" },
  { to: "/contact", label: "Contact Us" },
];

/** Areas the club explores. Copy for the club to confirm or refine. */
export const tracks = [
  {
    title: "Satellite Systems",
    text: "How small satellites are put together: structure, power, attitude control and the trade-offs of building at CubeSat scale.",
    tags: ["CubeSats", "Subsystems", "Design"],
    image: marcoCubesats,
  },
  {
    title: "Ground Stations & Comms",
    text: "Antennas, radio links and orbital passes. How a signal leaves orbit and lands on a dish on the ground.",
    tags: ["RF", "Tracking", "Telemetry"],
    image: dsnMadridNight,
  },
  {
    title: "Earth Observation",
    text: "Reading the planet from above. Imagery, remote sensing and the data that satellites send back every day.",
    tags: ["Imagery", "Remote sensing", "Data"],
    image: solarArray,
  },
  {
    title: "Launch & Propulsion",
    text: "What it takes to reach orbit and stay there: rockets, trajectories and the physics behind every launch window.",
    tags: ["Rocketry", "Orbits", "Physics"],
    image: artemisLaunch,
  },
  {
    title: "Astronomy & Deep Space",
    text: "Telescopes, nebulae and the science beyond Earth orbit, from the Moon to the far edge of the infrared sky.",
    tags: ["Astronomy", "Exploration", "Science"],
    image: cosmicCliffs,
  },
  {
    title: "Code & Embedded",
    text: "Flight software, simulations and the electronics that run them. Where computer science meets hardware.",
    tags: ["Software", "Electronics", "Simulation"],
    image: cleanroom,
  },
];

export const contrasts = [
  ["Read about satellites", "Open one up, subsystem by subsystem"],
  ["Watch launches online", "Learn to track passes and read telemetry"],
  ["Solve for x", "Solve for orbit"],
  ["Study on your own", "Build with a crew that shares the obsession"],
];

/** Taken from @nexus_muj posts. Dates are 2026. */
export const dispatch = {
  lead: {
    kicker: "A Nexus original event",
    title: "Into the Upside Down",
    date: "8 August 2026",
    body: "Something strange took over AB1. Lights flickered, clues were hidden and teams of one to four raced to crack codes and escape before the gate closed, in Nexus’ Stranger Things-inspired treasure hunt.",
    facts: [
      ["Venue", "AB1, ground floor"],
      ["Teams", "1–4 members"],
      ["Prize pool", "₹10,000"],
    ],
    image: upsideDown,
    imageAlt: "Road to Into the Upside Down, a Nexus original event banner",
  },
  stories: [
    {
      kicker: "TechIdeate ’26 × Nexus · 9 Oct",
      title: "Among Us: Coded Chaos",
      body: "Deceive, discuss, decipher, survive. A full afternoon of social deduction with code at its core, from 12 PM to 6 PM in the AB1 lobby.",
      meta: "Prize pool ₹15,000",
      image: amongUs,
      imageAlt: "Among Us: Coded Chaos event poster",
    },
    {
      kicker: "TechIdeate ’26 × Nexus · 10 Oct",
      title: "Sherlock Holmes: A Tech Mystery",
      body: "Clues, codes and secrets. Teams followed a trail of technical puzzles to close the case, again in the AB1 lobby.",
      meta: "Prize pool ₹15,000",
      image: sherlock,
      imageAlt: "Sherlock Holmes: A Tech Mystery event poster",
    },
  ],
  extra: {
    kicker: "Nexus × LearnIT · 7 Feb 2026",
    title: "Design-A-Thon",
    body: "A design contest by Nexus and LearnIT, powered by Unstop, with a ₹1 lakh prize pool.",
    image: designAThon,
    imageAlt:
      "Design-A-Thon banner: powered by Unstop, prize pool 1 lakh, 7 February 2026",
  },
  wire: [
    ["Dec", "That’s a wrap on the treasure hunt. Something bigger is waiting."],
    ["Nov", "Case closed. Mystery solved. Memories unlocked."],
    ["Oct", "Two days, one insane experience: TechIdeate ’26 × Nexus."],
    ["Aug", "One team. One vision. Meet our team heads."],
  ],
  feature: techideate,
};

export const clubFile = [
  ["Established", "December 2020"],
  ["Department", "Computer Science & Engineering"],
  ["Type", "Departmental · Technical"],
  ["Faculty coordinator", "Dr Bali Devi"],
  ["Membership", "₹250"],
];
