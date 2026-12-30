import type { MatchLevelDef } from './types';

/**
 * Handcrafted 7x7 Farm Match-3 rescue levels.
 * Row 0 = TOP of board, Row 6 = BOTTOM safety mat row.
 */
export const MATCH_LEVELS: MatchLevelDef[] = [
  {
    id: 1,
    title: 'Meadow Drop',
    rows: 7,
    cols: 7,
    kinds: ['log', 'brick', 'stone', 'hay', 'melon'],
    goals: [
      { type: 'goat', target: 1 },
      { type: 'crate', target: 6 },
    ],
    exitCols: [2, 3, 4],
    crates: [
      [4, 2, 1],
      [4, 3, 1],
      [4, 4, 1],
      [5, 2, 1],
      [5, 4, 1],
      [6, 3, 1],
    ],
    drops: [[1, 3, 'goat']],
  },
  {
    id: 2,
    title: 'Barn Crates',
    rows: 7,
    cols: 7,
    kinds: ['log', 'brick', 'stone', 'hay', 'melon'],
    goals: [
      { type: 'goat', target: 1 },
      { type: 'crate', target: 10 },
      { type: 'log', target: 14 },
    ],
    exitCols: [1, 2, 3, 4, 5],
    crates: [
      [3, 1, 1],
      [3, 2, 1],
      [3, 4, 1],
      [3, 5, 1],
      [5, 1, 2],
      [5, 2, 1],
      [5, 3, 2],
      [5, 4, 1],
      [5, 5, 2],
      [6, 3, 1],
    ],
    drops: [[0, 3, 'goat']],
  },
  {
    id: 3,
    title: 'Harvest Vault',
    rows: 7,
    cols: 7,
    kinds: ['log', 'brick', 'stone', 'hay', 'melon'],
    goals: [
      { type: 'goat', target: 1 },
      { type: 'treasure', target: 1 },
      { type: 'crate', target: 8 },
      { type: 'brick', target: 16 },
    ],
    exitCols: [1, 2, 3, 4, 5],
    crates: [
      [2, 2, 1],
      [2, 4, 1],
      [4, 1, 2],
      [4, 2, 1],
      [4, 4, 1],
      [4, 5, 2],
      [6, 2, 1],
      [6, 4, 1],
    ],
    drops: [
      [0, 2, 'goat'],
      [0, 4, 'treasure'],
    ],
  },
];
