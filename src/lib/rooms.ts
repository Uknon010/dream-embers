import {
  Brain,
  Clapperboard,
  Coffee,
  Cpu,
  Flame,
  Gamepad2,
  Hash,
  Moon,
  Music2,
  Sunset,
  type LucideIcon,
} from "lucide-react";

export interface RoomDefinition {
  id: string;
  name: string;
  description: string;
  shortDescription: string;
  color: string;
  icon: LucideIcon;
  category: string;
  prompts: string[];
  isCustom?: boolean;
}

export const DEFAULT_ROOMS: RoomDefinition[] = [
  {
    id: "philosophy",
    name: "Philosophy",
    description: "Questions, ideas, and thoughtful disagreement without the debate-club atmosphere.",
    shortDescription: "Deep thoughts, big ideas",
    color: "#91867a",
    icon: Brain,
    category: "Philosophy",
    prompts: [
      "Name one thought you can't shake tonight.",
      "What's a question you don't have an answer to yet?",
      "Share a take you're only about 60% sure of.",
    ],
  },
  {
    id: "night-music",
    name: "Night Music",
    description: "Share what you're listening to, trade recommendations, and talk about the records you keep replaying.",
    shortDescription: "Late night listening sessions",
    color: "#a49478",
    icon: Music2,
    category: "Music",
    prompts: [
      "What song is on repeat for you right now?",
      "Drop the last song you played — no context needed.",
      "What's a song that fits this exact hour?",
    ],
  },
  {
    id: "anime",
    name: "Anime & Manga",
    description: "Seasonal shows, enduring classics, manga picks, and spoiler-friendly discussions.",
    shortDescription: "All things anime",
    color: "#b37a6d",
    icon: Clapperboard,
    category: "Anime",
    prompts: [
      "What are you watching right now, even casually?",
      "Any show or manga that suits a low-energy night?",
      "Name a scene that stayed with you.",
    ],
  },
  {
    id: "late-night",
    name: "Late Night Thoughts",
    description: "The unfinished thoughts, small worries, and unexpected ideas that surface after dark.",
    shortDescription: "3am conversations",
    color: "#89959b",
    icon: Moon,
    category: "Lifestyle",
    prompts: [
      "What's keeping you up tonight, big or small?",
      "Say the thought you'd normally keep to yourself.",
      "What would you tell 2am you right now?",
    ],
  },
  {
    id: "gaming",
    name: "Gaming Sanctum",
    description: "Co-op plans, strategy, RPGs, and indie finds across every platform.",
    shortDescription: "All platforms welcome",
    color: "#81947f",
    icon: Gamepad2,
    category: "Gaming",
    prompts: [
      "What are you playing right now, even a little?",
      "Any cozy or low-effort games worth recommending?",
      "Did anything funny happen in your last session?",
    ],
  },
  {
    id: "tech",
    name: "Deep Tech",
    description: "Programming, new tools, AI, and careful conversations about where technology is heading.",
    shortDescription: "Technology & the future",
    color: "#7f9096",
    icon: Cpu,
    category: "Tech",
    prompts: [
      "What tool or shortcut made your day easier?",
      "Working on anything small tonight?",
      "What's a tech take you'd defend gently?",
    ],
  },
  {
    id: "coffee",
    name: "Slow Mornings",
    description: "Coffee, tea, breakfast, and the small routines that make a morning feel manageable.",
    shortDescription: "Coffee & calm",
    color: "#b08a76",
    icon: Coffee,
    category: "Lifestyle",
    prompts: [
      "How did this morning actually go?",
      "Coffee, tea, or something else today?",
      "Share one small ritual that helps you start.",
    ],
  },
  {
    id: "trending",
    name: "Trending Topics",
    description: "A general room for current events and the subjects people want to talk through together.",
    shortDescription: "Current events and general discussion",
    color: "#d4845a",
    icon: Flame,
    category: "Lifestyle",
    prompts: [
      "What's something worth talking about today?",
      "Any small moment online you can't stop thinking about?",
      "How are you feeling about today's internet?",
    ],
  },
  {
    id: "after-hours",
    name: "After Hours",
    description: "Unwind after school or work: small wins, low energy, and nothing that needs a deep take.",
    shortDescription: "Unwinding after school or work",
    color: "#9b8868",
    icon: Sunset,
    category: "Lifestyle",
    prompts: [
      "How was your day, in one line?",
      "What's helping you unwind right now?",
      "School or work is done — what's next for you tonight?",
    ],
  },
];

interface StoredCustomRoom {
  id: string;
  name: string;
  description: string;
  category: string;
}

const CUSTOM_ROOMS_KEY = "vesper_custom_rooms_v1";

export function slugifyRoomName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

export function loadCustomRooms(): RoomDefinition[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_ROOMS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as StoredCustomRoom[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((r) => r && typeof r.id === "string" && typeof r.name === "string")
      .map((r) => ({
        id: r.id,
        name: r.name,
        description: r.description || "Community-created conversation room.",
        shortDescription: r.description || "Community room",
        color: "#d4845a",
        icon: Hash,
        category: r.category || "Lifestyle",
        prompts: [
          `What brought you to ${r.name} tonight?`,
          `Share one thought or recommendation for ${r.name}.`,
        ],
        isCustom: true,
      }));
  } catch {
    return [];
  }
}

export function saveCustomRoom(name: string, description: string, category: string): RoomDefinition {
  const id = slugifyRoomName(name);
  const existing = loadCustomRooms();
  const next: StoredCustomRoom[] = [
    ...existing
      .filter((r) => r.id !== id)
      .map((r) => ({
        id: r.id,
        name: r.name,
        description: r.description,
        category: r.category,
      })),
    {
      id,
      name: name.trim(),
      description: description.trim() || "A quiet space for thoughtful conversation.",
      category: category || "Lifestyle",
    },
  ];
  try {
    window.localStorage.setItem(CUSTOM_ROOMS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return {
    id,
    name: name.trim(),
    description: description.trim() || "A quiet space for thoughtful conversation.",
    shortDescription: description.trim() || "Community room",
    color: "#d4845a",
    icon: Hash,
    category: category || "Lifestyle",
    prompts: [
      `What brought you to ${name.trim()} tonight?`,
      `Share one thought or recommendation for ${name.trim()}.`,
    ],
    isCustom: true,
  };
}

export function getAllRooms(): RoomDefinition[] {
  const custom = loadCustomRooms();
  const defaultIds = new Set(DEFAULT_ROOMS.map((r) => r.id));
  return [...DEFAULT_ROOMS, ...custom.filter((c) => !defaultIds.has(c.id))];
}

export function findRoomById(roomId: string): RoomDefinition | null {
  const all = getAllRooms();
  return all.find((r) => r.id === roomId) ?? null;
}
