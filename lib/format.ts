// Placeholder brand name. Rename once the owner picks one.
export const SITE_NAME = "LandLink"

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

export const KENYA_COUNTIES: string[] = [
  "Baringo", "Bomet", "Bungoma", "Busia", "Elgeyo-Marakwet", "Embu", "Garissa",
  "Homa Bay", "Isiolo", "Kajiado", "Kakamega", "Kericho", "Kiambu", "Kilifi",
  "Kirinyaga", "Kisii", "Kisumu", "Kitui", "Kwale", "Laikipia", "Lamu",
  "Machakos", "Makueni", "Mandera", "Marsabit", "Meru", "Migori", "Mombasa",
  "Murang'a", "Nairobi", "Nakuru", "Nandi", "Narok", "Nyamira", "Nyandarua",
  "Nyeri", "Samburu", "Siaya", "Taita-Taveta", "Tana River", "Tharaka-Nithi",
  "Trans Nzoia", "Turkana", "Uasin Gishu", "Vihiga", "Wajir", "West Pokot",
];

export const PRICE_OPTIONS = [
  { value: "500000", label: "KES 500,000" },
  { value: "1000000", label: "KES 1,000,000" },
  { value: "2000000", label: "KES 2,000,000" },
  { value: "5000000", label: "KES 5,000,000" },
  { value: "10000000", label: "KES 10,000,000" },
  { value: "20000000", label: "KES 20,000,000" },
  { value: "50000000", label: "KES 50,000,000" },
];

export const SIZE_OPTIONS = [
  { value: "0.125", label: "1/8 acre" },
  { value: "0.25", label: "1/4 acre" },
  { value: "0.5", label: "1/2 acre" },
  { value: "1", label: "1 acre" },
  { value: "2", label: "2 acres" },
  { value: "5", label: "5 acres" },
  { value: "10", label: "10 acres" },
];

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price, low to high" },
  { value: "price_desc", label: "Price, high to low" },
  { value: "size_desc", label: "Largest first" },
];