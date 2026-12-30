export type PieceMaterial = 'log' | 'brick' | 'stone' | 'pipe';

export type PileLayout = 'mixed' | 'timber-wall' | 'quarry' | 'with-pipes';

export type GameMode = 'farm' | 'toy';

export type ToolKind = 'pitchfork' | 'bull';

export type GoatStatus = 'stranded' | 'safe' | 'hurt';

export type GraphicsQuality = 'auto' | 'low' | 'medium' | 'high';

export type ResolvedQuality = 'low' | 'medium' | 'high';

export interface PieceDescriptor {
  id: number;
  material: PieceMaterial;
  seed: number;
  /** Visual & physics dimensions in meters */
  halfExtents: [number, number, number];
  radius: number;
  length: number;
  /** Normalized stone hull vertices (only used when material === 'stone') */
  stoneVertices?: Float32Array;
  /** Subtle tint variation factor (0.9 - 1.1) */
  shade: number;
  /** Pipe rotation step counter (each tap rotates 90 deg) */
  pipeQuarterTurns: number;
}

export interface SafeZoneSpec {
  /** Center X, Z on top of plinth (y = 0) */
  x: number;
  z: number;
  width: number;
  depth: number;
}

export interface ClusterInfo {
  hoveredId: number;
  material: PieceMaterial;
  ids: number[];
  size: number;
  poppable: boolean;
  /** Tool tier earned: 4 = Pitchfork, 5+ = Bull */
  toolTier: 'none' | 'small' | 'big';
}

export interface ToolInventory {
  pitchfork: number;
  bull: number;
}

export type CoreEvent =
  | {
      type: 'pop';
      material: PieceMaterial;
      count: number;
      toolTier: 'none' | 'small' | 'big';
      earnedTool: ToolKind | null;
      center: [number, number, number];
      positions: Array<[number, number, number]>;
    }
  | {
      type: 'tool-pitchfork';
      id: number;
      material: PieceMaterial;
      position: [number, number, number];
      direction: [number, number, number];
    }
  | {
      type: 'tool-bull';
      laneZ: number;
      laneY: number;
      direction: 1 | -1;
      hitCount: number;
    }
  | {
      type: 'pipe-rotate';
      id: number;
      position: [number, number, number];
    }
  | {
      type: 'invalid-tap';
      id: number;
      material: PieceMaterial;
      count: number;
      position: [number, number, number];
    }
  | {
      type: 'impact';
      material: PieceMaterial;
      intensity: number;
      position: [number, number, number];
    }
  | {
      type: 'treasure-found';
      position: [number, number, number];
    }
  | {
      type: 'goat-rescued';
      position: [number, number, number];
    }
  | {
      type: 'goat-hurt';
      reason: 'fall' | 'impact';
      position: [number, number, number];
    }
  | {
      type: 'reset';
      pieceCount: number;
      initialUnsettled: boolean;
    };

export interface ToyStats {
  mode: GameMode;
  levelIndex: number;
  levelTitle: string;
  goalText: string;
  activePieces: number;
  sleepingPieces: number;
  totalPops: number;
  undoDepth: number;
  poppableClusters: number;
  bestClusterSize: number;
  tools: ToolInventory;
  armedTool: ToolKind | null;
  goatStatus: GoatStatus;
  goatHeight: number;
  hasTreasure: boolean;
  treasureFound: boolean;
  treasureVisibleHint: boolean;
  stuck: boolean;
  fps: number;
  frameMs: number;
  settleWarning: boolean;
}

export interface ToySettings {
  soundEnabled: boolean;
  shakeEnabled: boolean;
  xrayHidden: boolean;
  graphicsQuality: GraphicsQuality;
}

export interface SavedProgress {
  completedLevels: number[];
  treasuresFound: number[];
}

export interface TransformBatch {
  count: number;
  /** Stride = 8 floats: [id, x, y, z, qx, qy, qz, qw] */
  data: Float32Array;
  /** 1 if sleeping, 0 if awake */
  sleeping: Uint8Array;
}

export const PIECE_COUNTS = [40, 60, 80, 100] as const;
export type PieceCountOption = (typeof PIECE_COUNTS)[number];

export const MATERIAL_LABEL: Record<PieceMaterial, string> = {
  log: 'Log',
  brick: 'Brick',
  stone: 'Stone',
  pipe: 'Pipe',
};

export const MATERIAL_PLURAL: Record<PieceMaterial, string> = {
  log: 'Logs',
  brick: 'Bricks',
  stone: 'Stones',
  pipe: 'Pipes',
};

export const PILE_LAYOUT_LABEL: Record<PileLayout, string> = {
  mixed: 'Mixed Yard',
  'timber-wall': 'Timber & Wall',
  quarry: 'Quarry Heap',
  'with-pipes': 'Yard & Pipes',
};

export const STORAGE_KEY_SETTINGS = 'tumble-rescue.toy.settings.v1';
export const STORAGE_KEY_PROGRESS = 'tumble-rescue.farm.progress.v1';
