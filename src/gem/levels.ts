import type { DropKind, GemColor, GoalSpec, LevelDef, LocationDef, LocationId, PieceTheme } from './types';

function rectPlates(r1: number, c1: number, r2: number, c2: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) out.push([r, c]);
  }
  return out;
}

function dedupePlates(coords: Array<[number, number]>): Array<[number, number]> {
  const seen = new Set<string>();
  const out: Array<[number, number]> = [];
  for (const [r, c] of coords) {
    if (r < 0 || r >= 10 || c < 0 || c >= 7) continue;
    const key = `${r},${c}`;
    if (!seen.has(key)) {
      seen.add(key);
      out.push([r, c]);
    }
  }
  return out;
}

function dedupeCrates(
  coords: Array<[number, number, number]>,
  drops: Array<[number, number, DropKind]> = [],
): Array<[number, number, number]> {
  const dropSet = new Set(drops.map(([r, c]) => `${r},${c}`));
  const seen = new Set<string>();
  const out: Array<[number, number, number]> = [];
  for (const [r, c, hp] of coords) {
    if (r < 0 || r >= 10 || c < 0 || c >= 7) continue;
    const key = `${r},${c}`;
    if (dropSet.has(key) || seen.has(key)) continue;
    seen.add(key);
    out.push([r, c, Math.max(1, Math.min(2, hp))]);
  }
  return out;
}

function ringPlates(r1: number, c1: number, r2: number, c2: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) {
      if (r === r1 || r === r2 || c === c1 || c === c2) out.push([r, c]);
    }
  }
  return dedupePlates(out);
}

function diamondPlates(cr: number, cc: number, radius: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 7; c++) {
      if (Math.abs(r - cr) + Math.abs(c - cc) <= radius) out.push([r, c]);
    }
  }
  return out;
}

function twinColumnsCrates(
  rows: number[],
  leftCol: number,
  rightCol: number,
  heavyEvery = 2,
): Array<[number, number, number]> {
  const out: Array<[number, number, number]> = [];
  rows.forEach((r, i) => {
    const hp = heavyEvery > 0 && i % heavyEvery === 0 ? 2 : 1;
    out.push([r, leftCol, hp], [r, rightCol, hp]);
  });
  return out;
}

function checkerCrates(
  r1: number,
  r2: number,
  c1: number,
  c2: number,
  heavy = false,
): Array<[number, number, number]> {
  const out: Array<[number, number, number]> = [];
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) {
      if ((r + c) % 2 === 0) {
        out.push([r, c, heavy && (r === r2 || r === Math.floor((r1 + r2) / 2)) ? 2 : 1]);
      }
    }
  }
  return out;
}

function rowBarCrates(
  row: number,
  cols: number[],
  hpPattern: (col: number) => number = () => 1,
): Array<[number, number, number]> {
  return cols.map((c) => [row, c, hpPattern(c)]);
}

const ALL_EXITS_7 = [0, 1, 2, 3, 4, 5, 6];

export const GAME_LOCATIONS: LocationDef[] = [
  {
    id: 'cove',
    chapter: 1,
    name: 'Tidepool Cove',
    shortName: 'Cove',
    tagline: 'Sunlit tidepools & weathered driftwood piers.',
    theme: 'core',
  },
  {
    id: 'lagoon',
    chapter: 2,
    name: 'Lighthouse Lagoon',
    shortName: 'Lagoon',
    tagline: 'Calm harbor waters beneath the red beacon.',
    theme: 'reef',
  },
  {
    id: 'dusk',
    chapter: 3,
    name: 'Lantern Dusk Cove',
    shortName: 'Dusk',
    tagline: 'Glowing oil lanterns & deep sea-glass treasures.',
    theme: 'deep',
    isDarkBackdrop: true,
  },
  {
    id: 'harbor',
    chapter: 4,
    name: 'Driftwood Harbor',
    shortName: 'Harbor',
    tagline: 'Golden-hour timber docks & bustling breakwater markets.',
    theme: 'harbor',
  },
  {
    id: 'kelp',
    chapter: 5,
    name: 'Kelp Reef',
    shortName: 'Reef',
    tagline: 'Emerald shallows & surging tidal currents.',
    theme: 'kelp',
  },
  {
    id: 'moonlit',
    chapter: 6,
    name: 'Moonlit Shoals',
    shortName: 'Shoals',
    tagline: 'Silver-indigo tides & ancient sovereign sea glass.',
    theme: 'moonlit',
    isDarkBackdrop: true,
  },
];

export function getLocation(id: LocationId): LocationDef {
  return GAME_LOCATIONS.find((loc) => loc.id === id) ?? GAME_LOCATIONS[0];
}

export const LEVELS_PER_CHAPTER = 12;

interface ChapterBlueprint {
  location: LocationId;
  theme: PieceTheme;
  startId: number;
  baseMoves: number;
  baseTide?: number;
  colors: [GemColor, GemColor, GemColor, GemColor, GemColor];
  titles: Array<[string, string]>;
  plateOffset: number;
  heavyBias: number;
  extraGoalBump: number;
}

function buildChapterLevels(bp: ChapterBlueprint): LevelDef[] {
  const { location, theme, startId, baseMoves, baseTide, colors, titles, plateOffset, heavyBias, extraGoalBump } = bp;
  const chLevels: LevelDef[] = [];

  for (let i = 0; i < 12; i++) {
    const id = startId + i;
    const [title, subtitle] = titles[i];
    const c1 = colors[i % 5];
    const c2 = colors[(i + 2) % 5];
    const isHeavy = (col: number) => (col % 2 === 1 && heavyBias > 0 ? 2 : 1);

    let plates: Array<[number, number]> = [];
    let crates: Array<[number, number, number]> = [];
    let drops: Array<[number, number, DropKind]> = [];
    let barnacles: Array<[number, number]> = [];
    let tideEvery: number | undefined;
    let movesLimit = baseMoves;
    const goals: GoalSpec[] = [];

    switch (i) {
      case 0: {
        // Teach / Warm opener: wide frosted glass sheet
        plates = dedupePlates(rectPlates(2, 1, 6, 5));
        if (plateOffset > 0) {
          plates = dedupePlates([...plates, [7, 2], [7, 3], [7, 4]]);
        }
        movesLimit = baseMoves + 2;
        goals.push({ kind: 'plate', target: plates.length }, { kind: c1, target: 18 + extraGoalBump });
        break;
      }
      case 1: {
        // Timber crates focus
        crates = dedupeCrates([
          ...twinColumnsCrates([2, 3, 5, 6, 7], 1, 5, heavyBias > 1 ? 1 : 2),
          [4, 3, heavyBias > 0 ? 2 : 1],
          [8, 2, 1],
          [8, 4, 1],
        ]);
        movesLimit = baseMoves - 1;
        goals.push({ kind: 'crate', target: crates.length }, { kind: c2, target: 20 + extraGoalBump });
        break;
      }
      case 2: {
        // Harbor Lantern rescue intro
        drops = [[0, 3, 'lantern']];
        plates = dedupePlates(rectPlates(2, 2, 5, 4));
        crates = dedupeCrates(
          [
            ...rowBarCrates(6, [1, 2, 4, 5], () => 1),
            [7, 2, heavyBias > 0 ? 2 : 1],
            [7, 4, heavyBias > 0 ? 2 : 1],
            [8, 1, 1],
            [8, 3, 1],
            [8, 5, 1],
            [9, 3, 1],
          ],
          drops,
        );
        movesLimit = baseMoves + 8;
        goals.push(
          { kind: 'lantern', target: 1 },
          { kind: 'crate', target: crates.length },
          { kind: 'plate', target: plates.length },
        );
        break;
      }
      case 3: {
        // Mini-boss: Lantern + Treasure Chest
        drops = [
          [0, 1, 'lantern'],
          [0, 5, 'treasure'],
        ];
        plates = dedupePlates([...rectPlates(4, 1, 4, 5), ...rectPlates(7, 1, 7, 5)]);
        crates = dedupeCrates(
          [
            ...rowBarCrates(2, [1, 2, 4, 5], () => (heavyBias > 1 ? 2 : 1)),
            [5, 2, 2],
            [5, 3, 1],
            [5, 4, 2],
            ...rowBarCrates(8, [1, 2, 4, 5], () => 1),
            [9, 3, heavyBias > 0 ? 2 : 1],
          ],
          drops,
        );
        movesLimit = baseMoves + 14;
        goals.push(
          { kind: 'lantern', target: 1 },
          { kind: 'treasure', target: 1 },
          { kind: 'crate', target: crates.length },
          { kind: 'plate', target: plates.length },
        );
        break;
      }
      case 4: {
        // Breathe / Diamond frosted glass + optional gentle tide
        plates = diamondPlates(4, 3, 3);
        tideEvery = baseTide;
        movesLimit = baseMoves;
        goals.push({ kind: 'plate', target: plates.length }, { kind: c1, target: 22 + extraGoalBump });
        break;
      }
      case 5: {
        // Twin piers + tide twist
        crates = dedupeCrates([
          ...twinColumnsCrates([2, 3, 4, 5, 6, 7], 1, 5, heavyBias > 0 ? 2 : 3),
          [5, 3, 2],
          [8, 3, 2],
        ]);
        tideEvery = baseTide;
        movesLimit = baseMoves;
        goals.push({ kind: 'crate', target: crates.length }, { kind: c2, target: 22 + extraGoalBump });
        break;
      }
      case 6: {
        // Ring of frosted glass with core crates
        plates = ringPlates(2, 1, 7, 5);
        crates = dedupeCrates([
          [4, 2, 1],
          [4, 3, 2],
          [4, 4, 1],
          [5, 2, 1],
          [5, 3, heavyBias > 0 ? 2 : 1],
          [5, 4, 1],
          [8, 1, 1],
          [8, 5, 1],
        ]);
        movesLimit = baseMoves + 2;
        goals.push(
          { kind: 'plate', target: plates.length },
          { kind: 'crate', target: crates.length },
          { kind: c1, target: 16 + extraGoalBump },
        );
        break;
      }
      case 7: {
        // Hard Mid-Chapter Test: Two lanterns + checkerboard breakwater
        drops = [
          [0, 1, 'lantern'],
          [0, 5, 'lantern'],
        ];
        plates = dedupePlates([...rectPlates(2, 1, 3, 5), ...rectPlates(7, 2, 7, 4)]);
        crates = dedupeCrates(
          [
            ...rowBarCrates(4, [0, 2, 4, 6], (c) => (c === 2 || c === 4 ? 2 : 1)),
            [6, 1, 1],
            [6, 3, 2],
            [6, 5, 1],
            ...rowBarCrates(8, [0, 2, 3, 4, 6], (c) => (c === 3 ? 2 : isHeavy(c))),
          ],
          drops,
        );
        tideEvery = baseTide ? Math.max(3, baseTide) : undefined;
        movesLimit = baseMoves + 12;
        goals.push(
          { kind: 'lantern', target: 2 },
          { kind: 'plate', target: plates.length },
          { kind: 'crate', target: crates.length },
        );
        break;
      }
      case 8: {
        // Breathe / Dual sandbar frosted sheets
        plates = dedupePlates([...rectPlates(2, 0, 4, 2), ...rectPlates(5, 4, 7, 6)]);
        movesLimit = baseMoves - 1;
        goals.push(
          { kind: 'plate', target: plates.length },
          { kind: c1, target: 18 + extraGoalBump },
          { kind: c2, target: 18 + extraGoalBump },
        );
        break;
      }
      case 9: {
        // Checkerboard crate shelf
        crates = dedupeCrates(checkerCrates(2, 8, 0, 6, heavyBias > 0));
        plates = dedupePlates([...rectPlates(3, 1, 3, 5), ...rectPlates(5, 1, 5, 5)]);
        tideEvery = baseTide;
        movesLimit = baseMoves + 5;
        goals.push(
          { kind: 'crate', target: crates.length },
          { kind: 'plate', target: plates.length },
        );
        break;
      }
      case 10: {
        // Twin sunken treasure chests
        drops = [
          [0, 2, 'treasure'],
          [0, 4, 'treasure'],
        ];
        plates = dedupePlates([
          ...rectPlates(2, 0, 2, 6),
          ...rectPlates(4, 1, 4, 5),
          ...rectPlates(6, 1, 6, 5),
        ]);
        crates = dedupeCrates(
          [
            [3, 1, 1],
            [3, 3, 2],
            [3, 5, 1],
            ...rowBarCrates(5, [0, 2, 4, 6], (c) => (c === 2 || c === 4 ? 2 : 1)),
            [7, 1, 2],
            [7, 3, 1],
            [7, 5, 2],
            [8, 2, 1],
            [8, 4, 1],
            [9, 1, 1],
            [9, 5, 1],
          ],
          drops,
        );
        movesLimit = baseMoves + 12;
        goals.push(
          { kind: 'treasure', target: 2 },
          { kind: 'plate', target: plates.length },
          { kind: 'crate', target: crates.length },
        );
        break;
      }
      case 11: {
        // Chapter Finale (Hard): 2 lanterns + 2 chests + fortified dock
        drops = [
          [0, 0, 'lantern'],
          [0, 2, 'treasure'],
          [0, 4, 'treasure'],
          [0, 6, 'lantern'],
        ];
        plates = dedupePlates([
          ...rectPlates(3, 1, 3, 5),
          ...rectPlates(5, 1, 5, 5),
          ...rectPlates(7, 1, 7, 5),
        ]);
        crates = dedupeCrates(
          [
            [2, 1, 1],
            [2, 3, 2],
            [2, 5, 1],
            ...rowBarCrates(4, [0, 2, 4, 6], (c) => (c === 0 || c === 6 ? 2 : 1)),
            [6, 1, 2],
            [6, 3, 2],
            [6, 5, 2],
            ...rowBarCrates(8, [0, 2, 4, 6], (c) => (c === 2 || c === 4 ? 2 : 1)),
            [9, 2, 1],
            [9, 4, 1],
          ],
          drops,
        );
        tideEvery = baseTide ? Math.max(3, baseTide) : undefined;
        movesLimit = baseMoves + 18;
        goals.push(
          { kind: 'lantern', target: 2 },
          { kind: 'treasure', target: 2 },
          { kind: 'crate', target: crates.length },
          { kind: 'plate', target: plates.length },
        );
        break;
      }
    }

    // Add Barnacle Locks & Message in a Bottle drops across Chapters 4–6 (startId >= 37)
    if (startId >= 37) {
      if (i === 1 || i === 5 || i === 9) {
        const lockCandidates: Array<[number, number]> = [
          [3, 2], [3, 4], [5, 2], [5, 4], [6, 3],
        ];
        const crateSet = new Set(crates.map(([r, c]) => `${r},${c}`));
        const dropSet = new Set(drops.map(([r, c]) => `${r},${c}`));
        barnacles = lockCandidates.filter(([r, c]) => !crateSet.has(`${r},${c}`) && !dropSet.has(`${r},${c}`));
        if (barnacles.length > 0) {
          goals.push({ kind: 'barnacle', target: barnacles.length });
        }
      }
      if (i === 2) {
        drops = [[0, 3, 'bottle']];
        const gIdx = goals.findIndex((g) => g.kind === 'lantern');
        if (gIdx >= 0) goals[gIdx] = { kind: 'bottle', target: 1 };
      } else if (i === 7) {
        drops = [
          [0, 1, 'bottle'],
          [0, 5, 'lantern'],
        ];
        const gIdx = goals.findIndex((g) => g.kind === 'lantern');
        if (gIdx >= 0) {
          goals[gIdx] = { kind: 'bottle', target: 1 };
          goals.push({ kind: 'lantern', target: 1 });
        }
      }
    }

    chLevels.push({
      id,
      title,
      subtitle,
      location,
      theme,
      ...(tideEvery ? { tideEvery } : {}),
      ...(barnacles.length > 0 ? { barnacles } : {}),
      rows: 10,
      cols: 7,
      movesLimit,
      goals,
      exitCols: drops.length > 0 ? ALL_EXITS_7 : [],
      crates,
      plates,
      drops,
    });
  }

  return chLevels;
}

// Keep Levels 1–4 handcrafted as the player's opening experience & Level 5–6 with tideEvery: 4
const COVE_OPENING: LevelDef[] = [
  {
    id: 1,
    title: 'Tidepool Cove',
    subtitle: 'Clear the frosted sea glass & collect coral starfish!',
    location: 'cove',
    theme: 'core',
    rows: 10,
    cols: 7,
    movesLimit: 20,
    goals: [
      { kind: 'plate', target: 20 },
      { kind: 'ruby', target: 18 },
    ],
    exitCols: [],
    crates: [],
    plates: rectPlates(3, 1, 6, 5),
    drops: [],
  },
  {
    id: 2,
    title: 'Driftwood Pier',
    subtitle: 'Crack wooden crates beside matches or with Pearl Bombs.',
    location: 'cove',
    theme: 'core',
    rows: 10,
    cols: 7,
    movesLimit: 14,
    goals: [
      { kind: 'crate', target: 12 },
      { kind: 'sapphire', target: 20 },
    ],
    exitCols: [],
    crates: [
      [2, 1, 1],
      [2, 5, 1],
      [3, 2, 1],
      [3, 4, 1],
      [5, 1, 1],
      [5, 3, 1],
      [5, 5, 1],
      [7, 1, 2],
      [7, 2, 1],
      [7, 4, 1],
      [7, 5, 2],
      [8, 3, 1],
    ],
    plates: [],
    drops: [],
  },
  {
    id: 3,
    title: 'Beacon Drop',
    subtitle: 'Guide the Harbor Lantern down to the green dock.',
    location: 'cove',
    theme: 'core',
    rows: 10,
    cols: 7,
    movesLimit: 26,
    goals: [
      { kind: 'lantern', target: 1 },
      { kind: 'crate', target: 10 },
      { kind: 'plate', target: 12 },
    ],
    exitCols: ALL_EXITS_7,
    crates: [
      [6, 1, 1],
      [6, 2, 1],
      [6, 4, 1],
      [6, 5, 1],
      [7, 2, 2],
      [7, 4, 2],
      [8, 1, 1],
      [8, 3, 1],
      [8, 5, 1],
      [9, 3, 1],
    ],
    plates: rectPlates(2, 2, 5, 4),
    drops: [[0, 3, 'lantern']],
  },
  {
    id: 4,
    title: "Soraia's Pearl Reef",
    subtitle: 'Clear sturdy crates & rescue both harbor keepsakes.',
    location: 'cove',
    theme: 'core',
    rows: 10,
    cols: 7,
    movesLimit: 34,
    goals: [
      { kind: 'lantern', target: 1 },
      { kind: 'treasure', target: 1 },
      { kind: 'crate', target: 12 },
      { kind: 'plate', target: 10 },
    ],
    exitCols: ALL_EXITS_7,
    crates: [
      [2, 1, 1],
      [2, 2, 1],
      [2, 4, 1],
      [2, 5, 1],
      [5, 2, 2],
      [5, 3, 1],
      [5, 4, 2],
      [8, 1, 1],
      [8, 2, 1],
      [8, 4, 1],
      [8, 5, 1],
      [9, 3, 1],
    ],
    plates: [...rectPlates(4, 1, 4, 5), ...rectPlates(7, 1, 7, 5)],
    drops: [
      [0, 1, 'lantern'],
      [0, 5, 'treasure'],
    ],
  },
];

const CHAPTER_1_FULL = buildChapterLevels({
  location: 'cove',
  theme: 'core',
  startId: 1,
  baseMoves: 18,
  baseTide: 4,
  colors: ['ruby', 'sapphire', 'emerald', 'topaz', 'amethyst'],
  plateOffset: 0,
  heavyBias: 0,
  extraGoalBump: 0,
  titles: [
    ['Tidepool Cove', 'Clear the frosted sea glass & collect coral starfish!'],
    ['Driftwood Pier', 'Crack wooden crates beside matches or with Pearl Bombs.'],
    ['Beacon Drop', 'Guide the Harbor Lantern down to the green dock.'],
    ["Soraia's Pearl Reef", 'Clear sturdy crates & rescue both harbor keepsakes.'],
    ['Sunlit Shoals', 'Watch the Rising Tide! Match near the foam to push it back.'],
    ['Old Pilings', 'Break through twin timber piers before the tide climbs high.'],
    ['Pebble Ring', 'Polish the frosted ring tucked around the cove rocks.'],
    ['Breakwater Watch', 'Guide two harbor lanterns past the rising breakwater.'],
    ['Shell Sandbars', 'Two sunlit sandbars of frosted glass—clear them calm.'],
    ["Barnacle Shelf", 'Work down through alternating timber crates to free the plates.'],
    ["Hollis's Salvage", 'Bring twin sunken chests safely to the emerald dock.'],
    ['Tidepool Gate', 'Chapter finale! Rescue every keepsake from the rising cove.'],
  ],
});

// Preserve exact opening layout of Levels 1–4
CHAPTER_1_FULL[0] = COVE_OPENING[0];
CHAPTER_1_FULL[1] = COVE_OPENING[1];
CHAPTER_1_FULL[2] = COVE_OPENING[2];
CHAPTER_1_FULL[3] = COVE_OPENING[3];

const CHAPTER_2 = buildChapterLevels({
  location: 'lagoon',
  theme: 'reef',
  startId: 13,
  baseMoves: 18,
  baseTide: 4,
  colors: ['emerald', 'topaz', 'sapphire', 'amethyst', 'ruby'],
  plateOffset: 1,
  heavyBias: 1,
  extraGoalBump: 2,
  titles: [
    ['Harbor Mouth', 'Reef & Shore glass sparkles across the lagoon entry.'],
    ['Timber Moorings', 'Crack sturdy mooring posts to free the turquoise tide.'],
    ['Foghorn Point', "Guide Maren's beacon lantern past the frosted breakwater."],
    ["Toby's Sea Arch", 'Rescue both keepsakes beneath the sunlit limestone arch.'],
    ['Turquoise Bar', 'A rising lagoon tide tests your bottom-up matching.'],
    ['Bell Buoy Pier', 'Reinforced pilings guard the deep reef sand dollars.'],
    ['Coral Frame', 'Break the center crates while polishing the frosted frame.'],
    ['Red Beacon Run', 'Dual lanterns drop through shifting lagoon surf!'],
    ['Glass Shallows', 'Twin bright shoals await—chain combos for extra stars.'],
    ['Oyster Flats', 'Clear the checkerboard flats before the tide surges.'],
    ['Lighthouse Drop', 'Guide two brass-bound chests past the twin shoal walls.'],
    ['Lagoon Sovereign', 'Chapter 2 finale! Claim the lighthouse harbor treasure.'],
  ],
});

const CHAPTER_3 = buildChapterLevels({
  location: 'dusk',
  theme: 'deep',
  startId: 25,
  baseMoves: 17,
  baseTide: 4,
  colors: ['amethyst', 'ruby', 'sapphire', 'topaz', 'emerald'],
  plateOffset: 1,
  heavyBias: 1,
  extraGoalBump: 4,
  titles: [
    ['Opal Grotto', 'Shimmering twilight glass hides a deep opal crescent haul.'],
    ["Smuggler's Shelf", 'Crack stacked driftwood crates to uncover hidden plates.'],
    ['Lantern Steps', 'Lower the warm harbor lantern through twilight frost.'],
    ['Dusk Keepsakes', 'Save both lantern and chest before night tide settles.'],
    ['Amber Reflection', 'A quiet dusk tide rises beneath glowing frosted glass.'],
    ['Night Pilings', 'Heavy evening timber blocks the deep sapphire run.'],
    ['Moonfire Ring', 'Circle the twilight reef and break the inner crate cache.'],
    ['Watchfire Pier', 'Two glowing lanterns must clear the dusk breakwater.'],
    ['Starlight Shoals', 'Split sandbars reflect the lantern light—plan every move.'],
    ['Cargo Drift', 'Work cleanly through the smuggler checkerboard shelf.'],
    ['Bioluminescent Tide', 'Bring both sunken chests down through the dusk currents.'],
    ['Sea Glass Citadel', 'Chapter 3 finale! Clear the twilight dock & every keepsake.'],
  ],
});

const CHAPTER_4 = buildChapterLevels({
  location: 'harbor',
  theme: 'harbor',
  startId: 37,
  baseMoves: 17,
  baseTide: 4,
  colors: ['topaz', 'ruby', 'emerald', 'sapphire', 'amethyst'],
  plateOffset: 1,
  heavyBias: 2,
  extraGoalBump: 5,
  titles: [
    ['Golden Berth', 'Late-afternoon light gleams on the driftwood harbor glass.'],
    ['Rope & Barrel', 'Double-banded harbor crates require strong combos.'],
    ['Harbor Master', 'Escort the dusk lantern down past the busy slips.'],
    ['Customs Pier', 'Clear the Customs cache and rescue both keepsakes.'],
    ['Low-Tide Slip', 'Keep the golden-hour tide low while polishing the diamond.'],
    ['Saltwood Piers', 'Twin heavy piers guard the amber scallop harvest.'],
    ['Anchor Courtyard', 'Open the ring of frost around the sunken anchor crates.'],
    ['Crane Breakwater', 'Two signal lanterns thread a sturdy harbor breakwater.'],
    ["Gina's Bakery Dock", 'Catch your breath on twin warm frosted sandbars.'],
    ['Crate Yard', 'Clear a bustling harbor yard packed with timber crates.'],
    ['Merchant Wreck', 'Recover both treasure chests before the tide rolls in.'],
    ['Driftwood Exchange', 'Chapter 4 finale! Clear the golden harbor grand dock.'],
  ],
});

const CHAPTER_5 = buildChapterLevels({
  location: 'kelp',
  theme: 'kelp',
  startId: 49,
  baseMoves: 17,
  baseTide: 3,
  colors: ['emerald', 'sapphire', 'topaz', 'ruby', 'amethyst'],
  plateOffset: 1,
  heavyBias: 2,
  extraGoalBump: 6,
  titles: [
    ['Emerald Fringe', 'Surging kelp beds frame a wide frosted reef sheet.'],
    ['Rooted Pilings', 'Thick jade-soaked crates guard the deep reef currents.'],
    ['Current Drop', 'Send the lantern riding cleanly down the kelp channel.'],
    ['Diver Cache', 'Free both diving keepsakes from twin reef walls.'],
    ['Surge Diamond', 'Fast 3-move Rising Tide! Stay ahead of the foam line.'],
    ['Kelp Pillars', 'Break the twin pillars before the reef tide crests.'],
    ['Atoll Halo', 'Polish the emerald halo around a knot of heavy crates.'],
    ['Whirlpool Gate', 'Two lanterns must pass through the rapid 3-move tide.'],
    ['Sunken Meadow', 'Calm dual frosted meadows between the reef currents.'],
    ['Tangled Lattice', 'Navigate a sturdy checkerboard reef of timber & frost.'],
    ['Galleon Hold', 'Raise both sunken chests from the emerald hold.'],
    ['Heart of the Reef', 'Chapter 5 finale! Conquer the fastest surging tide yet.'],
  ],
});

const CHAPTER_6 = buildChapterLevels({
  location: 'moonlit',
  theme: 'moonlit',
  startId: 61,
  baseMoves: 16,
  baseTide: 3,
  colors: ['sapphire', 'amethyst', 'ruby', 'emerald', 'topaz'],
  plateOffset: 1,
  heavyBias: 2,
  extraGoalBump: 8,
  titles: [
    ['Silver Shallows', 'Moonlight illuminates the final frosted archipelago.'],
    ['Midnight Timber', 'Crack sturdy moon-bleached crates under crisp indigo skies.'],
    ['North Star Drop', 'Steer the beacon lantern down by starlight alone.'],
    ['Crescent Vault', 'Unlock the Crescent Vault and save both keepsakes.'],
    ['High Spring Tide', 'A brisk moonlit tide surges every 3 moves!'],
    ['Twin Jetty', 'Twin dark jetties brace against the deep silver surf.'],
    ['Eclipse Ring', 'Clear the silver ring while cracking the vault core.'],
    ['Beacon Gauntlet', 'Two lanterns descend into a relentless moonlit tide.'],
    ['Quiet Reflections', 'A calm silver breath before the final deep shoals.'],
    ['Smuggler Bastion', 'Break through the bastion checkerboard to reach the frost.'],
    ['Sovereign Chests', 'Two royal chests await rescue along the midnight dock.'],
    ['Moonlit Sovereign', 'Grand finale! Master all six chapters of Sea Glass.'],
  ],
});

export const GEM_LEVELS: LevelDef[] = [
  ...CHAPTER_1_FULL,
  ...CHAPTER_2,
  ...CHAPTER_3,
  ...CHAPTER_4,
  ...CHAPTER_5,
  ...CHAPTER_6,
];
