export type GemColor = 'ruby' | 'sapphire' | 'emerald' | 'topaz' | 'amethyst';

export type PieceTheme = 'core' | 'reef' | 'deep' | 'harbor' | 'kelp' | 'moonlit';

export type LocationId = 'cove' | 'lagoon' | 'dusk' | 'harbor' | 'kelp' | 'moonlit';

export interface LocationDef {
  id: LocationId;
  chapter: number;
  name: string;
  shortName: string;
  tagline: string;
  theme: PieceTheme;
  isDarkBackdrop?: boolean;
}

export type GemPower = 'row' | 'col' | 'scout' | 'bomb' | 'prism' | 'cross' | 'flare' | 'conch';

export type DropKind = 'lantern' | 'treasure' | 'bottle';

export type BoosterKind = 'oar' | 'wave' | 'pearl' | 'whirl' | 'spyglass';

export type GoalKind = GemColor | 'crate' | 'plate' | 'barnacle' | 'lantern' | 'treasure' | 'bottle';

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
  /** Barnacle rope-net overlay locking a gem in place (0 = free, 1 = locked) */
  barnacleHp?: number;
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
  /** Which coastal location (chapter & scenery backdrop) hosts this level */
  location: LocationId;
  /** Optional frosted sea-glass piece set for visual variety across chapters */
  theme?: PieceTheme;
  /** Optional Rising Tide: rises 1 row every N moves unless pushed back by a low match */
  tideEvery?: number;
  rows: number;
  cols: number;
  movesLimit: number;
  goals: GoalSpec[];
  /** Bottom row columns marked as emerald rescue exits for lantern/treasure drops */
  exitCols: number[];
  /** [row, col, hp] */
  crates: Array<[number, number, number]>;
  /** [row, col] tiles with frosted sea-glass plates underneath */
  plates: Array<[number, number]>;
  /** [row, col, kind] rescue drop items */
  drops: Array<[number, number, DropKind]>;
  /** [row, col] cells covered with a Barnacle Lock rope-net overlay */
  barnacles?: Array<[number, number]>;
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
  movesRemaining: number;
  movesLimit: number;
  maxCombo: number;
  undoDepth: number;
  goals: GoalState[];
  won: boolean;
  completedLevels: number[];
  /** Current Rising Tide height in rows from the bottom (0 = calm/absent) */
  tideHeight?: number;
  /** Moves until next Rising Tide step (0 when level has no tide) */
  tideCountdown?: number;
  /** Whether current level is the Daily Tide */
  isDaily?: boolean;
  dailyTideNumber?: number;
}

export const GEM_COLORS: GemColor[] = ['ruby', 'sapphire', 'emerald', 'topaz', 'amethyst'];

export const GOAL_LABEL: Record<GoalKind, string> = {
  ruby: 'Starfish',
  sapphire: 'Sea Glass',
  emerald: 'Sand Dollar',
  topaz: 'Scallop',
  amethyst: 'Jellyfish',
  crate: 'Crates',
  plate: 'Frosted',
  barnacle: 'Barnacles',
  lantern: 'Lantern',
  treasure: 'Chest',
  bottle: 'Bottle',
};

export const POWER_LABEL: Record<GemPower, string> = {
  row: 'Wave Dart',
  col: 'Tide Column',
  scout: 'Otter Scout',
  bomb: 'Pearl Bomb',
  prism: 'Tide Whirl',
  cross: 'Riptide Cross',
  flare: 'Harbor Flare',
  conch: 'Siren Conch',
};

export const GEM_HEX: Record<GemColor, { base: string; light: string; dark: string; rim: string }> = {
  ruby: { base: '#D9383A', light: '#FF897D', dark: '#7E161E', rim: '#FF5B5D' },
  sapphire: { base: '#2474D6', light: '#8CE0E8', dark: '#103A76', rim: '#4D98FF' },
  emerald: { base: '#22A05B', light: '#BBFFE3', dark: '#0B542E', rim: '#38CC81' },
  topaz: { base: '#E5A01D', light: '#FFEEDA', dark: '#8A5804', rim: '#FDBA45' },
  amethyst: { base: '#8B4FD9', light: '#E0D0FF', dark: '#4A1B7D', rim: '#B482F5' },
};

export const STORAGE_KEY_GEM_BEST = 'sea-glass.gem2d.best.v2';
export const STORAGE_KEY_GEM_SETTINGS = 'sea-glass.gem2d.settings.v2';
export const STORAGE_KEY_GEM_PROGRESS = 'sea-glass.gem2d.progress.v2';
