/** Rules of the three arcade games, kept free of any UI so they can be tested. */

export type QuizQuestion = {
  q: string;
  options: readonly [string, string, string, string];
  /** Index of the right answer, or "all" when every answer is right. */
  correct: number | "all";
  roast: string;
};

export const QUIZ: readonly QuizQuestion[] = [
  {
    q: "Where did this film begin?",
    options: ["Outreach School", "KIMS", "PES University", "Udupi"],
    correct: 0,
    roast: "we were literally classmates, Archu.",
  },
  {
    q: "Why didn't I ask you out in class 10?",
    options: [
      "I was busy studying",
      "your best friend said you were committed",
      "I didn't like you",
      "I forgot",
    ],
    correct: 1,
    roast: "wrong. it was misinformation. tragic.",
  },
  {
    q: "What did I take in PU?",
    options: ["PCMC", "PCMB", "Commerce", "Arts"],
    correct: 0,
    roast: "PCMB was you, Bujji.",
  },
  {
    q: "Where did we actually talk back in school?",
    options: ["Snapchat", "in person", "letters", "Instagram DMs"],
    correct: 0,
    roast: "in person? me? never.",
  },
  {
    q: "Who texted first in July 2026?",
    options: ["Abhiroop, out of nowhere", "Archana", "a mutual friend", "autocorrect"],
    correct: 0,
    roast: "it was me. and it was the best text I ever sent.",
  },
  {
    q: "What's my favourite nickname for you?",
    options: ["Archu", "Bangaram", "Bujji", "all of them"],
    correct: 3,
    roast: "trick question. it's all of them.",
  },
  {
    q: "How much do I love you?",
    options: [
      "\u201ca lot\u201d",
      "\u201ctoo much\u201d",
      "\u201cmore than you love me\u201d",
      "\u201cinfinity\u201d",
    ],
    correct: "all",
    roast: "",
  },
];

export const ALL_CORRECT_LINE = "all correct. there was never a wrong answer to this one.";

export const isCorrect = (question: QuizQuestion, index: number) =>
  question.correct === "all" || question.correct === index;

export function quizVerdict(score: number): string {
  if (score >= 7) return "you know us better than we do.";
  if (score >= 4) return "decent. we'll study together.";
  return "we need more dates. clearly.";
}

/** Tooth Rush: what falls, what it is worth, and how often it appears. */
export const CATCHES = {
  molar: { points: 1, weight: 46 },
  heart: { points: 3, weight: 15 },
  token: { points: 5, weight: 7 },
  candy: { points: -2, weight: 20 },
  viva: { points: -3, weight: 12 },
} as const;
export type CatchType = keyof typeof CATCHES;
export const CATCH_TYPES = Object.keys(CATCHES) as CatchType[];
export const ROUND_SECONDS = 45;

/** Consecutive good catches multiply the points: x2 from the 4th, x3 from the 8th. */
export const comboMultiplier = (streak: number) => (streak >= 8 ? 3 : streak >= 4 ? 2 : 1);

export function applyCatch(type: CatchType, score: number, streak: number) {
  const points = CATCHES[type].points;
  if (points < 0) return { score: Math.max(0, score + points), streak: 0, gained: points };
  const next = streak + 1;
  const gained = points * comboMultiplier(next);
  return { score: score + gained, streak: next, gained };
}

export function rankFor(score: number): string {
  if (score < 30) return "intern";
  if (score < 60) return "house surgeon";
  return "Dr. Archana, MDS (honoris causa)";
}

export function pickCatch(rnd: number): CatchType {
  const total = CATCH_TYPES.reduce((sum, t) => sum + CATCHES[t].weight, 0);
  let at = rnd * total;
  for (const t of CATCH_TYPES) {
    at -= CATCHES[t].weight;
    if (at < 0) return t;
  }
  return "molar";
}

function shuffled<T>(items: readonly T[], rnd: () => number): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    const a = out[i] as T;
    out[i] = out[j] as T;
    out[j] = a;
  }
  return out;
}

/** Memory: `pairs` random items from the pool, each twice, in random order. */
export function dealPairs<T>(
  pool: readonly T[],
  pairs: number,
  rnd: () => number = Math.random,
): T[] {
  const chosen = shuffled(pool, rnd).slice(0, pairs);
  return shuffled([...chosen, ...chosen], rnd);
}

/** Letter: how long to wait after a character before typing the next one. */
export function letterPause(ch: string, endOfParagraph: boolean): number {
  if (endOfParagraph) return 900;
  if (ch === ",") return 250;
  if (ch === ".") return 500;
  return 28;
}

/** Candles: a blow must hold this long for the first flame, then this long for each further one. */
export const BLOW_THRESHOLD = 0.05;
export const BLOW_FIRST_MS = 160;
export const BLOW_NEXT_MS = 240;
