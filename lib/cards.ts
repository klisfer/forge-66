// One card a day, five categories. Original copy.
export const CARD_CATEGORIES = ["Grit", "Rest", "Focus", "Kindness", "Craft"] as const;

const CARDS: { category: (typeof CARD_CATEGORIES)[number]; text: string }[] = [
  { category: "Grit", text: "You don't need to feel ready. You need to start small and start today." },
  { category: "Grit", text: "A bad day done badly still counts. Showing up is the rep." },
  { category: "Grit", text: "The streak isn't the point. The person you become keeping it is." },
  { category: "Grit", text: "Make it so small you can't say no. Then do one more." },
  { category: "Grit", text: "Day 1 and day 60 feel the same in the moment. Only one of them has 59 days behind it." },
  { category: "Rest", text: "Rest is part of the work, not a break from it." },
  { category: "Rest", text: "Missing one day doesn't undo a habit. Missing the next one starts a new one." },
  { category: "Rest", text: "Tired is information, not a verdict. Shrink the quest, keep the habit." },
  { category: "Rest", text: "Sleep is the quest that makes every other quest easier." },
  { category: "Rest", text: "An early night tonight is a gift to tomorrow's you." },
  { category: "Focus", text: "One thing, done fully, beats five things half-touched." },
  { category: "Focus", text: "Your phone can wait twenty minutes. Your goal has waited long enough." },
  { category: "Focus", text: "Decide the night before. Mornings are for doing, not deciding." },
  { category: "Focus", text: "If it matters, give it a time and a place." },
  { category: "Focus", text: "Attention is the currency. Spend it where you'd want to be paid back." },
  { category: "Kindness", text: "Talk to yourself like you'd talk to a friend on day 12." },
  { category: "Kindness", text: "Send the message you've been meaning to send." },
  { category: "Kindness", text: "Progress, not proof. You don't owe anyone a perfect run." },
  { category: "Kindness", text: "Celebrate the small win out loud. It trains the brain to want another." },
  { category: "Kindness", text: "Someone near you is on their own day 1. Be gentle." },
  { category: "Craft", text: "Habits are built like anything else: repeat, adjust, repeat." },
  { category: "Craft", text: "Make the good choice the easy choice. Set it out the night before." },
  { category: "Craft", text: "Track it, and it gets better. Ignore it, and it drifts." },
  { category: "Craft", text: "Stack the new habit on an old one: after coffee, before the shower." },
  { category: "Craft", text: "Every check today is a vote for who you're becoming." },
];

export function cardFor(date: string) {
  const n = Math.floor(Date.parse(date + "T00:00:00Z") / 86400000);
  return CARDS[((n % CARDS.length) + CARDS.length) % CARDS.length];
}
