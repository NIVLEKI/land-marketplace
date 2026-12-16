// Placeholder brand name. Rename once the owner picks one.
export const SITE_NAME = "LandLink Othaya";

export const formatKES = (n: number) => "KES " + n.toLocaleString("en-US");

export const titleLabels: Record<string, string> = {
  TITLE_DEED: "Title deed",
  LEASE: "Leasehold",
  ALLOTMENT_LETTER: "Allotment letter",
  OTHER: "Other",
};

export function formatSize(acres: number) {
  if (acres === 0.125) return "1/8 acre";
  if (acres === 0.25) return "1/4 acre";
  if (acres === 0.5) return "1/2 acre";
  return `${acres} ${acres === 1 ? "acre" : "acres"}`;
}
