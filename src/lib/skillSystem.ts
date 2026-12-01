import {
  BookOpen,
  Brain,
  Clapperboard,
  Cpu,
  Feather,
  Gamepad2,
  Music,
  Palette,
  type LucideIcon,
} from "lucide-react";

// Skill Level System Constants
// Levels 1-20 with tier labels and perks

export type SkillName = "anime" | "gaming" | "music" | "philosophy" | "tech" | "poetry" | "art" | "literature";

export interface Skill {
  name: SkillName;
  label: string;
  icon: LucideIcon;
  color: string;
}

export const SKILLS: Skill[] = [
  { name: "anime", label: "Anime", icon: Clapperboard, color: "#b37a6d" },
  { name: "gaming", label: "Gaming", icon: Gamepad2, color: "#81947f" },
  { name: "music", label: "Music", icon: Music, color: "#a49478" },
  { name: "philosophy", label: "Philosophy", icon: Brain, color: "#91867a" },
  { name: "tech", label: "Technology", icon: Cpu, color: "#7f9096" },
  { name: "poetry", label: "Poetry", icon: Feather, color: "#b08a76" },
  { name: "art", label: "Art", icon: Palette, color: "#d4845a" },
  { name: "literature", label: "Literature", icon: BookOpen, color: "#9b8868" },
];

export type TierName = "Initiate" | "Bachelor" | "Scholar" | "Master" | "Legend";

export interface Tier {
  name: TierName;
  minLevel: number;
  maxLevel: number;
  color: string;
  numeral: "I" | "II" | "III" | "IV" | "V";
  perks: string[];
}

export const TIERS: Tier[] = [
  {
    name: "Initiate",
    minLevel: 1,
    maxLevel: 4,
    color: "#a39a8b",
    numeral: "I",
    perks: ["Access to public rooms", "Basic community board posting"],
  },
  {
    name: "Bachelor",
    minLevel: 5,
    maxLevel: 8,
    color: "#8f9f87",
    numeral: "II",
    perks: ["Custom badge color", "Extended bio (200 chars)", "Room topic suggestions"],
  },
  {
    name: "Scholar",
    minLevel: 9,
    maxLevel: 12,
    color: "#89959b",
    numeral: "III",
    perks: ["Slate profile accent", "Priority in Discover", "Poll creation", "Custom profile banner"],
  },
  {
    name: "Master",
    minLevel: 13,
    maxLevel: 16,
    color: "#b29a68",
    numeral: "IV",
    perks: ["Brass username accent", "Create private rooms", "Exclusive Master lounge access", "Mentor badge"],
  },
  {
    name: "Legend",
    minLevel: 17,
    maxLevel: 20,
    color: "#d4845a",
    numeral: "V",
    perks: ["Ember username accent", "Legend-only rooms", "Custom room themes", "Community moderator candidacy", "Permanent hall of fame listing"],
  },
];

export function getTierForLevel(level: number): Tier {
  return TIERS.find((t) => level >= t.minLevel && level <= t.maxLevel) ?? TIERS[0];
}

export function getXPForNextLevel(currentLevel: number): number {
  return currentLevel * 100;
}

export function getLevelProgress(xp: number, level: number): number {
  const needed = getXPForNextLevel(level);
  return Math.min(100, Math.round((xp / needed) * 100));
}
