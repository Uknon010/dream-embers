// Skill Level System Constants
// Levels 1-20 with tier labels and perks

export type SkillName = "anime" | "gaming" | "music" | "philosophy" | "tech" | "poetry" | "art" | "literature";

export interface Skill {
  name: SkillName;
  label: string;
  emoji: string;
  color: string;
}

export const SKILLS: Skill[] = [
  { name: "anime", label: "Anime", emoji: "✨", color: "hsl(330 40% 55%)" },
  { name: "gaming", label: "Gaming", emoji: "🎮", color: "hsl(160 40% 45%)" },
  { name: "music", label: "Music", emoji: "🎵", color: "hsl(220 50% 55%)" },
  { name: "philosophy", label: "Philosophy", emoji: "💭", color: "hsl(270 40% 55%)" },
  { name: "tech", label: "Technology", emoji: "⚡", color: "hsl(200 50% 50%)" },
  { name: "poetry", label: "Poetry", emoji: "📜", color: "hsl(350 40% 55%)" },
  { name: "art", label: "Art", emoji: "🎨", color: "hsl(30 50% 50%)" },
  { name: "literature", label: "Literature", emoji: "📚", color: "hsl(240 35% 55%)" },
];

export type TierName = "Initiate" | "Bachelor" | "Scholar" | "Master" | "Legend";

export interface Tier {
  name: TierName;
  minLevel: number;
  maxLevel: number;
  color: string;
  glowColor: string;
  badge: string;
  perks: string[];
}

export const TIERS: Tier[] = [
  {
    name: "Initiate",
    minLevel: 1,
    maxLevel: 4,
    color: "hsl(210 20% 60%)",
    glowColor: "hsl(210 20% 60% / 0.3)",
    badge: "🌱",
    perks: ["Access to public rooms", "Basic community board posting"],
  },
  {
    name: "Bachelor",
    minLevel: 5,
    maxLevel: 8,
    color: "hsl(220 50% 65%)",
    glowColor: "hsl(220 50% 65% / 0.35)",
    badge: "📖",
    perks: ["Custom badge color", "Extended bio (200 chars)", "Room topic suggestions"],
  },
  {
    name: "Scholar",
    minLevel: 9,
    maxLevel: 12,
    color: "hsl(270 40% 65%)",
    glowColor: "hsl(270 40% 65% / 0.4)",
    badge: "🎓",
    perks: ["Glowing profile border", "Priority in Discover", "Poll creation", "Custom profile banner"],
  },
  {
    name: "Master",
    minLevel: 13,
    maxLevel: 16,
    color: "hsl(45 80% 60%)",
    glowColor: "hsl(45 80% 60% / 0.4)",
    badge: "⚔️",
    perks: ["Golden username prefix", "Create private rooms", "Exclusive Master lounge access", "Mentor badge"],
  },
  {
    name: "Legend",
    minLevel: 17,
    maxLevel: 20,
    color: "hsl(330 70% 65%)",
    glowColor: "hsl(330 70% 65% / 0.5)",
    badge: "👑",
    perks: ["Crown icon on username", "Legend-only rooms", "Custom room themes", "Community moderator candidacy", "Permanent hall of fame listing"],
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
