export type PieceKind = 'log' | 'brick' | 'stone' | 'hay' | 'melon';

export type PowerUpKind = 'row' | 'col' | 'bomb' | 'bull';

export type DropItemKind = 'goat' | 'treasure';

export type CellItem =
  | {
      uid: number;
      type: 'piece';
      kind: PieceKind;
      powerUp: PowerUpKind | null;
    }
  | {
      uid: number;
      type: 'drop';
      kind: DropItemKind;
    };

export interface BoardCell {
  row: number;
  col: number;
  /** Wooden crate blocker HP (0 = open, 1 = cracked crate, 2 = sturdy crate) */
  crateHp: number;
  /** Active piece or rescue drop item occupying this cell */
  item: CellItem | null;
}

export type GoalType = 'goat' | 'treasure' | 'crate' | 'log' | 'brick' | 'stone' | 'hay' | 'melon';

export interface LevelGoalSpec {
  type: GoalType;
  target: number;
}

export interface GoalProgress extends LevelGoalSpec {
  current: number;
}

export interface MatchLevelDef {
  id: number;
  title: string;
  rows: number;
  cols: number;
  /** Available piece kinds in this level (4-5 for crisp readability) */
  kinds: PieceKind[];
  /** Goal checklist shown cleanly at top of screen */
  goals: LevelGoalSpec[];
  /** Which columns along the bottom row have green safety exit mats */
  exitCols: number[];
  /** Initial wooden crate HP map: [row, col, hp] */
  crates: Array<[number, number, number]>;
  /** Initial goat/treasure starting positions: [row, col, kind] */
  drops: Array<[number, number, DropItemKind]>;
}

export interface Coord {
  row: number;
  col: number;
}

export interface SwapMove {
  from: Coord;
  to: Coord;
}

export interface SpawnedPowerUpEvent {
  row: number;
  col: number;
  uid: number;
  powerUp: PowerUpKind;
  kind: PieceKind;
}

export interface ClearedTileEvent {
  row: number;
  col: number;
  uid: number;
  kind: PieceKind | DropItemKind | 'crate';
  powerUp?: PowerUpKind | null;
}

export interface BlastEffectEvent {
  kind: 'row' | 'col' | 'bomb' | 'bull' | 'cross';
  row: number;
  col: number;
  targetKind?: PieceKind;
}

export interface DropFallEvent {
  uid: number;
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  isNew: boolean;
  itemKind?: PieceKind;
}

export interface ResolutionWave {
  combo: number;
  cleared: ClearedTileEvent[];
  cratesDamaged: Array<{ row: number; col: number; remainingHp: number }>;
  powerUpsSpawned: SpawnedPowerUpEvent[];
  blasts: BlastEffectEvent[];
  rescued: Array<{ row: number; col: number; kind: DropItemKind; uid: number }>;
  falls: DropFallEvent[];
}

export interface MoveResult {
  valid: boolean;
  waves: ResolutionWave[];
  shuffled: boolean;
  won: boolean;
}

export interface MatchSettings {
  soundEnabled: boolean;
  shakeEnabled: boolean;
  tiltCamera: boolean;
}

export interface SavedMatchProgress {
  completedLevels: number[];
  treasuresFound: number[];
}

export const PIECE_LABEL: Record<PieceKind, string> = {
  log: 'Logs',
  brick: 'Bricks',
  stone: 'Stones',
  hay: 'Hay',
  melon: 'Melons',
};

export const GOAL_LABEL: Record<GoalType, string> = {
  goat: 'Goat',
  treasure: 'Treasure',
  crate: 'Crates',
  log: 'Logs',
  brick: 'Bricks',
  stone: 'Stones',
  hay: 'Hay',
  melon: 'Melons',
};

export const STORAGE_KEY_MATCH_SETTINGS = 'tumble-rescue.m3.settings.v1';
export const STORAGE_KEY_MATCH_PROGRESS = 'tumble-rescue.m3.progress.v1';
