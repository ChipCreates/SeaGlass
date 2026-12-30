import { STITCH_ASSETS } from './assets';
import type { BoosterKind } from '../gem/types';

export type ScreenId = 'map' | 'play' | 'cove' | 'shop' | 'crew';
export type CrewId = 'barnaby' | 'pip' | 'marina';

export interface CrewMember {
  id: CrewId;
  shortName: string;
  name: string;
  role: string;
  bondLevel: number;
  bondPct: number;
  avatar: string;
  tip: string;
  cheers: string[];
}

export const CREW_ROSTER: CrewMember[] = [
  {
    id: 'barnaby',
    shortName: 'Barnaby',
    name: 'Captain Barnaby',
    role: 'Harbor Master',
    bondLevel: 4,
    bondPct: 80,
    avatar: STITCH_ASSETS.barnaby,
    tip: 'Tip: Anchor Bombs clear a full 3×3 driftwood cluster in one blast.',
    cheers: ['Steady hands!', 'Crack those crates!', 'Use Pearl Bomb!'],
  },
  {
    id: 'pip',
    shortName: 'Pip',
    name: 'Pip',
    role: 'Otter Scout',
    bondLevel: 3,
    bondPct: 60,
    avatar: STITCH_ASSETS.pip,
    tip: 'Tip: Matching a 2×2 square sends a Scout straight to a goal tile.',
    cheers: ['Frosty tiles ahead!', 'Spot the 2×2!', 'Nice splash!'],
  },
  {
    id: 'marina',
    shortName: 'Marina',
    name: 'Marina',
    role: 'Tide Spirit',
    bondLevel: 2,
    bondPct: 40,
    avatar: STITCH_ASSETS.marina,
    tip: 'Tip: Tide Whirls reshuffle the board and spark fresh combo moves.',
    cheers: ['Clear glass!', 'Ride the tide!', 'Try a combo!'],
  },
];

export function getCrew(id: CrewId): CrewMember {
  return CREW_ROSTER.find((c) => c.id === id) ?? CREW_ROSTER[0];
}

export interface CoveTask {
  id: string;
  title: string;
  description: string;
  starCost: number;
  icon: 'lantern' | 'paint' | 'pier' | 'steps';
}

export const COVE_TASKS: CoveTask[] = [
  {
    id: 'lantern',
    title: 'Light Harbor Lantern',
    description: 'Guides fishing boats safely into the cove.',
    starCost: 3,
    icon: 'lantern',
  },
  {
    id: 'boatshed',
    title: 'Paint Boat Shed',
    description: 'Fresh seafoam trim and driftwood shingles.',
    starCost: 3,
    icon: 'paint',
  },
  {
    id: 'pier',
    title: 'Repair Driftwood Pier',
    description: 'Sturdy timber planks ready for dawn catch.',
    starCost: 3,
    icon: 'pier',
  },
  {
    id: 'steps',
    title: 'Clear Tidepool Steps',
    description: 'Swept clean of kelp and polished sea shells.',
    starCost: 3,
    icon: 'steps',
  },
];

export interface ShopBoosterItem {
  id: BoosterKind;
  name: string;
  shortName: string;
  description: string;
  cost: number;
}

export const SHOP_BOOSTERS: ShopBoosterItem[] = [
  {
    id: 'oar',
    name: 'Driftwood Oar',
    shortName: 'Oar',
    description: 'Clears any single tile or glass.',
    cost: 250,
  },
  {
    id: 'wave',
    name: 'Wave Dart',
    shortName: 'Wave',
    description: 'Sweeps a full row or column.',
    cost: 350,
  },
  {
    id: 'pearl',
    name: 'Pearl Bomb',
    shortName: 'Pearl',
    description: 'Bursts a 3×3 tidepool zone.',
    cost: 450,
  },
  {
    id: 'whirl',
    name: 'Tide Whirl',
    shortName: 'Whirl',
    description: 'Shuffles & pairs ocean pieces.',
    cost: 300,
  },
];

export interface PlayerMetaState {
  lives: number;
  coins: number;
  stars: number;
  chapterStars: number;
  chapterStarGoal: number;
  activeCrew: CrewId;
  boosters: Record<BoosterKind, number>;
  completedTasks: string[];
  levelStars: Record<number, number>;
  levelBest: Record<number, number>;
  dailyGiftDate: string | null;
  soundEnabled: boolean;
  shakeEnabled: boolean;
  unlimitedMoves: boolean;
}

export const STORAGE_KEY_META = 'sea-glass.stitch.meta.v1';

export function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

export function createDefaultMeta(): PlayerMetaState {
  return {
    lives: 5,
    coins: 2480,
    stars: 42,
    chapterStars: 14,
    chapterStarGoal: 20,
    activeCrew: 'marina',
    boosters: {
      oar: 3,
      wave: 2,
      pearl: 1,
      whirl: 4,
    },
    completedTasks: ['pier', 'steps'],
    levelStars: {},
    levelBest: {},
    dailyGiftDate: null,
    soundEnabled: true,
    shakeEnabled: true,
    unlimitedMoves: false,
  };
}

export function loadPlayerMeta(): PlayerMetaState {
  const def = createDefaultMeta();
  try {
    const raw = localStorage.getItem(STORAGE_KEY_META);
    if (!raw) return def;
    const p = JSON.parse(raw) as Partial<PlayerMetaState>;
    return {
      ...def,
      ...p,
      boosters: { ...def.boosters, ...(p.boosters ?? {}) },
      completedTasks: Array.isArray(p.completedTasks) ? p.completedTasks : def.completedTasks,
      levelStars: p.levelStars && typeof p.levelStars === 'object' ? p.levelStars : def.levelStars,
      levelBest: p.levelBest && typeof p.levelBest === 'object' ? p.levelBest : def.levelBest,
    };
  } catch {
    return def;
  }
}

export function savePlayerMeta(meta: PlayerMetaState) {
  try {
    localStorage.setItem(STORAGE_KEY_META, JSON.stringify(meta));
  } catch {
    // Ignore storage quota errors
  }
}
