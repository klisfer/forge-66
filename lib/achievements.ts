export interface AchievementInput {
  checkins: number;
  completeDays: number;
  dayStreak: number;
  bestStreak: number;
  level: number;
  totalXp: number;
  freezesEarned: number;
  attributes: Record<string, number>;
  programDay: number;
  hardMode: boolean;
  questsCreated: number;
}

export const ACHIEVEMENTS: { code: string; title: string; detail: string; test: (s: AchievementInput) => boolean }[] = [
  { code: "first-spark", title: "First spark", detail: "Check off your first quest", test: (s) => s.checkins >= 1 },
  { code: "full-day", title: "Full day", detail: "Finish every quest in a day", test: (s) => s.completeDays >= 1 },
  { code: "streak-3", title: "Warming up", detail: "3-day streak", test: (s) => s.bestStreak >= 3 },
  { code: "streak-7", title: "First week", detail: "7-day streak", test: (s) => s.bestStreak >= 7 },
  { code: "streak-14", title: "Fortnight", detail: "14-day streak", test: (s) => s.bestStreak >= 14 },
  { code: "streak-21", title: "Three weeks", detail: "21-day streak", test: (s) => s.bestStreak >= 21 },
  { code: "streak-30", title: "A month strong", detail: "30-day streak", test: (s) => s.bestStreak >= 30 },
  { code: "streak-66", title: "Forged", detail: "66-day streak", test: (s) => s.bestStreak >= 66 },
  { code: "day-33", title: "Halfway", detail: "Reach day 33 of your program", test: (s) => s.programDay >= 33 },
  { code: "day-66", title: "The full 66", detail: "Reach day 66", test: (s) => s.programDay >= 66 },
  { code: "level-3", title: "Apprentice", detail: "Reach level 3", test: (s) => s.level >= 3 },
  { code: "level-5", title: "Journeyman", detail: "Reach level 5", test: (s) => s.level >= 5 },
  { code: "level-10", title: "Master smith", detail: "Reach level 10", test: (s) => s.level >= 10 },
  { code: "xp-1000", title: "A thousand sparks", detail: "Earn 1,000 XP", test: (s) => s.totalXp >= 1000 },
  { code: "checkins-50", title: "Fifty strikes", detail: "50 check-ins", test: (s) => s.checkins >= 50 },
  { code: "checkins-200", title: "Two hundred strikes", detail: "200 check-ins", test: (s) => s.checkins >= 200 },
  { code: "freeze", title: "Insurance", detail: "Earn a streak freeze", test: (s) => s.freezesEarned >= 1 },
  { code: "balanced", title: "Well rounded", detail: "100 XP in every attribute", test: (s) => ["vitality", "clarity", "momentum", "calm", "connection"].every((a) => (s.attributes[a] ?? 0) >= 100) },
  { code: "hard-mode", title: "No safety net", detail: "Turn on hard mode", test: (s) => s.hardMode },
  { code: "builder", title: "Architect", detail: "Shape your plan with 5 quests", test: (s) => s.questsCreated >= 5 },
];
