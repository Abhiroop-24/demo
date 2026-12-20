import { describe, expect, it } from "vitest";
import {
  applyCatch,
  BLOW_FIRST_MS,
  BLOW_NEXT_MS,
  BLOW_THRESHOLD,
  comboMultiplier,
  dealPairs,
  isCorrect,
  letterPause,
  QUIZ,
  quizVerdict,
  rankFor,
} from "@/lib/arcade";

describe("tooth rush", () => {
  it("scores molars +1, hearts +3, tokens +5, candy -2 and vivas -3", () => {
    expect(applyCatch("molar", 10, 0).score).toBe(11);
    expect(applyCatch("heart", 10, 0).score).toBe(13);
    expect(applyCatch("token", 10, 0).score).toBe(15);
    expect(applyCatch("candy", 10, 2)).toMatchObject({ score: 8, streak: 0 });
    expect(applyCatch("viva", 10, 2)).toMatchObject({ score: 7, streak: 0 });
  });

  it("multiplies consecutive good catches by 2, then 3", () => {
    expect(comboMultiplier(3)).toBe(1);
    expect(comboMultiplier(4)).toBe(2);
    expect(comboMultiplier(8)).toBe(3);
    expect(applyCatch("heart", 0, 3)).toMatchObject({ score: 6, streak: 4 });
  });

  it("ranks below 30 intern, 30 to 60 house surgeon, 60 and up Dr. Archana", () => {
    expect(rankFor(29)).toBe("intern");
    expect(rankFor(30)).toBe("house surgeon");
    expect(rankFor(59)).toBe("house surgeon");
    expect(rankFor(60)).toBe("Dr. Archana, MDS (honoris causa)");
  });
});

describe("quiz", () => {
  it("has seven questions, the last with no wrong answer", () => {
    expect(QUIZ).toHaveLength(7);
    const last = QUIZ[6];
    expect(last && [0, 1, 2, 3].every((i) => isCorrect(last, i))).toBe(true);
  });

  it("marks the answers he gave as correct", () => {
    const right = QUIZ.slice(0, 6).map((q) => q.options.filter((_, i) => isCorrect(q, i)));
    expect(right).toEqual([
      ["Outreach School"],
      ["your best friend said you were committed"],
      ["PCMC"],
      ["Snapchat"],
      ["Abhiroop, out of nowhere"],
      ["all of them"],
    ]);
  });

  it("closes with a line for 7, for 4 to 6, and for below 4", () => {
    expect(quizVerdict(7)).toBe("you know us better than we do.");
    expect(quizVerdict(6)).toBe("decent. we'll study together.");
    expect(quizVerdict(4)).toBe("decent. we'll study together.");
    expect(quizVerdict(3)).toBe("we need more dates. clearly.");
  });
});

describe("memory", () => {
  it("deals 16 cards as 8 pairs", () => {
    const pool = Array.from({ length: 22 }, (_, i) => i);
    const deck = dealPairs(pool, 8);
    expect(deck).toHaveLength(16);
    const counts = new Map<number, number>();
    deck.forEach((c) => counts.set(c, (counts.get(c) ?? 0) + 1));
    expect(counts.size).toBe(8);
    expect([...counts.values()].every((n) => n === 2)).toBe(true);
  });
});

describe("letter and candles", () => {
  it("pauses 250ms after commas, 500ms after full stops, 900ms between paragraphs", () => {
    expect(letterPause("a", false)).toBe(28);
    expect(letterPause(",", false)).toBe(250);
    expect(letterPause(".", false)).toBe(500);
    expect(letterPause(".", true)).toBe(900);
  });

  it("lets a blow of about a second take all three candles", () => {
    expect(BLOW_FIRST_MS + 2 * BLOW_NEXT_MS).toBeLessThanOrEqual(1000);
    // A gentle blow must be enough.
    expect(BLOW_THRESHOLD).toBeLessThanOrEqual(0.06);
  });
});
