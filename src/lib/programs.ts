export const DISCIPLINES = ["Kickboxing", "Boxing", "Wrestling", "Jiu-Jitsu", "Kudo", "Karate", "MMA"] as const;
export const PERSONAL_TRAINING = "Personal Training" as const;
export const INQUIRY_PROGRAMS = [...DISCIPLINES, PERSONAL_TRAINING] as const;
export type InquiryProgram = (typeof INQUIRY_PROGRAMS)[number];

export const PT_TIMINGS = ["Morning", "Afternoon", "Evening"] as const;
export const PT_GOALS = ["Fitness", "Strength", "Self-defence", "Competition prep", "Other"] as const;
export const CLASS_LEVELS = ["Kids", "Adults", "All levels"] as const;

export const programCards = [
  { name: "Kickboxing", number: "01", level: "All levels", note: "Strike with precision. Move with purpose.", mark: "KB" },
  { name: "Boxing", number: "02", level: "Beginner friendly", note: "Build sharp hands and lasting confidence.", mark: "BX" },
  { name: "Wrestling", number: "03", level: "All levels", note: "Master balance, pressure, and control.", mark: "WR" },
  { name: "Jiu-Jitsu", number: "04", level: "Fundamentals → advanced", note: "Technique creates opportunity.", mark: "JJ" },
  { name: "Kudo", number: "05", level: "All levels", note: "A complete martial arts practice.", mark: "KD" },
  { name: "Karate", number: "06", level: "Kids & adults", note: "Respect. Discipline. A stronger you.", mark: "KT" },
  { name: "MMA", number: "07", level: "All levels", note: "Striking, grappling and ground work, all in one.", mark: "MM" },
] as const;

export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

/** "18:30:00" -> "6:30 PM" */
export function formatTime12(value: string) {
  const [h = "0", m = "0"] = value.split(":");
  const hours = Number(h);
  const suffix = hours >= 12 ? "PM" : "AM";
  const display = hours % 12 === 0 ? 12 : hours % 12;
  return `${display}:${m.padStart(2, "0")} ${suffix}`;
}

export function timeToMinutes(value: string) {
  const [h = "0", m = "0"] = value.split(":");
  return Number(h) * 60 + Number(m);
}

/** Current date/time in India Standard Time, independent of the device clock's zone. */
export function nowInIndia(date: Date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23", weekday: "long",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  const weekday = get("weekday");
  return {
    isoDate: `${get("year")}-${get("month")}-${get("day")}`,
    dayOfWeek: DAYS.indexOf(weekday as (typeof DAYS)[number]) + 1,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

export type TimetableSlot = { id: string; day_of_week: number; start_time: string; end_time: string; program: string };

/** Next upcoming slot from "now" (IST), wrapping around the week. Cancelled-today slots are skipped. */
export function findNextSlot<T extends TimetableSlot>(slots: T[], now: { dayOfWeek: number; minutes: number }, cancelledToday: Set<string> = new Set()) {
  if (!slots.length) return null;
  let best: { slot: T; distance: number } | null = null;
  for (const slot of slots) {
    let dayDiff = (slot.day_of_week - now.dayOfWeek + 7) % 7;
    const start = timeToMinutes(slot.start_time);
    if (dayDiff === 0 && (start < now.minutes || cancelledToday.has(slot.id))) dayDiff = 7;
    const distance = dayDiff * 1440 + start - (dayDiff === 0 ? now.minutes : 0);
    if (!best || distance < best.distance) best = { slot, distance };
  }
  return best?.slot ?? null;
}
