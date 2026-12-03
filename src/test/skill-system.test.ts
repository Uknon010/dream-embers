import { describe, expect, it } from "vitest";
import {
  TIERS,
  getLevelProgress,
  getTierForLevel,
  getXPForNextLevel,
} from "@/lib/skillSystem";

describe("skill system", () => {
  it("gives every level from 1 through 20 exactly one tier", () => {
    const covered = TIERS.flatMap((tier) =>
      Array.from({ length: tier.maxLevel - tier.minLevel + 1 }, (_, index) => tier.minLevel + index),
    );

    expect(covered).toEqual(Array.from({ length: 20 }, (_, index) => index + 1));
    expect(new Set(covered).size).toBe(20);
  });

  it("returns the matching tier at each boundary", () => {
    expect(getTierForLevel(1).name).toBe("Initiate");
    expect(getTierForLevel(4).name).toBe("Initiate");
    expect(getTierForLevel(5).name).toBe("Bachelor");
    expect(getTierForLevel(8).name).toBe("Bachelor");
    expect(getTierForLevel(9).name).toBe("Scholar");
    expect(getTierForLevel(12).name).toBe("Scholar");
    expect(getTierForLevel(13).name).toBe("Master");
    expect(getTierForLevel(16).name).toBe("Master");
    expect(getTierForLevel(17).name).toBe("Legend");
    expect(getTierForLevel(20).name).toBe("Legend");
  });

  it("calculates next-level XP and clamps progress at 100 percent", () => {
    expect(getXPForNextLevel(1)).toBe(100);
    expect(getXPForNextLevel(20)).toBe(2000);
    expect(getLevelProgress(50, 1)).toBe(50);
    expect(getLevelProgress(100, 1)).toBe(100);
    expect(getLevelProgress(5000, 20)).toBe(100);
  });
});
