import type { LevelDef } from './types';

function rectPlates(r1: number, c1: number, r2: number, c2: number): Array<[number, number]> {
  const out: Array<[number, number]> = [];
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) out.push([r, c]);
  }
  return out;
}

export const GEM_LEVELS: LevelDef[] = [
  {
    id: 1,
    title: 'Harbor Jewels',
    subtitle: 'Match on sea-glass plates & make 2×2 Scouts',
    rows: 8,
    cols: 8,
    goals: [
      { kind: 'plate', target: 16 },
      { kind: 'ruby', target: 18 },
    ],
    exitCols: [],
    crates: [],
    plates: rectPlates(2, 2, 5, 5),
    drops: [],
  },
  {
    id: 2,
    title: 'Timber Crates',
    subtitle: 'Crack wooden crates beside matches or with blasts',
    rows: 8,
    cols: 8,
    goals: [
      { kind: 'crate', target: 12 },
      { kind: 'sapphire', target: 18 },
    ],
    exitCols: [],
    crates: [
      [2, 1, 1],
      [2, 2, 1],
      [2, 5, 1],
      [2, 6, 1],
      [3, 2, 1],
      [3, 5, 1],
      [4, 2, 1],
      [4, 5, 1],
      [5, 1, 2],
      [5, 2, 1],
      [5, 5, 1],
      [5, 6, 2],
    ],
    plates: [],
    drops: [],
  },
  {
    id: 3,
    title: 'Beacon Drop',
    subtitle: 'Guide the Harbor Lantern to the green dock',
    rows: 8,
    cols: 8,
    goals: [
      { kind: 'lantern', target: 1 },
      { kind: 'crate', target: 10 },
      { kind: 'plate', target: 8 },
    ],
    exitCols: [0, 1, 2, 3, 4, 5, 6, 7],
    crates: [
      [4, 2, 1],
      [4, 3, 1],
      [4, 4, 1],
      [4, 5, 1],
      [5, 1, 1],
      [5, 6, 1],
      [6, 2, 2],
      [6, 5, 2],
      [7, 3, 1],
      [7, 4, 1],
    ],
    plates: [
      ...rectPlates(2, 2, 3, 5),
    ],
    drops: [[0, 3, 'lantern']],
  },
  {
    id: 4,
    title: 'Tide Vault',
    subtitle: 'Clear sturdy crates & rescue both keepsakes',
    rows: 8,
    cols: 8,
    goals: [
      { kind: 'lantern', target: 1 },
      { kind: 'treasure', target: 1 },
      { kind: 'crate', target: 12 },
      { kind: 'plate', target: 12 },
    ],
    exitCols: [0, 1, 2, 3, 4, 5, 6, 7],
    crates: [
      [2, 1, 1],
      [2, 6, 1],
      [3, 1, 2],
      [3, 2, 1],
      [3, 5, 1],
      [3, 6, 2],
      [5, 2, 2],
      [5, 3, 1],
      [5, 4, 1],
      [5, 5, 2],
      [7, 2, 1],
      [7, 5, 1],
    ],
    plates: [...rectPlates(4, 1, 4, 6), ...rectPlates(6, 1, 6, 6)],
    drops: [
      [0, 2, 'lantern'],
      [0, 5, 'treasure'],
    ],
  },
];
