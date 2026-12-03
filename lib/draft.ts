// Onboarding state kept in localStorage until sign-up claims it.
import type { Answers, Assessment } from "./quiz";
import type { QuestDraft } from "./templates";

const KEY = "forge66.onboarding.v1";

export interface OnboardingDraft {
  answers: Answers;
  assessment?: Assessment;
  quests?: QuestDraft[];
}

export function loadDraft(): OnboardingDraft | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as OnboardingDraft) : null;
  } catch {
    return null;
  }
}

export function saveDraft(d: OnboardingDraft) {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch {
    /* private mode: the flow still works within the page */
  }
}

export function clearDraft() {
  try {
    localStorage.removeItem(KEY);
  } catch {}
}
