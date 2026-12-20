import { describe, expect, it } from "vitest";
import { noState, yesAttempt } from "@/lib/gateScript";

describe("gate: YES button", () => {
  it("runs away the first three times with its teasing lines", () => {
    expect(yesAttempt(1)).toEqual({ dodge: true, line: "too slow, Bujji." });
    expect(yesAttempt(2)).toEqual({ dodge: true, line: "hmm. say it like you mean it." });
    expect(yesAttempt(3)).toEqual({ dodge: true, line: "okay okay. last chance, Bangaram." });
  });

  it("gives in on the fourth attempt", () => {
    expect(yesAttempt(4)).toEqual({ dodge: false, line: "fine. it's yours." });
  });
});

describe("gate: NO button", () => {
  it("cycles its label, shrinking 15% while YES grows 10% each time", () => {
    expect(noState(0).label).toBe("NO");
    expect(noState(1)).toMatchObject({ label: "are you sure?", actsAsYes: false });
    expect(noState(1).noScale).toBeCloseTo(0.85);
    expect(noState(1).yesScale).toBeCloseTo(1.1);
    expect(noState(2).label).toBe("really?");
    expect(noState(3).label).toBe("Archana.");
    expect(noState(4)).toMatchObject({ label: "wrong button.", actsAsYes: false });
    expect(noState(4).noScale).toBeCloseTo(0.85 ** 4);
    expect(noState(4).yesScale).toBeCloseTo(1.4);
  });

  it("turns into YES after the fourth time", () => {
    expect(noState(5)).toMatchObject({ label: "YES", actsAsYes: true });
  });
});
