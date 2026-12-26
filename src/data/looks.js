// The REELIX looks (same ids as REELIX/config/looks.json). Used for labels, filters and badges.
export const LOOKS = {
  painted: { name: "Realistic painting", short: "Painting", dim: "2D" },
  cartoon: { name: "Cartoon", short: "Cartoon", dim: "2D" },
  aimotion: { name: "AI motion", short: "AI motion", dim: "3D" },
  toy3d: { name: "Lego world", short: "Lego", dim: "3D" },
  chalkboard: { name: "Chalkboard", short: "Chalkboard", dim: "Diagrams" },
  doodle: { name: "Doodle history", short: "Doodle", dim: "2D" },   // chronicle videos (20 Dec 2026)
  puppet2d: { name: "Puppet 2D", short: "Puppet 2D", dim: "2D" },   // Ramayana / Mahabharata stories (22 Dec 2026)
};

export const lookName = (id) => LOOKS[id]?.short || id || "Unknown";
export const lookDim = (id) => LOOKS[id]?.dim || "";

export const STYLES = {
  explainer: "Explainer",
  animated: "Animated",
  chronicle: "History chronicle",
  epic: "Epic story",
};
export const styleName = (id) => STYLES[id] || id || "";

// One-line meaning of each style, shown in the look tree.
export const STYLE_NOTES = {
  explainer: "teach a thing",
  animated: "tell a story",
  chronicle: "the history of one place (a Short: one moment of it)",
  epic: "a story from the Ramayana or Mahabharata; you approve the script",
};
