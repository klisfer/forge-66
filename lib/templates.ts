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
