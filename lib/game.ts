// Pure game rules. The database RPCs apply the same numbers; keep them in sync.

export type Attribute = "vitality" | "clarity" | "momentum" | "calm" | "connection";
export type Difficulty = "easy" | "medium" | "hard";

export const ATTRIBUTES: { key: Attribute; label: string; blurb: string }[] = [
  { key: "vitality", label: "Vitality", blurb: "Body, sleep and energy" },
  { key: "clarity", label: "Clarity", blurb: "Learning and a quiet mind for thinking" },
  { key: "momentum", label: "Momentum", blurb: "Getting the important things done" },
  { key: "calm", label: "Calm", blurb: "Stress, rest and recovery" },
  { key: "connection", label: "Connection", blurb: "The people who matter to you" },
];

export const PROGRAM_DAYS = 66;
export const DAY_BONUS_XP = 25;
export const STREAK_BONUS_XP = 50;
export const MAX_FREEZES = 2;

export function xpFor(difficulty: Difficulty): number {
  return difficulty === "easy" ? 10 : difficulty === "hard" ? 35 : 20;
}

/** XP needed to reach a level: 25 * L * (L - 1). L2 = 50, L3 = 150, L4 = 300, L5 = 500. */
export function xpForLevel(level: number): number {
  return 25 * level * (level - 1);
}

export function levelFor(xp: number): number {
  const x = Math.max(0, xp);
  return Math.max(1, Math.floor((1 + Math.sqrt(1 + (4 * x) / 25)) / 2));
}

export function levelProgress(xp: number) {
  const level = levelFor(xp);
  const floor = xpForLevel(level);
  const next = xpForLevel(level + 1);
  return { level, into: xp - floor, span: next - floor, pct: Math.round(((xp - floor) / (next - floor)) * 100) };
}

/** The user's calendar date (YYYY-MM-DD) in their timezone. */
export function localDate(timezone: string, at: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(at);
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}

export function addDays(date: string, n: number): string {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function dayOfWeek(date: string): number {
  return new Date(date + "T00:00:00Z").getUTCDay();
}

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000);
}

export interface QuestLite {
  id: string;
  days_of_week: number[];
  created_date: string; // local date the quest was created
  archived_date?: string | null; // local date archived
}

export interface CheckinLite {
  quest_id: string;
  local_date: string;
  status: "done" | "partial" | "frozen" | "missed";
}

export function isScheduled(q: QuestLite, date: string, programStart: string): boolean {
  if (date < programStart || date < q.created_date) return false;
  if (q.archived_date && date >= q.archived_date) return false;
  return q.days_of_week.includes(dayOfWeek(date));
}

export type DayState = "complete" | "partial" | "missed" | "rest" | "future" | "frozen";

export function dayState(
  date: string,
  today: string,
  quests: QuestLite[],
  checkins: CheckinLite[],
  programStart: string
): DayState {
  if (date > today) return "future";
  const scheduled = quests.filter((q) => isScheduled(q, date, programStart));
  if (scheduled.length === 0) return "rest";
  const ok = checkins.filter(
    (c) => c.local_date === date && (c.status === "done" || c.status === "frozen") && scheduled.some((q) => q.id === c.quest_id)
  );
  if (ok.length >= scheduled.length) {
    return ok.every((c) => c.status === "frozen") ? "frozen" : "complete";
  }
  if (date === today) return ok.length > 0 ? "partial" : "rest";
  return ok.length > 0 ? "partial" : "missed";
}

/** Consecutive complete days ending today (or yesterday if today is not done yet). Rest days are skipped. */
export function dayStreak(today: string, quests: QuestLite[], checkins: CheckinLite[], programStart: string): number {
  let d = today;
  const s = dayState(d, today, quests, checkins, programStart);
  if (s !== "complete" && s !== "frozen") d = addDays(d, -1);
  let n = 0;
  for (let i = 0; i < 800 && d >= programStart; i++) {
    const st = dayState(d, today, quests, checkins, programStart);
    if (st === "complete" || st === "frozen") n++;
    else if (st === "missed" || st === "partial") break;
    d = addDays(d, -1);
  }
  return n;
}

export function bestStreak(today: string, quests: QuestLite[], checkins: CheckinLite[], programStart: string): number {
  let best = 0;
  let run = 0;
  for (let d = programStart; d <= today; d = addDays(d, 1)) {
    const st = dayState(d, today, quests, checkins, programStart);
    if (st === "complete" || st === "frozen") {
      run++;
      best = Math.max(best, run);
    } else if (st === "missed" || (st === "partial" && d !== today)) run = 0;
  }
  return best;
}

/** Per-quest streak: consecutive scheduled days the quest was done or frozen. */
export function questStreak(q: QuestLite, today: string, checkins: CheckinLite[], programStart: string): number {
  const done = new Set(
    checkins.filter((c) => c.quest_id === q.id && (c.status === "done" || c.status === "frozen")).map((c) => c.local_date)
  );
  let d = done.has(today) ? today : addDays(today, -1);
  let n = 0;
  for (let i = 0; i < 800 && d >= programStart; i++) {
    if (isScheduled(q, d, programStart)) {
      if (done.has(d)) n++;
      else break;
    }
    d = addDays(d, -1);
  }
  return n;
}

export function completionRate(q: QuestLite, today: string, checkins: CheckinLite[], programStart: string): number {
  let scheduled = 0;
  let done = 0;
  const doneSet = new Set(checkins.filter((c) => c.quest_id === q.id && c.status === "done").map((c) => c.local_date));
  for (let d = programStart; d <= today; d = addDays(d, 1)) {
    if (!isScheduled(q, d, programStart)) continue;
    if (d === today && !doneSet.has(d)) continue; // today isn't over
    scheduled++;
    if (doneSet.has(d)) done++;
  }
  return scheduled === 0 ? 0 : Math.round((done / scheduled) * 100);
}

/** Freezes: one per 7-day streak milestone, never more than MAX_FREEZES unused. */
export function freezeEarned(streak: number, unused: number, hardMode: boolean): boolean {
  return !hardMode && streak > 0 && streak % 7 === 0 && unused < MAX_FREEZES;
}
