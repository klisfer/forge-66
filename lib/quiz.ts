import { ATTRIBUTES, type Attribute } from "./game";
import { TEMPLATES, toDraft, templatesFor, type QuestDraft } from "./templates";

export interface Option {
  label: string;
  value: string;
  scores?: Partial<Record<Attribute, number>>; // 1 (needs work) to 5 (strong)
}
export interface Question {
  id: string;
  prompt: string;
  options: Option[];
}

export const QUESTIONS: Question[] = [
  {
    id: "focus",
    prompt: "What do you most want these 66 days to change?",
    options: [
      { label: "More energy and a fitter body", value: "vitality" },
      { label: "A clearer head and steady learning", value: "clarity" },
      { label: "Getting the important things done", value: "momentum" },
      { label: "Less stress, better rest", value: "calm" },
      { label: "Closer ties with people I care about", value: "connection" },
    ],
  },
  {
    id: "movement",
    prompt: "How many days a week do you move for 20 minutes or more?",
    options: [
      { label: "0 to 1", value: "low", scores: { vitality: 1 } },
      { label: "2 to 3", value: "mid", scores: { vitality: 3 } },
      { label: "4 or more", value: "high", scores: { vitality: 5 } },
    ],
  },
  {
    id: "sleep",
    prompt: "How do you sleep most nights?",
    options: [
      { label: "Badly, or not enough", value: "low", scores: { vitality: 1, calm: 2 } },
      { label: "It's okay", value: "mid", scores: { vitality: 3, calm: 3 } },
      { label: "Well and on time", value: "high", scores: { vitality: 5, calm: 4 } },
    ],
  },
  {
    id: "stress",
    prompt: "How often does stress take over your day?",
    options: [
      { label: "Most days", value: "low", scores: { calm: 1 } },
      { label: "Now and then", value: "mid", scores: { calm: 3 } },
      { label: "Rarely", value: "high", scores: { calm: 5 } },
    ],
  },
  {
    id: "learning",
    prompt: "When did you last finish a book or a course?",
    options: [
      { label: "I can't remember", value: "low", scores: { clarity: 1 } },
      { label: "In the last few months", value: "mid", scores: { clarity: 3 } },
      { label: "This month", value: "high", scores: { clarity: 5 } },
    ],
  },
  {
    id: "phone",
    prompt: "How long are you on your phone outside work?",
    options: [
      { label: "4 hours or more", value: "low", scores: { clarity: 1, momentum: 2 } },
      { label: "2 to 4 hours", value: "mid", scores: { clarity: 3, momentum: 3 } },
      { label: "Under 2 hours", value: "high", scores: { clarity: 5, momentum: 4 } },
    ],
  },
  {
    id: "todo",
    prompt: "What happens to your to-do list?",
    options: [
      { label: "It keeps growing", value: "low", scores: { momentum: 1 } },
      { label: "I get through the urgent bits", value: "mid", scores: { momentum: 3 } },
      { label: "I clear what matters most days", value: "high", scores: { momentum: 5 } },
    ],
  },
  {
    id: "stick",
    prompt: "When you start a new habit, how long does it usually last?",
    options: [
      { label: "A few days", value: "low", scores: { momentum: 1, calm: 3 } },
      { label: "A couple of weeks", value: "mid", scores: { momentum: 3 } },
      { label: "Months", value: "high", scores: { momentum: 5 } },
    ],
  },
  {
    id: "people",
    prompt: "How often do you have a proper talk with friends or family?",
    options: [
      { label: "Rarely", value: "low", scores: { connection: 1 } },
      { label: "Every week or so", value: "mid", scores: { connection: 3 } },
      { label: "Most days", value: "high", scores: { connection: 5 } },
    ],
  },
  {
    id: "time",
    prompt: "How much time can you give this each day?",
    options: [
      { label: "About 15 minutes", value: "15" },
      { label: "About 30 minutes", value: "30" },
      { label: "An hour or more", value: "60" },
    ],
  },
  {
    id: "reminders",
    prompt: "When should I nudge you?",
    options: [
      { label: "Mornings work best", value: "morning" },
      { label: "Spread through the day", value: "afternoon" },
      { label: "Later in the day", value: "evening" },
    ],
  },
];

export const CLASSES: Record<Attribute, { name: string; line: string }> = {
  vitality: { name: "Pathfinder", line: "You build strength by showing up in your body first." },
  clarity: { name: "Lorekeeper", line: "You grow by learning and making room to think." },
  momentum: { name: "Forgehand", line: "You turn effort into finished work, one strike at a time." },
  calm: { name: "Stillwater", line: "Your power is a steady mind that doesn't get rushed." },
  connection: { name: "Hearthkeeper", line: "You get stronger by tending the people around you." },
};

export type Answers = Record<string, string>;

export interface Assessment {
  focus: Attribute;
  attributes: Record<Attribute, number>; // 1-5
  strengths: Attribute[];
  blindSpots: Attribute[];
  className: string;
  classLine: string;
  questCount: number;
  reminderPref: string;
}

export function assess(answers: Answers): Assessment {
  const sums: Record<string, number[]> = {};
  for (const q of QUESTIONS) {
    const opt = q.options.find((o) => o.value === answers[q.id]);
    for (const [k, v] of Object.entries(opt?.scores ?? {})) (sums[k] ??= []).push(v!);
  }
  const attributes = Object.fromEntries(
    ATTRIBUTES.map(({ key }) => {
      const s = sums[key];
      return [key, s && s.length ? Math.round((s.reduce((a, b) => a + b, 0) / s.length) * 10) / 10 : 3];
    })
  ) as Record<Attribute, number>;
  const focus = (ATTRIBUTES.some((a) => a.key === answers.focus) ? answers.focus : "momentum") as Attribute;
  const order = ATTRIBUTES.map((a) => a.key).sort((a, b) => attributes[b] - attributes[a]);
  const strengths = order.slice(0, 2);
  const blindSpots = order.slice(-2).reverse();
  const cls = CLASSES[focus];
  const questCount = answers.time === "60" ? 5 : answers.time === "30" ? 4 : 3;
  return { focus, attributes, strengths, blindSpots, className: cls.name, classLine: cls.line, questCount, reminderPref: answers.reminders ?? "morning" };
}

/** Pick starting quests: two for the focus area, then one for each blind spot, then fill. */
export function suggestQuests(a: Assessment): QuestDraft[] {
  const picked: QuestDraft[] = [];
  const add = (attr: Attribute, n: number) => {
    const easyFirst = [...templatesFor(attr)].sort((x, y) => rank(x.difficulty) - rank(y.difficulty));
    for (const t of easyFirst) {
      if (n <= 0 || picked.length >= a.questCount) break;
      if (picked.some((p) => p.template_id === t.template_id)) continue;
      picked.push(toDraft(t, a.reminderPref));
      n--;
    }
  };
  add(a.focus, 2);
  for (const b of a.blindSpots) if (b !== a.focus) add(b, 1);
  for (const t of TEMPLATES) {
    if (picked.length >= a.questCount) break;
    if (!picked.some((p) => p.template_id === t.template_id) && t.difficulty !== "hard") picked.push(toDraft(t, a.reminderPref));
  }
  return picked.slice(0, a.questCount);
}

function rank(d: string) {
  return d === "easy" ? 0 : d === "medium" ? 1 : 2;
}
