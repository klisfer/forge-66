import type { Attribute, Difficulty } from "./game";

export interface QuestDraft {
  template_id?: string;
  title: string;
  attribute: Attribute;
  target_value: number;
  unit: string;
  days_of_week: number[];
  remind_at: string; // HH:MM or ""
  difficulty: Difficulty;
}

const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];

type T = Omit<QuestDraft, "remind_at" | "days_of_week"> & { template_id: string; days_of_week?: number[]; slot: "morning" | "midday" | "evening" };

export const TEMPLATES: T[] = [
  { template_id: "walk-steps", title: "Walk 6,000 steps", attribute: "vitality", target_value: 6000, unit: "steps", difficulty: "medium", slot: "evening" },
  { template_id: "move-20", title: "Move for 20 minutes", attribute: "vitality", target_value: 20, unit: "minutes", difficulty: "medium", slot: "morning" },
  { template_id: "water", title: "Drink 8 glasses of water", attribute: "vitality", target_value: 8, unit: "glasses", difficulty: "easy", slot: "midday" },
  { template_id: "lights-out", title: "Lights out by 11 PM", attribute: "vitality", target_value: 1, unit: "times", difficulty: "hard", slot: "evening" },
  { template_id: "read-10", title: "Read 10 pages", attribute: "clarity", target_value: 10, unit: "pages", difficulty: "easy", slot: "evening" },
  { template_id: "learn-15", title: "Learn something new for 15 minutes", attribute: "clarity", target_value: 15, unit: "minutes", difficulty: "medium", slot: "evening" },
  { template_id: "phone-free-morning", title: "No phone for the first 30 minutes", attribute: "clarity", target_value: 30, unit: "minutes", difficulty: "hard", slot: "morning" },
  { template_id: "plan-tomorrow", title: "Plan tomorrow in 5 minutes", attribute: "momentum", target_value: 5, unit: "minutes", difficulty: "easy", slot: "evening" },
  { template_id: "deep-work", title: "One 45-minute focus block", attribute: "momentum", target_value: 45, unit: "minutes", difficulty: "hard", days_of_week: WEEKDAYS, slot: "morning" },
  { template_id: "frog-first", title: "Do the hardest task first", attribute: "momentum", target_value: 1, unit: "times", difficulty: "medium", days_of_week: WEEKDAYS, slot: "morning" },
  { template_id: "breathe-5", title: "Sit and breathe for 5 minutes", attribute: "calm", target_value: 5, unit: "minutes", difficulty: "easy", slot: "morning" },
  { template_id: "three-lines", title: "Write three lines about your day", attribute: "calm", target_value: 3, unit: "lines", difficulty: "easy", slot: "evening" },
  { template_id: "screen-curfew", title: "Screens off an hour before bed", attribute: "calm", target_value: 60, unit: "minutes", difficulty: "hard", slot: "evening" },
  { template_id: "reach-out", title: "Message someone you care about", attribute: "connection", target_value: 1, unit: "times", difficulty: "easy", slot: "midday" },
  { template_id: "real-talk", title: "Have a 15-minute real conversation", attribute: "connection", target_value: 15, unit: "minutes", difficulty: "medium", slot: "evening" },
  { template_id: "thank-you", title: "Thank someone properly", attribute: "connection", target_value: 1, unit: "times", difficulty: "easy", slot: "midday" },
];

export const SLOT_TIMES: Record<string, Record<T["slot"], string>> = {
  morning: { morning: "07:30", midday: "12:30", evening: "19:30" },
  afternoon: { morning: "08:30", midday: "14:00", evening: "19:30" },
  evening: { morning: "09:00", midday: "13:00", evening: "20:00" },
};

export function toDraft(t: T, reminderPref = "morning"): QuestDraft {
  return {
    template_id: t.template_id,
    title: t.title,
    attribute: t.attribute,
    target_value: t.target_value,
    unit: t.unit,
    difficulty: t.difficulty,
    days_of_week: t.days_of_week ?? EVERY_DAY,
    remind_at: (SLOT_TIMES[reminderPref] ?? SLOT_TIMES.morning)[t.slot],
  };
}

export function templatesFor(attribute: Attribute) {
  return TEMPLATES.filter((t) => t.attribute === attribute);
}
