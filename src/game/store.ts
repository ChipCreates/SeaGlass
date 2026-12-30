import { STITCH_ASSETS } from './assets';
import type { BoosterKind } from '../gem/types';

export type ScreenId = 'map' | 'play' | 'cove' | 'shop' | 'crew';
export type CrewId = 'hollis' | 'noodle' | 'soraia' | 'maren' | 'toby' | 'gina';

const LEGACY_CREW_MAP: Record<string, CrewId> = {
  barnaby: 'hollis',
  pip: 'noodle',
  marina: 'soraia',
};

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
    id: 'hollis',
    shortName: 'Hollis',
    name: 'Hollis Greer',
    role: 'Retired Tugboat Skipper',
    bondLevel: 4,
    bondPct: 80,
    avatar: STITCH_ASSETS.hollis,
    tip: 'Clear from the bottom up—let gravity do the heavy lifting, and save Pearl Bombs for tight clusters.',
    cheers: ['Let gravity work!', 'Clean shot!', 'Steady hands!'],
  },
  {
    id: 'noodle',
    shortName: 'Noodle',
    name: 'Noodle',
    role: 'Harbor Otter',
    bondLevel: 3,
    bondPct: 60,
    avatar: STITCH_ASSETS.noodle,
    tip: 'I spotted a shiny 2×2 square earlier—matching it sends a Scout straight to a goal tile!',
    cheers: ['Ooh, shiny!', 'Spot the 2×2!', 'My glass now!'],
  },
  {
    id: 'soraia',
    shortName: 'Soraia',
    name: 'Soraia',
    role: 'Glassblower & Beachcomber',
    bondLevel: 2,
    bondPct: 40,
    avatar: STITCH_ASSETS.soraia,
    tip: 'A Tide Whirl wakes up dormant corners of the board when the light feels flat.',
    cheers: ['Catch the light!', 'Lovely ripple!', 'Fresh turn!'],
  },
  {
    id: 'maren',
    shortName: 'Maren',
    name: 'Maren Solberg',
    role: 'Lighthouse Keeper',
    bondLevel: 3,
    bondPct: 55,
    avatar: STITCH_ASSETS.maren,
    tip: 'Save your Wave Darts for the last stubborn frosted tile tucked behind a crate.',
    cheers: ['Hold the course!', 'Clear beacon!', 'Good timing!'],
  },
  {
    id: 'toby',
    shortName: 'Toby',
    name: 'Toby Okafor',
    role: 'Marine Biologist',
    bondLevel: 2,
    bondPct: 35,
    avatar: STITCH_ASSETS.toby,
    tip: 'Sea glass can take forty years to tumble smooth—chain combos to clear a whole shelf at once!',
    cheers: ['Textbook match!', 'Reef cleared!', 'Nice find!'],
  },
  {
    id: 'gina',
    shortName: 'Gina',
    name: 'Gina Kowalski',
    role: 'Harbor Baker',
    bondLevel: 4,
    bondPct: 75,
    avatar: STITCH_ASSETS.gina,
    tip: 'Take your time, kiddo. Good boards rise slow—never rush a swap before checking the edges.',
    cheers: ['Warm cascade!', 'Sweet move!', 'That’s the batch!'],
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
  {
    id: 'spyglass',
    name: 'Brass Spyglass',
    shortName: 'Spyglass',
    description: 'Targets & clears 2 goal tiles.',
    cost: 400,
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
  dailyCompletedDate: string | null;
  dailyTidesPlayed: number;
  dailyBestScore: number;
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
    coins: 300,
    stars: 0,
    chapterStars: 0,
    chapterStarGoal: 12,
    activeCrew: 'soraia',
    boosters: {
      oar: 2,
      wave: 1,
      pearl: 1,
      whirl: 2,
      spyglass: 1,
    },
    completedTasks: [],
    levelStars: {},
    levelBest: {},
    dailyGiftDate: null,
    dailyCompletedDate: null,
    dailyTidesPlayed: 0,
    dailyBestScore: 0,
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
    const rawCrew = typeof p.activeCrew === 'string' ? p.activeCrew : def.activeCrew;
    const mappedCrew = (LEGACY_CREW_MAP[rawCrew] ?? rawCrew) as CrewId;
    const validCrew = CREW_ROSTER.some((c) => c.id === mappedCrew) ? mappedCrew : def.activeCrew;
    return {
      ...def,
      ...p,
      activeCrew: validCrew,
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
