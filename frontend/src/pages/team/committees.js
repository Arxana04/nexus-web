/**
 * The nine committees. `x` and `y` place each satellite in the constellation and
 * `look` is the neighbour the camera faces. `heads` matches the role an editor
 * gives a team head.
 */
export const committees = [
  {
    name: "Events",
    x: 50,
    y: 306,
    look: 8,
    heads: /event/i,
    description:
      "Plans workshops, talks and stargazing sessions, coordinates volunteers and guides participants through each activity.",
  },
  {
    name: "Projects & Research",
    x: 243,
    y: 195,
    look: 3,
    heads: /project|research/i,
    description:
      "Turns questions about space and technology into experiments, builds prototypes and shares the findings with the club.",
  },
  {
    name: "Social Media",
    x: 204,
    y: 140,
    look: 1,
    heads: /social/i,
    description:
      "Shares project updates, event highlights and the stories of the people behind Nexus on the club’s social channels.",
  },
  {
    name: "Marketing",
    x: 313,
    y: 137,
    look: 4,
    heads: /marketing/i,
    description:
      "Plans campus campaigns and reaches students who might enjoy an upcoming workshop, talk or observing night.",
  },
  {
    name: "Finance & Registrations",
    x: 320,
    y: 80,
    look: 5,
    heads: /finance|registration/i,
    description:
      "Prepares event budgets, tracks expenses and manages registrations and check-in lists.",
  },
  {
    name: "Logistics",
    x: 343,
    y: 39,
    look: 3,
    heads: /logistics|operations/i,
    description:
      "Arranges venues and equipment, sets up activity spaces and makes sure each team has what it needs on event day.",
  },
  {
    name: "Graphic Design",
    x: 371,
    y: 318,
    look: 1,
    heads: /design/i,
    description:
      "Creates the posters, social graphics and illustrations that explain space science and give Nexus events their look.",
  },
  {
    name: "Sponsorships & Curations",
    x: 191,
    y: 265,
    look: 1,
    heads: /sponsor|curation/i,
    description:
      "Connects with potential sponsors and helps select speakers, topics and collaborations for club programmes.",
  },
  {
    name: "Web Development",
    x: 126,
    y: 301,
    look: 7,
    heads: /web/i,
    description:
      "Builds and maintains this website, from the interactive visuals to event pages that work on every device.",
  },
];

/** Lines of the constellation, as pairs of positions in the list above. */
export const links = [
  [0, 8],
  [8, 7],
  [7, 1],
  [1, 3],
  [3, 4],
  [4, 5],
  [2, 1],
  [1, 6],
];

export const code = (i) => "NX-" + String(i + 1).padStart(2, "0");
