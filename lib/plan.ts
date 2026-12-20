import type { QuestDraft } from "./templates";

/**
 * Aayush's quests, created automatically the first time he opens the app.
 * Edit this list to change the starting plan. Quests can also be added or edited in the app.
 * days_of_week: 0 = Sunday … 6 = Saturday. remind_at: "HH:MM" in his time zone, or "" for no reminder.
 */
export const MY_TIMEZONE = "Asia/Kolkata";

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];

// Aayush's quests (Dec 20), modelled on Life Reset's typical quests: workout, phone-free mornings,
// focus, reading, meditation or journaling, and a screen cut-off.
const MON_TO_SAT = [1, 2, 3, 4, 5, 6];

export const MY_QUESTS: QuestDraft[] = [
  { title: "Move for 30 minutes (workout or brisk walk)", attribute: "vitality", target_value: 30, unit: "minutes", days_of_week: EVERY_DAY, remind_at: "07:00", difficulty: "medium" },
  { title: "No phone for the first 30 minutes after waking", attribute: "momentum", target_value: 30, unit: "minutes", days_of_week: EVERY_DAY, remind_at: "06:45", difficulty: "easy" },
  { title: "Deep work on a side project, phone away", attribute: "momentum", target_value: 45, unit: "minutes", days_of_week: MON_TO_SAT, remind_at: "20:00", difficulty: "hard" },
  { title: "Read 10 pages", attribute: "clarity", target_value: 10, unit: "pages", days_of_week: EVERY_DAY, remind_at: "22:00", difficulty: "easy" },
  { title: "Meditate or journal for 5 minutes", attribute: "calm", target_value: 5, unit: "minutes", days_of_week: EVERY_DAY, remind_at: "22:30", difficulty: "easy" },
  { title: "Screens off by 11:30 PM (no scrolling or games after)", attribute: "vitality", target_value: 1, unit: "times", days_of_week: EVERY_DAY, remind_at: "23:15", difficulty: "medium" },
];
