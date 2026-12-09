const ARABIC_MONTHS = [
  "يناير",
  "فبراير",
  "مارس",
  "أبريل",
  "مايو",
  "يونيو",
  "يوليو",
  "أغسطس",
  "سبتمبر",
  "أكتوبر",
  "نوفمبر",
  "ديسمبر",
];

const ARABIC_DIGITS = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];

export function toArabicDigits(input: number | string): string {
  return String(input).replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)] ?? d);
}

export function formatArabicDate(isoDate: string): string {
  if (!isoDate) return "";
  const parsed = new Date(isoDate.length === 10 ? `${isoDate}T00:00:00Z` : isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  const day = toArabicDigits(parsed.getUTCDate());
  const month = ARABIC_MONTHS[parsed.getUTCMonth()] ?? "";
  const year = toArabicDigits(parsed.getUTCFullYear());
  return `${day} ${month} ${year}`;
}

export function extractDateParts(isoDate: string): {
  day: string;
  monthYear: string;
} {
  const parsed = new Date(isoDate.length === 10 ? `${isoDate}T00:00:00Z` : isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return { day: "٠١", monthYear: isoDate };
  }
  const dayNum = parsed.getUTCDate();
  const day = toArabicDigits(dayNum < 10 ? `0${dayNum}` : `${dayNum}`);
  const month = ARABIC_MONTHS[parsed.getUTCMonth()] ?? "";
  const year = toArabicDigits(parsed.getUTCFullYear());
  return { day, monthYear: `${month} ${year}` };
}

export function slugifyArabicOrLatin(input: string): string {
  const cleaned = input
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[^\p{L}\p{N}\s-]+/gu, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return cleaned || `entry-${Date.now()}`;
}

export function estimateReadingMinutes(html: string): number {
  const text = html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
  const words = text ? text.split(" ").length : 0;
  return Math.max(2, Math.ceil(words / 180));
}
