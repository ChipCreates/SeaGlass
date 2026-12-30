export type GemColor = 'ruby' | 'sapphire' | 'emerald' | 'topaz' | 'amethyst';

export type GemPower = 'row' | 'col' | 'scout' | 'bomb' | 'prism';

export type DropKind = 'lantern' | 'treasure';

export type GoalKind = GemColor | 'crate' | 'plate' | 'lantern' | 'treasure';

export interface GemTile {
  id: number;
  kind: 'gem';
  color: GemColor;
  power: GemPower | null;
}

export interface DropTile {
  id: number;
  kind: 'drop';
  drop: DropKind;
}

export type CellPiece = GemTile | DropTile;

export interface BoardCell {
  row: number;
  col: number;
  /** Wooden crate blocker HP (0 = open, 1 = cracked crate, 2 = sturdy crate) */
  crateHp: number;
  /** Sea-glass/golden plate beneath a gem (0 = clear, 1 = frosted plate to polish) */
  plateHp: number;
  piece: CellPiece | null;
}

export interface CellCoord {
  row: number;
  col: number;
}

export interface GemSwap {
  from: CellCoord;
  to: CellCoord;
}

export interface GoalSpec {
  kind: GoalKind;
  target: number;
}

export interface GoalState extends GoalSpec {
  current: number;
}

export interface LevelDef {
  id: number;
  title: string;
  subtitle: string;
  rows: number;
  cols: number;
  goals: GoalSpec[];
  /** Bottom row columns marked as emerald rescue exits for lantern/treasure drops */
  exitCols: number[];
  /** [row, col, hp] */
  crates: Array<[number, number, number]>;
  /** [row, col] tiles with frosted sea-glass plates underneath */
  plates: Array<[number, number]>;
  /** [row, col, kind] rescue drop items */
  drops: Array<[number, number, DropKind]>;
}

export interface ClearedGemEvent {
  id: number;
  row: number;
  col: number;
  color: GemColor | DropKind | 'crate';
  power: GemPower | null;
}

export interface SpawnedPowerEvent {
  id: number;
  row: number;
  col: number;
  color: GemColor;
  power: GemPower;
}

export interface BlastEvent {
  kind: 'row' | 'col' | 'cross' | 'megacross' | 'bomb' | 'superbomb' | 'prism' | 'sweep';
  row: number;
  col: number;
  targetColor?: GemColor;
  targets?: CellCoord[];
}

export interface ScoutFlightEvent {
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  color: GemColor;
  payload: 'none' | 'row' | 'col' | 'bomb';
}

export interface FallEvent {
  id: number;
  fromRow: number;
  fromCol: number;
  toRow: number;
  toCol: number;
  piece: CellPiece;
  isNew: boolean;
}

export interface GemWave {
  combo: number;
  points: number;
  cleared: ClearedGemEvent[];
  cratesDamaged: Array<{ row: number; col: number; remainingHp: number }>;
  platesCleared: CellCoord[];
  rescued: Array<{ id: number; row: number; col: number; drop: DropKind }>;
  spawned: SpawnedPowerEvent[];
  blasts: BlastEvent[];
  scouts: ScoutFlightEvent[];
  falls: FallEvent[];
}

export interface GemMoveResult {
  valid: boolean;
  waves: GemWave[];
  shuffled: boolean;
  won: boolean;
}

export interface GemSettings {
  soundEnabled: boolean;
  shakeEnabled: boolean;
}

export interface GemSnapshot {
  levelIndex: number;
  levelTitle: string;
  levelSubtitle: string;
  score: number;
  bestScore: number;
  moves: number;
  maxCombo: number;
  undoDepth: number;
  goals: GoalState[];
  won: boolean;
  completedLevels: number[];
}

export const GEM_COLORS: GemColor[] = ['ruby', 'sapphire', 'emerald', 'topaz', 'amethyst'];

export const GOAL_LABEL: Record<GoalKind, string> = {
  ruby: 'Ruby',
  sapphire: 'Sapphire',
  emerald: 'Emerald',
  topaz: 'Topaz',
  amethyst: 'Amethyst',
  crate: 'Crates',
  plate: 'Plates',
  lantern: 'Lantern',
  treasure: 'Chest',
};

export const POWER_LABEL: Record<GemPower, string> = {
  row: 'Row Arrow',
  col: 'Column Arrow',
  scout: 'Homing Scout',
  bomb: 'Lantern Bomb',
  prism: 'Prism Star',
};

export const GEM_HEX: Record<GemColor, { base: string; light: string; dark: string; rim: string }> = {
  ruby: { base: '#d93848', light: '#ff96a1', dark: '#7e1624', rim: '#ff4d5f' },
  sapphire: { base: '#2772dc', light: '#8ecbff', dark: '#113a7c', rim: '#4d98ff' },
  emerald: { base: '#1da662', light: '#85f2ba', dark: '#0b5832', rim: '#38cc81' },
  topaz: { base: '#e59d1a', light: '#ffe685', dark: '#8c5506', rim: '#ffbc38' },
  amethyst: { base: '#8c44d6', light: '#d6b0ff', dark: '#4a1b7d', rim: '#aa66ee' },
};

export const STORAGE_KEY_GEM_BEST = 'tumble-rescue.gem2d.best.v2';
export const STORAGE_KEY_GEM_SETTINGS = 'tumble-rescue.gem2d.settings.v2';
export const STORAGE_KEY_GEM_PROGRESS = 'tumble-rescue.gem2d.progress.v2';
