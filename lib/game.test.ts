import { describe, expect, it } from "vitest";
import {
  addDays, bestStreak, completionRate, dayState, dayStreak, freezeEarned, levelFor, levelProgress,
  localDate, questStreak, xpFor, xpForLevel, type CheckinLite, type QuestLite,
} from "./game";

const daily = (id: string, created = "2026-12-01"): QuestLite => ({ id, days_of_week: [0, 1, 2, 3, 4, 5, 6], created_date: created });
const done = (quest_id: string, local_date: string): CheckinLite => ({ quest_id, local_date, status: "done" });

describe("levels", () => {
  it("matches the SQL curve", () => {
    expect(levelFor(0)).toBe(1);
    expect(levelFor(49)).toBe(1);
    expect(levelFor(50)).toBe(2);
    expect(levelFor(149)).toBe(2);
    expect(levelFor(150)).toBe(3);
    expect(levelFor(500)).toBe(5);
    expect(levelFor(-30)).toBe(1);
    for (let l = 1; l < 40; l++) expect(levelFor(xpForLevel(l))).toBe(l);
  });
  it("reports progress inside a level", () => {
    expect(levelProgress(100)).toMatchObject({ level: 2, into: 50, span: 100, pct: 50 });
  });
  it("gives XP by difficulty", () => {
    expect([xpFor("easy"), xpFor("medium"), xpFor("hard")]).toEqual([10, 20, 35]);
  });
});

describe("local dates", () => {
  it("closes the right day in different timezones", () => {
    const at = new Date("2026-12-03T20:00:00Z"); // 01:30 Dec 4 in Bangalore, 15:00 Dec 3 in New York
    expect(localDate("Asia/Kolkata", at)).toBe("2026-12-04");
    expect(localDate("America/New_York", at)).toBe("2026-12-03");
  });
  it("adds days across month ends", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });
});

describe("streaks", () => {
  const start = "2026-12-01";
  const q = [daily("a"), daily("b")];

  it("counts complete days and today only once done", () => {
    const c = [done("a", "2026-12-01"), done("b", "2026-12-01"), done("a", "2026-12-02"), done("b", "2026-12-02"), done("a", "2026-12-03")];
    expect(dayStreak("2026-12-03", q, c, start)).toBe(2);
    expect(dayStreak("2026-12-03", q, [...c, done("b", "2026-12-03")], start)).toBe(3);
  });

  it("breaks on a missed day and survives a frozen one", () => {
    const c = [done("a", "2026-12-01"), done("b", "2026-12-01"), done("a", "2026-12-03"), done("b", "2026-12-03")];
    expect(dayStreak("2026-12-03", q, c, start)).toBe(1);
    const frozen: CheckinLite[] = [
      ...c,
      { quest_id: "a", local_date: "2026-12-02", status: "frozen" },
      { quest_id: "b", local_date: "2026-12-02", status: "frozen" },
    ];
    expect(dayStreak("2026-12-03", q, frozen, start)).toBe(3);
    expect(dayState("2026-12-02", "2026-12-03", q, frozen, start)).toBe("frozen");
  });

  it("skips rest days with nothing scheduled", () => {
    const weekdaysOnly: QuestLite[] = [{ id: "w", days_of_week: [1, 2, 3, 4, 5], created_date: "2026-11-30" }];
    // 2026-12-04 Fri, 05 Sat, 06 Sun, 07 Mon
    const c = [done("w", "2026-12-04"), done("w", "2026-12-07")];
    expect(dayStreak("2026-12-07", weekdaysOnly, c, "2026-12-04")).toBe(2);
  });

  it("tracks best streak and per-quest streaks", () => {
    const c = ["01", "02", "03", "05", "06"].flatMap((d) => [done("a", `2026-12-${d}`), done("b", `2026-12-${d}`)]);
    expect(bestStreak("2026-12-06", q, c, start)).toBe(3);
    expect(questStreak(q[0], "2026-12-06", c, start)).toBe(2);
    expect(completionRate(q[0], "2026-12-06", c, start)).toBe(83);
  });

  it("ignores quests before they were created", () => {
    const late = [daily("a"), daily("c", "2026-12-03")];
    const c = [done("a", "2026-12-01"), done("a", "2026-12-02"), done("a", "2026-12-03"), done("c", "2026-12-03")];
    expect(dayStreak("2026-12-03", late, c, start)).toBe(3);
  });
});

describe("freezes", () => {
  it("earns one per 7-day milestone up to two, never in hard mode", () => {
    expect(freezeEarned(7, 0, false)).toBe(true);
    expect(freezeEarned(14, 1, false)).toBe(true);
    expect(freezeEarned(21, 2, false)).toBe(false);
    expect(freezeEarned(6, 0, false)).toBe(false);
    expect(freezeEarned(7, 0, true)).toBe(false);
  });
});

import { heatFor, zoneIndex, zoneProgress, rankFor, earnedAchievements } from "./game";

describe("forge heat", () => {
  it("starts cold and only climbs with full days", () => {
    expect(heatFor(0)).toBe(20);
    expect(heatFor(66)).toBe(20 + 66 * 21);
  });
  it("moves through six zones of 11 days", () => {
    expect(zoneIndex(0)).toBe(0);
    expect(zoneIndex(10)).toBe(0);
    expect(zoneIndex(11)).toBe(1);
    expect(zoneIndex(55)).toBe(5);
    expect(zoneProgress(16)).toMatchObject({ index: 1, daysLeft: 6 });
  });
  it("names ranks and awards achievements", () => {
    expect(rankFor(1)).toBe("Apprentice");
    expect(rankFor(99)).toBe("Forge master");
    const got = earnedAchievements({ totalXp: 10, fullDays: 12, bestStreak: 7 });
    expect([...got].sort()).toEqual(["day", "first", "red", "three", "week"]);
  });
});
