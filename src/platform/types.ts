import type { CellCoord, GemMoveResult, GemSnapshot, GemSwap } from '../gem/types';
import type { PlayerMetaState } from '../game/store';

export interface PlatformApi {
  readonly kind: 'tauri' | 'web';
  loadMeta(): Promise<PlayerMetaState>;
  saveMeta(meta: PlayerMetaState): Promise<void>;
  resetProgress(): Promise<PlayerMetaState>;
  loadLevel(index: number): Promise<GemSnapshot>;
  attemptSwap(from: CellCoord, to: CellCoord): Promise<GemMoveResult>;
  applyBooster(kind: string, target?: CellCoord): Promise<GemMoveResult>;
  findBestHint(): Promise<GemSwap | null>;
  undoMove(): Promise<boolean>;
  addBonusMovesAndBomb(extraMoves: number): Promise<CellCoord | null>;
}
