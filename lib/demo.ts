// Sample progress for the preview at /demo: Aayush's six quests, 18 days in, one missed day.
// Built with the same rules as the real app. Never used outside non-production deployments.
import {
  DAY_BONUS_XP, STREAK_BONUS_XP, addDays, bestStreak, completionRate, dayState, dayStreak, isScheduled, levelFor,
  localDate, questStreak, xpFor, type CheckinLite, type QuestLite,
} from "./game";
import { MY_QUESTS, MY_TIMEZONE } from "./plan";
import type { Stats } from "./data";

export const DEMO_DAY = 18;
const MISSED_DAY = 4;

export function demoData() {
  const today = localDate(MY_TIMEZONE);
  const start = addDays(today, -(DEMO_DAY - 1));
  const quests = MY_QUESTS.map((q, i) => ({ ...q, id: `demo-${i}` }));
  const lite: QuestLite[] = quests.map((q) => ({ id: q.id, days_of_week: q.days_of_week, created_date: start }));
  const checkins: CheckinLite[] = [];
  const attributes: Record<string, number> = { vitality: 0, clarity: 0, momentum: 0, calm: 0, connection: 0 };
  let xp = 0;
  let streak = 0;
  for (let n = 1; n < DEMO_DAY; n++) {
    const d = addDays(start, n - 1);
    const sched = quests.filter((q) => isScheduled(lite.find((l) => l.id === q.id)!, d, start));
    const doneQs = n === MISSED_DAY ? sched.slice(0, 2) : sched;
    for (const q of doneQs) {
      checkins.push({ quest_id: q.id, local_date: d, status: "done" });
      xp += xpFor(q.difficulty);
      attributes[q.attribute] += xpFor(q.difficulty);
    }
    if (doneQs.length === sched.length) {
      streak++;
      xp += DAY_BONUS_XP + (streak % 7 === 0 ? STREAK_BONUS_XP : 0);
    } else streak = 0;
  }
  // Two quests already done this morning, so the loop is mid-day.
  const todays = quests.filter((q) => isScheduled(lite.find((l) => l.id === q.id)!, today, start));
  todays.sort((a, b) => (a.remind_at ?? "99").localeCompare(b.remind_at ?? "99"));
  const doneToday = todays.slice(0, 2);
  for (const q of doneToday) {
    checkins.push({ quest_id: q.id, local_date: today, status: "done" });
    xp += xpFor(q.difficulty);
    attributes[q.attribute] += xpFor(q.difficulty);
  }

  const days = Array.from({ length: 66 }, (_, i) => addDays(start, i));
  const states = days.map((d) => dayState(d, today, lite, checkins, start));
  const stats: Stats = {
    today,
    total_xp: xp,
    level: levelFor(xp),
    day_streak: dayStreak(today, lite, checkins, start),
    freezes: 1,
    attributes,
    program: { id: "demo", start_date: start, length_days: 66, day: DEMO_DAY },
    today_status: "incomplete",
  };
  return {
    today,
    start,
    stats,
    quests,
    lite,
    checkins,
    days,
    states,
    todays: todays.map((q) => ({
      id: q.id,
      title: q.title,
      attribute: q.attribute,
      target_value: q.target_value,
      unit: q.unit,
      remind_at: q.remind_at || null,
      difficulty: q.difficulty,
      streak: questStreak(lite.find((l) => l.id === q.id)!, today, checkins, start),
    })),
    doneToday: doneToday.map((q) => q.id),
    best: bestStreak(today, lite, checkins, start),
    rates: quests.map((q) => ({
      id: q.id,
      title: q.title,
      rate: completionRate(lite.find((l) => l.id === q.id)!, today, checkins, start),
      streak: questStreak(lite.find((l) => l.id === q.id)!, today, checkins, start),
    })),
  };
}

/** The preview exists everywhere except the live app. */
export function demoAllowed(): boolean {
  return process.env.VERCEL_ENV !== "production";
}
