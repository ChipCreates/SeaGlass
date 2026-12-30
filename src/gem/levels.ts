import type { LevelDef } from './types';

function rectPlates(r1: number, c1: number, r2: number, c2: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) out.push([r, c]);
  }
  return out;
}

const ALL_EXITS_7 = [0, 1, 2, 3, 4, 5, 6];

export const GEM_LEVELS: LevelDef[] = [
  {
    id: 1,
    title: 'Tidepool Cove',
    subtitle: 'Clear the frosted sea glass & collect coral starfish!',
    rows: 10,
    cols: 7,
    movesLimit: 24,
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
    rows: 10,
    cols: 7,
    movesLimit: 26,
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
    rows: 10,
    cols: 7,
    movesLimit: 40,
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
    title: "Marina's Pearl Reef",
    subtitle: 'Clear sturdy crates & rescue both harbor keepsakes.',
    rows: 10,
    cols: 7,
    movesLimit: 52,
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
