import { describe, expect, it } from "vitest";
import { POLAROIDS } from "@/lib/polaroids";
import { dealPairs } from "@/lib/arcade";

describe("the polaroid set", () => {
  it("holds 20 prints, without the hero portrait (p03) or the repeat (p05)", () => {
    const ids = POLAROIDS.map((p) => p.id);
    expect(ids).toHaveLength(20);
    expect(ids).not.toContain("p03");
    expect(ids).not.toContain("p05");
    expect(POLAROIDS.every((p) => p.src !== "")).toBe(true);
  });

  it("deals the memory game only from those prints", () => {
    for (let round = 0; round < 40; round++) {
      const ids = dealPairs(POLAROIDS, 8).map((p) => p.id);
      expect(ids).not.toContain("p03");
      expect(ids).not.toContain("p05");
    }
  });
});
