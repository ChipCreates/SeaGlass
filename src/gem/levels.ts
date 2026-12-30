import type { LevelDef } from './types';

function rectPlates(r1: number, c1: number, r2: number, c2: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) out.push([r, c]);
  }
  return out;
}

const ALL_EXITS_9 = [0, 1, 2, 3, 4, 5, 6, 7, 8];

export const GEM_LEVELS: LevelDef[] = [
  {
    id: 1,
    title: 'Harbor Jewels',
    subtitle: 'Match on sea-glass plates & make 2×2 Scouts',
    rows: 16,
    cols: 9,
    goals: [
      { kind: 'plate', target: 30 },
      { kind: 'ruby', target: 24 },
    ],
    exitCols: [],
    crates: [],
    plates: rectPlates(5, 2, 10, 6),
    drops: [],
  },
  {
    id: 2,
    title: 'Timber Crates',
    subtitle: 'Crack wooden crates beside matches or with blasts',
    rows: 16,
    cols: 9,
    goals: [
      { kind: 'crate', target: 18 },
      { kind: 'sapphire', target: 24 },
    ],
    exitCols: [],
    crates: [
      [4, 1, 1],
      [4, 2, 1],
      [4, 6, 1],
      [4, 7, 1],
      [5, 2, 1],
      [5, 6, 1],
      [8, 1, 1],
      [8, 3, 1],
      [8, 5, 1],
      [8, 7, 1],
      [11, 2, 1],
      [11, 6, 1],
      [12, 1, 2],
      [12, 2, 1],
      [12, 6, 1],
      [12, 7, 2],
      [13, 3, 1],
      [13, 5, 1],
    ],
    plates: [],
    drops: [],
  },
  {
    id: 3,
    title: 'Beacon Drop',
    subtitle: 'Guide the Harbor Lantern to the green dock',
    rows: 16,
    cols: 9,
    goals: [
      { kind: 'lantern', target: 1 },
      { kind: 'crate', target: 14 },
      { kind: 'plate', target: 15 },
    ],
    exitCols: ALL_EXITS_9,
    crates: [
      [8, 2, 1],
      [8, 3, 1],
      [8, 5, 1],
      [8, 6, 1],
      [10, 1, 1],
      [10, 4, 1],
      [10, 7, 1],
      [12, 2, 2],
      [12, 3, 1],
      [12, 5, 1],
      [12, 6, 2],
      [14, 3, 1],
      [14, 4, 1],
      [14, 5, 1],
    ],
    plates: rectPlates(4, 2, 6, 6),
    drops: [[0, 4, 'lantern']],
  },
  {
    id: 4,
    title: 'Tide Vault',
    subtitle: 'Clear sturdy crates & rescue both keepsakes',
    rows: 16,
    cols: 9,
    goals: [
      { kind: 'lantern', target: 1 },
      { kind: 'treasure', target: 1 },
      { kind: 'crate', target: 16 },
      { kind: 'plate', target: 20 },
    ],
    exitCols: ALL_EXITS_9,
    crates: [
      [3, 1, 1],
      [3, 2, 1],
      [3, 6, 1],
      [3, 7, 1],
      [4, 1, 2],
      [4, 7, 2],
      [9, 2, 2],
      [9, 3, 1],
      [9, 5, 1],
      [9, 6, 2],
      [13, 1, 1],
      [13, 3, 1],
      [13, 5, 1],
      [13, 7, 1],
      [14, 2, 1],
      [14, 6, 1],
    ],
    plates: [...rectPlates(6, 2, 7, 6), ...rectPlates(11, 2, 12, 6)],
    drops: [
      [0, 2, 'lantern'],
      [0, 6, 'treasure'],
    ],
  },
];
