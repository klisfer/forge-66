import type { QuestDraft } from "./templates";

/**
 * Aayush's quests, created automatically the first time he opens the app.
 * Edit this list to change the starting plan. Quests can also be added or edited in the app.
 * days_of_week: 0 = Sunday … 6 = Saturday. remind_at: "HH:MM" in his time zone, or "" for no reminder.
 */
export const MY_TIMEZONE = "Asia/Kolkata";

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];

// Starter set until the real list is baked in.
export const MY_QUESTS: QuestDraft[] = [
  { title: "Move for 20 minutes", attribute: "vitality", target_value: 20, unit: "minutes", days_of_week: EVERY_DAY, remind_at: "07:30", difficulty: "medium" },
  { title: "Read 10 pages", attribute: "clarity", target_value: 10, unit: "pages", days_of_week: EVERY_DAY, remind_at: "21:00", difficulty: "easy" },
  { title: "One 45-minute focus block", attribute: "momentum", target_value: 45, unit: "minutes", days_of_week: [1, 2, 3, 4, 5], remind_at: "10:00", difficulty: "hard" },
  { title: "Sit and breathe for 5 minutes", attribute: "calm", target_value: 5, unit: "minutes", days_of_week: EVERY_DAY, remind_at: "08:00", difficulty: "easy" },
];
