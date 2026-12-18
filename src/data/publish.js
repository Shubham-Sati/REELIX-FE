// Where a video can be marked as published (server/publish.js accepts the same ids), and the Published filter of the lists.
export const PLATFORMS = [
  { value: "youtube", label: "YouTube" },
  { value: "instagram", label: "Instagram" },
  { value: "facebook", label: "Facebook" },
];
export const platformNames = (ids = []) => ids.map((id) => PLATFORMS.find((p) => p.value === id)?.label || id).join(", ");
export const PUBLISHED_OPTIONS = [
  { value: "all", label: "All" },
  { value: "no", label: "Not published" },
  { value: "yes", label: "Published" },
];
