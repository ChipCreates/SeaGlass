import { MATCH_LEVELS } from './levels';
import type {
  BlastEffectEvent,
  BoardCell,
  CellItem,
  ClearedTileEvent,
  Coord,
  DropFallEvent,
  DropItemKind,
  GoalProgress,
  MatchLevelDef,
  MoveResult,
  PieceKind,
  PowerUpKind,
  ResolutionWave,
  SpawnedPowerUpEvent,
  SwapMove,
} from './types';

interface MatchRun {
  orientation: 'h' | 'v';
  kind: PieceKind;
  cells: Coord[];
}

interface Snapshot {
  grid: BoardCell[][];
  goalCounts: Record<string, number>;
  movesMade: number;
  maxCombo: number;
  score: number;
  nextUid: number;
}

const MAX_UNDO = 40;

export class Match3Engine {
  private level: MatchLevelDef = MATCH_LEVELS[0];
  private levelIndex = 0;
  private grid: BoardCell[][] = [];
  private nextUid = 1;
  private goalCounts: Record<string, number> = {};
  private undoStack: Snapshot[] = [];
  private movesMade = 0;
  private maxCombo = 0;
  private score = 0;

  loadLevel(index: number) {
    this.levelIndex = Math.max(0, Math.min(MATCH_LEVELS.length - 1, index));
    this.level = MATCH_LEVELS[this.levelIndex];
    this.nextUid = 1;
    this.movesMade = 0;
    this.maxCombo = 0;
    this.score = 0;
    this.undoStack = [];
    this.goalCounts = {};
    for (const g of this.level.goals) {
      this.goalCounts[g.type] = 0;
    }

    const { rows, cols } = this.level;
    this.grid = Array.from({ length: rows }, (_, r) =>
      Array.from({ length: cols }, (_, c) => ({
        row: r,
        col: c,
        crateHp: 0,
        item: null,
      })),
    );

    // Place wooden crate blockers
    for (const [r, c, hp] of this.level.crates) {
      if (this.inBounds(r, c)) {
        this.grid[r][c].crateHp = hp;
      }
    }

    // Place rescue drop items (goat / treasure)
    for (const [r, c, kind] of this.level.drops) {
      if (this.inBounds(r, c) && this.grid[r][c].crateHp === 0) {
        this.grid[r][c].item = { uid: this.nextUid++, type: 'drop', kind };
      }
    }

    // Fill open slots with pieces ensuring ZERO starting 3-in-a-row
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const cell = this.grid[r][c];
        if (cell.crateHp > 0 || cell.item !== null) continue;
        const forbidden = new Set<PieceKind>();
        const l1 = c >= 1 ? this.pieceKindAt(r, c - 1) : null;
        const l2 = c >= 2 ? this.pieceKindAt(r, c - 2) : null;
        if (l1 && l1 === l2) forbidden.add(l1);
        const u1 = r >= 1 ? this.pieceKindAt(r - 1, c) : null;
        const u2 = r >= 2 ? this.pieceKindAt(r - 2, c) : null;
        if (u1 && u1 === u2) forbidden.add(u1);

        const options = this.level.kinds.filter((k) => !forbidden.has(k));
        const pick = options[Math.floor(Math.random() * options.length)] ?? this.level.kinds[0];
        cell.item = { uid: this.nextUid++, type: 'piece', kind: pick, powerUp: null };
      }
    }

    // Seed an inviting easy match-4 opportunity on Level 1 if none exists yet
    if (this.levelIndex === 0) {
      this.ensureEasyOpening();
    }

    if (this.findValidMoves().length === 0) {
      this.shufflePieces();
    }
  }

  private ensureEasyOpening() {
    // Guarantee row 2 has a friendly 4-in-a-row vertical swap right beneath the goat:
    // (2,1)=log, (2,2)=log, (2,3)=brick, (2,4)=log, and (3,3)=log
    const r = 2;
    const sampleKind = this.level.kinds[0]; // log
    const otherKind = this.level.kinds[1]; // brick
    const fallbackPool = this.level.kinds.filter(
      (k) => k !== sampleKind && k !== otherKind,
    );
    const setPiece = (row: number, col: number, kind: PieceKind) => {
      if (!this.inBounds(row, col)) return;
      const cell = this.grid[row][col];
      if (cell.crateHp === 0 && cell.item?.type === 'piece' && !cell.item.powerUp) {
        cell.item.kind = kind;
      }
    };

    const required: Array<[number, number]> = [
      [r, 1],
      [r, 2],
      [r, 3],
      [r, 4],
      [r + 1, 3],
    ];
    if (
      required.every(
        ([rr, cc]) =>
          this.inBounds(rr, cc) &&
          this.grid[rr][cc].crateHp === 0 &&
          this.grid[rr][cc].item?.type === 'piece',
      )
    ) {
      setPiece(r, 1, sampleKind);
      setPiece(r, 2, sampleKind);
      setPiece(r, 3, otherKind);
      setPiece(r, 4, sampleKind);
      setPiece(r + 1, 3, sampleKind);

      // Clear immediate neighbors of the forced tiles if they would form an unintended 3-in-a-row
      const safe = (row: number, col: number, avoid: PieceKind) => {
        if (!this.inBounds(row, col)) return;
        const cell = this.grid[row][col];
        if (cell.crateHp === 0 && cell.item?.type === 'piece' && cell.item.kind === avoid) {
          cell.item.kind = fallbackPool[(row + col) % fallbackPool.length] ?? otherKind;
        }
      };
      safe(r, 0, sampleKind);
      safe(r, 5, sampleKind);
      safe(r - 1, 1, sampleKind);
      safe(r + 1, 1, sampleKind);
      safe(r - 1, 2, sampleKind);
      safe(r + 1, 2, sampleKind);
      safe(r - 1, 4, sampleKind);
      safe(r + 1, 4, sampleKind);
      safe(r + 2, 3, sampleKind);
      safe(r, 2, otherKind);
      safe(r, 4, otherKind);
    }
  }

  getLevel(): MatchLevelDef {
    return this.level;
  }

  getLevelIndex(): number {
    return this.levelIndex;
  }

  getGrid(): BoardCell[][] {
    return this.grid;
  }

  getMovesMade(): number {
    return this.movesMade;
  }

  getMaxCombo(): number {
    return this.maxCombo;
  }

  getScore(): number {
    return this.score;
  }

  getUndoDepth(): number {
    return this.undoStack.length;
  }

  getGoals(): GoalProgress[] {
    return this.level.goals.map((g) => ({
      ...g,
      current: Math.min(g.target, this.goalCounts[g.type] ?? 0),
    }));
  }

  isWon(): boolean {
    return this.level.goals.every((g) => (this.goalCounts[g.type] ?? 0) >= g.target);
  }

  inBounds(r: number, c: number): boolean {
    return r >= 0 && r < this.level.rows && c >= 0 && c < this.level.cols;
  }

  private pieceKindAt(r: number, c: number): PieceKind | null {
    if (!this.inBounds(r, c)) return null;
    const cell = this.grid[r][c];
    if (cell.crateHp > 0 || !cell.item || cell.item.type !== 'piece') return null;
    return cell.item.kind;
  }

  private cloneGrid(): BoardCell[][] {
    return this.grid.map((row) =>
      row.map((cell) => ({
        row: cell.row,
        col: cell.col,
        crateHp: cell.crateHp,
        item: cell.item ? { ...cell.item } : null,
      })),
    );
  }

  private pushUndo() {
    this.undoStack.push({
      grid: this.cloneGrid(),
      goalCounts: { ...this.goalCounts },
      movesMade: this.movesMade,
      maxCombo: this.maxCombo,
      score: this.score,
      nextUid: this.nextUid,
    });
    if (this.undoStack.length > MAX_UNDO) {
      this.undoStack.shift();
    }
  }

  undo(): boolean {
    const snap = this.undoStack.pop();
    if (!snap) return false;
    this.grid = snap.grid;
    this.goalCounts = snap.goalCounts;
    this.movesMade = snap.movesMade;
    this.maxCombo = snap.maxCombo;
    this.score = snap.score;
    this.nextUid = snap.nextUid;
    return true;
  }

  private recordGoal(type: string, amount = 1) {
    if (this.goalCounts[type] !== undefined) {
      this.goalCounts[type] += amount;
    }
  }

  private findRuns(): MatchRun[] {
    const { rows, cols } = this.level;
    const runs: MatchRun[] = [];

    // Horizontal runs
    for (let r = 0; r < rows; r++) {
      let c = 0;
      while (c < cols) {
        const k = this.pieceKindAt(r, c);
        if (!k) {
          c++;
          continue;
        }
        let end = c + 1;
        while (end < cols && this.pieceKindAt(r, end) === k) end++;
        if (end - c >= 3) {
          const cells: Coord[] = [];
          for (let x = c; x < end; x++) cells.push({ row: r, col: x });
          runs.push({ orientation: 'h', kind: k, cells });
        }
        c = end;
      }
    }

    // Vertical runs
    for (let c = 0; c < cols; c++) {
      let r = 0;
      while (r < rows) {
        const k = this.pieceKindAt(r, c);
        if (!k) {
          r++;
          continue;
        }
        let end = r + 1;
        while (end < rows && this.pieceKindAt(end, c) === k) end++;
        if (end - r >= 3) {
          const cells: Coord[] = [];
          for (let y = r; y < end; y++) cells.push({ row: y, col: c });
          runs.push({ orientation: 'v', kind: k, cells });
        }
        r = end;
      }
    }

    return runs;
  }

  private key(r: number, c: number) {
    return `${r},${c}`;
  }

  private damageCrate(
    r: number,
    c: number,
    damaged: Array<{ row: number; col: number; remainingHp: number }>,
    cleared: ClearedTileEvent[],
    seen: Set<string>,
  ) {
    if (!this.inBounds(r, c)) return;
    const k = this.key(r, c);
    if (seen.has(k)) return;
    const cell = this.grid[r][c];
    if (cell.crateHp <= 0) return;
    seen.add(k);
    cell.crateHp -= 1;
    damaged.push({ row: r, col: c, remainingHp: cell.crateHp });
    if (cell.crateHp === 0) {
      this.recordGoal('crate', 1);
      cleared.push({ row: r, col: c, uid: -1, kind: 'crate' });
      this.score += 120;
    }
  }

  private expandPowerUpBlast(
    r: number,
    c: number,
    powerUp: PowerUpKind,
    targetKind: PieceKind | undefined,
    toClear: Set<string>,
    blasts: BlastEffectEvent[],
    damagedCrates: Array<{ row: number; col: number; remainingHp: number }>,
    cleared: ClearedTileEvent[],
    crateSeen: Set<string>,
    triggered: Set<string>,
  ) {
    const tKey = this.key(r, c);
    if (triggered.has(tKey)) return;
    triggered.add(tKey);

    const { rows, cols } = this.level;
    blasts.push({ kind: powerUp, row: r, col: c, targetKind });

    const queueHit = (nr: number, nc: number) => {
      if (!this.inBounds(nr, nc)) return;
      const cell = this.grid[nr][nc];
      if (cell.crateHp > 0) {
        this.damageCrate(nr, nc, damagedCrates, cleared, crateSeen);
        return;
      }
      if (!cell.item || cell.item.type !== 'piece') return;
      const nk = this.key(nr, nc);
      toClear.add(nk);
      if (cell.item.powerUp && !triggered.has(nk)) {
        this.expandPowerUpBlast(
          nr,
          nc,
          cell.item.powerUp,
          cell.item.kind,
          toClear,
          blasts,
          damagedCrates,
          cleared,
          crateSeen,
          triggered,
        );
      }
    };

    if (powerUp === 'row') {
      for (let x = 0; x < cols; x++) queueHit(r, x);
    } else if (powerUp === 'col') {
      for (let y = 0; y < rows; y++) queueHit(y, c);
    } else if (powerUp === 'bomb') {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          queueHit(r + dy, c + dx);
        }
      }
    } else if (powerUp === 'bull') {
      const kindToSweep =
        targetKind ??
        this.level.kinds[Math.floor(Math.random() * this.level.kinds.length)];
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const item = this.grid[y][x].item;
          if (item && item.type === 'piece' && item.kind === kindToSweep) {
            queueHit(y, x);
            // Crates orthogonally touching cleared pieces also crack!
            this.damageCrate(y - 1, x, damagedCrates, cleared, crateSeen);
            this.damageCrate(y + 1, x, damagedCrates, cleared, crateSeen);
            this.damageCrate(y, x - 1, damagedCrates, cleared, crateSeen);
            this.damageCrate(y, x + 1, damagedCrates, cleared, crateSeen);
          }
        }
      }
    }
  }

  /**
   * Double-tap a power-up tile directly to fire it in place (classic Royal Match QoL!).
   */
  activatePowerUp(coord: Coord): MoveResult {
    if (!this.inBounds(coord.row, coord.col)) {
      return { valid: false, waves: [], shuffled: false, won: false };
    }
    const cell = this.grid[coord.row][coord.col];
    if (cell.crateHp > 0 || !cell.item || cell.item.type !== 'piece' || !cell.item.powerUp) {
      return { valid: false, waves: [], shuffled: false, won: false };
    }

    this.pushUndo();
    this.movesMade += 1;
    const pKind = cell.item.powerUp;
    const pieceKind = cell.item.kind;

    const firstWave = this.executeSpecialWave([
      { row: coord.row, col: coord.col, powerUp: pKind, targetKind: pieceKind },
    ]);
    const waves: ResolutionWave[] = [firstWave, ...this.resolveCascades(2)];

    let shuffled = false;
    if (!this.isWon() && this.findValidMoves().length === 0) {
      this.shufflePieces();
      shuffled = true;
    }

    return { valid: true, waves, shuffled, won: this.isWon() };
  }

  attemptSwap(from: Coord, to: Coord): MoveResult {
    if (!this.inBounds(from.row, from.col) || !this.inBounds(to.row, to.col)) {
      return { valid: false, waves: [], shuffled: false, won: false };
    }
    const dr = Math.abs(from.row - to.row);
    const dc = Math.abs(from.col - to.col);
    if (dr + dc !== 1) {
      return { valid: false, waves: [], shuffled: false, won: false };
    }

    const cellA = this.grid[from.row][from.col];
    const cellB = this.grid[to.row][to.col];
    if (cellA.crateHp > 0 || cellB.crateHp > 0 || !cellA.item || !cellB.item) {
      return { valid: false, waves: [], shuffled: false, won: false };
    }

    const itemA = cellA.item;
    const itemB = cellB.item;

    // Check Power-Up + Power-Up or Bull + Piece swap!
    const isPowerA = itemA.type === 'piece' && itemA.powerUp !== null;
    const isPowerB = itemB.type === 'piece' && itemB.powerUp !== null;
    const isBullSwap =
      (itemA.type === 'piece' && itemA.powerUp === 'bull' && itemB.type === 'piece') ||
      (itemB.type === 'piece' && itemB.powerUp === 'bull' && itemA.type === 'piece');
    const isDoublePower = isPowerA && isPowerB;

    if (isBullSwap || isDoublePower) {
      this.pushUndo();
      this.movesMade += 1;
      const waves: ResolutionWave[] = [];
      if (
        itemA.type === 'piece' &&
        itemA.powerUp === 'bull' &&
        itemB.type === 'piece' &&
        itemB.powerUp === 'bull'
      ) {
        // Double Bull: sweep every open piece on the board!
        waves.push(this.executeBoardSweep(to.row, to.col));
      } else if (isBullSwap && itemA.type === 'piece' && itemB.type === 'piece') {
        const bullPos = itemA.powerUp === 'bull' ? from : to;
        const targetKind = itemA.powerUp === 'bull' ? itemB.kind : itemA.kind;
        waves.push(
          this.executeSpecialWave([
            { row: bullPos.row, col: bullPos.col, powerUp: 'bull', targetKind },
          ]),
        );
      } else if (isDoublePower && itemA.type === 'piece' && itemB.type === 'piece') {
        const aP = itemA.powerUp!;
        const bP = itemB.powerUp!;
        if (aP === 'bomb' && bP === 'bomb') {
          waves.push(this.executeAreaBlast(to.row, to.col, 2));
        } else if (aP === 'bomb' || bP === 'bomb') {
          waves.push(this.executeMegaCross(to.row, to.col));
        } else {
          waves.push(
            this.executeSpecialWave([
              { row: to.row, col: to.col, powerUp: 'row' },
              { row: to.row, col: to.col, powerUp: 'col' },
            ]),
          );
        }
      }
      waves.push(...this.resolveCascades(2));
      let shuffled = false;
      if (!this.isWon() && this.findValidMoves().length === 0) {
        this.shufflePieces();
        shuffled = true;
      }
      return { valid: true, waves, shuffled, won: this.isWon() };
    }

    // Perform tentative swap
    cellA.item = itemB;
    cellB.item = itemA;

    const runs = this.findRuns();
    // Allow swapping a goat/treasure directly down onto the exit mat? Only if match exists OR drops onto bottom exit!
    const directDropRescue =
      ((itemA.type === 'drop' && to.row === this.level.rows - 1 && this.level.exitCols.includes(to.col)) ||
        (itemB.type === 'drop' && from.row === this.level.rows - 1 && this.level.exitCols.includes(from.col)));

    if (runs.length === 0 && !directDropRescue) {
      // Revert invalid swap
      cellA.item = itemA;
      cellB.item = itemB;
      return { valid: false, waves: [], shuffled: false, won: false };
    }

    // Valid swap! Commit snapshot before clearing
    cellA.item = itemA;
    cellB.item = itemB;
    this.pushUndo();
    cellA.item = itemB;
    cellB.item = itemA;
    this.movesMade += 1;

    const waves: ResolutionWave[] = [];
    if (runs.length > 0) {
      waves.push(this.resolveMatchWave(runs, 1, [from, to]));
    } else {
      // Direct goat/treasure exit rescue
      const emptyWave: ResolutionWave = {
        combo: 1,
        cleared: [],
        cratesDamaged: [],
        powerUpsSpawned: [],
        blasts: [],
        rescued: [],
        falls: [],
      };
      this.collectBottomDrops(emptyWave.rescued);
      this.applyGravityAndRefill(emptyWave.falls);
      waves.push(emptyWave);
    }

    waves.push(...this.resolveCascades(2));

    let shuffled = false;
    if (!this.isWon() && this.findValidMoves().length === 0) {
      this.shufflePieces();
      shuffled = true;
    }

    return { valid: true, waves, shuffled, won: this.isWon() };
  }

  private executeBoardSweep(originR: number, originC: number): ResolutionWave {
    const cleared: ClearedTileEvent[] = [];
    const cratesDamaged: Array<{ row: number; col: number; remainingHp: number }> = [];
    const blasts: BlastEffectEvent[] = [{ kind: 'bull', row: originR, col: originC }];
    const crateSeen = new Set<string>();
    const rescued: Array<{ row: number; col: number; kind: DropItemKind; uid: number }> = [];
    const falls: DropFallEvent[] = [];

    for (let r = 0; r < this.level.rows; r++) {
      for (let c = 0; c < this.level.cols; c++) {
        const cell = this.grid[r][c];
        if (cell.crateHp > 0) {
          this.damageCrate(r, c, cratesDamaged, cleared, crateSeen);
        } else if (cell.item && cell.item.type === 'piece') {
          this.recordGoal(cell.item.kind, 1);
          cleared.push({ row: r, col: c, uid: cell.item.uid, kind: cell.item.kind });
          cell.item = null;
          this.score += 60;
        }
      }
    }

    this.collectBottomDrops(rescued);
    this.applyGravityAndRefill(falls);
    return { combo: 1, cleared, cratesDamaged, powerUpsSpawned: [], blasts, rescued, falls };
  }

  private executeAreaBlast(centerR: number, centerC: number, radius: number): ResolutionWave {
    const toClear = new Set<string>();
    const blasts: BlastEffectEvent[] = [{ kind: 'bomb', row: centerR, col: centerC }];
    const cratesDamaged: Array<{ row: number; col: number; remainingHp: number }> = [];
    const cleared: ClearedTileEvent[] = [];
    const crateSeen = new Set<string>();
    const triggered = new Set<string>();

    for (let dr = -radius; dr <= radius; dr++) {
      for (let dc = -radius; dc <= radius; dc++) {
        const r = centerR + dr;
        const c = centerC + dc;
        if (!this.inBounds(r, c)) continue;
        const cell = this.grid[r][c];
        if (cell.crateHp > 0) {
          this.damageCrate(r, c, cratesDamaged, cleared, crateSeen);
        } else if (cell.item && cell.item.type === 'piece') {
          toClear.add(this.key(r, c));
          if (cell.item.powerUp) {
            this.expandPowerUpBlast(
              r,
              c,
              cell.item.powerUp,
              cell.item.kind,
              toClear,
              blasts,
              cratesDamaged,
              cleared,
              crateSeen,
              triggered,
            );
          }
        }
      }
    }

    return this.finishBlastWave(toClear, blasts, cratesDamaged, cleared, 1);
  }

  private executeMegaCross(centerR: number, centerC: number): ResolutionWave {
    const toClear = new Set<string>();
    const blasts: BlastEffectEvent[] = [
      { kind: 'cross', row: centerR, col: centerC },
    ];
    const cratesDamaged: Array<{ row: number; col: number; remainingHp: number }> = [];
    const cleared: ClearedTileEvent[] = [];
    const crateSeen = new Set<string>();

    for (let offset = -1; offset <= 1; offset++) {
      const r = centerR + offset;
      if (r >= 0 && r < this.level.rows) {
        for (let c = 0; c < this.level.cols; c++) {
          if (this.grid[r][c].crateHp > 0) {
            this.damageCrate(r, c, cratesDamaged, cleared, crateSeen);
          } else if (this.grid[r][c].item?.type === 'piece') {
            toClear.add(this.key(r, c));
          }
        }
      }
      const c = centerC + offset;
      if (c >= 0 && c < this.level.cols) {
        for (let row = 0; row < this.level.rows; row++) {
          if (this.grid[row][c].crateHp > 0) {
            this.damageCrate(row, c, cratesDamaged, cleared, crateSeen);
          } else if (this.grid[row][c].item?.type === 'piece') {
            toClear.add(this.key(row, c));
          }
        }
      }
    }

    return this.finishBlastWave(toClear, blasts, cratesDamaged, cleared, 1);
  }

  private executeSpecialWave(
    seeds: Array<{ row: number; col: number; powerUp: PowerUpKind; targetKind?: PieceKind }>,
  ): ResolutionWave {
    const toClear = new Set<string>();
    const blasts: BlastEffectEvent[] = [];
    const cratesDamaged: Array<{ row: number; col: number; remainingHp: number }> = [];
    const cleared: ClearedTileEvent[] = [];
    const crateSeen = new Set<string>();
    const triggered = new Set<string>();

    for (const s of seeds) {
      toClear.add(this.key(s.row, s.col));
      this.expandPowerUpBlast(
        s.row,
        s.col,
        s.powerUp,
        s.targetKind,
        toClear,
        blasts,
        cratesDamaged,
        cleared,
        crateSeen,
        triggered,
      );
    }

    return this.finishBlastWave(toClear, blasts, cratesDamaged, cleared, 1);
  }

  private finishBlastWave(
    toClear: Set<string>,
    blasts: BlastEffectEvent[],
    cratesDamaged: Array<{ row: number; col: number; remainingHp: number }>,
    cleared: ClearedTileEvent[],
    combo: number,
  ): ResolutionWave {
    toClear.forEach((k) => {
      const [r, c] = k.split(',').map(Number);
      const cell = this.grid[r][c];
      if (cell.item && cell.item.type === 'piece') {
        this.recordGoal(cell.item.kind, 1);
        cleared.push({
          row: r,
          col: c,
          uid: cell.item.uid,
          kind: cell.item.kind,
          powerUp: cell.item.powerUp,
        });
        cell.item = null;
        this.score += 50 * combo;
      }
    });

    const rescued: Array<{ row: number; col: number; kind: DropItemKind; uid: number }> = [];
    const falls: DropFallEvent[] = [];
    this.collectBottomDrops(rescued);
    this.applyGravityAndRefill(falls);

    return {
      combo,
      cleared,
      cratesDamaged,
      powerUpsSpawned: [],
      blasts,
      rescued,
      falls,
    };
  }

  private resolveMatchWave(
    runs: MatchRun[],
    combo: number,
    preferredCoords: Coord[],
  ): ResolutionWave {
    if (combo > this.maxCombo) this.maxCombo = combo;

    const toClear = new Set<string>();
    const blasts: BlastEffectEvent[] = [];
    const cratesDamaged: Array<{ row: number; col: number; remainingHp: number }> = [];
    const cleared: ClearedTileEvent[] = [];
    const crateSeen = new Set<string>();
    const triggered = new Set<string>();
    const powerUpsSpawned: SpawnedPowerUpEvent[] = [];

    // Group intersecting runs of the same kind so L/T shapes spawn Hay Bombs!
    const usedRuns = new Set<number>();
    const spawns = new Map<string, { powerUp: PowerUpKind; kind: PieceKind }>();

    for (let i = 0; i < runs.length; i++) {
      if (usedRuns.has(i)) continue;
      const group: MatchRun[] = [runs[i]];
      usedRuns.add(i);
      const groupCells = new Set(runs[i].cells.map((p) => this.key(p.row, p.col)));

      let expanded = true;
      while (expanded) {
        expanded = false;
        for (let j = 0; j < runs.length; j++) {
          if (usedRuns.has(j) || runs[j].kind !== runs[i].kind) continue;
          if (runs[j].cells.some((p) => groupCells.has(this.key(p.row, p.col)))) {
            usedRuns.add(j);
            group.push(runs[j]);
            runs[j].cells.forEach((p) => groupCells.add(this.key(p.row, p.col)));
            expanded = true;
          }
        }
      }

      // Mark all cells in group for clearing
      groupCells.forEach((k) => toClear.add(k));

      // Decide if this group earns a Royal Match-style on-board Power-Up!
      const longestRun = Math.max(...group.map((g) => g.cells.length));
      const hasH = group.some((g) => g.orientation === 'h');
      const hasV = group.some((g) => g.orientation === 'v');

      let spawnKind: PowerUpKind | null = null;
      if (longestRun >= 5) {
        spawnKind = 'bull';
      } else if (hasH && hasV) {
        spawnKind = 'bomb';
      } else if (longestRun === 4) {
        spawnKind = group[0].orientation === 'h' ? 'row' : 'col';
      }

      if (spawnKind) {
        const candidateKeys = Array.from(groupCells);
        let chosen = candidateKeys[Math.floor(candidateKeys.length / 2)];
        for (const pref of preferredCoords) {
          const pk = this.key(pref.row, pref.col);
          if (groupCells.has(pk)) {
            chosen = pk;
            break;
          }
        }
        spawns.set(chosen, { powerUp: spawnKind, kind: runs[i].kind });
      }
    }

    // Damage orthogonally adjacent crates for every matched tile
    toClear.forEach((k) => {
      const [r, c] = k.split(',').map(Number);
      this.damageCrate(r - 1, c, cratesDamaged, cleared, crateSeen);
      this.damageCrate(r + 1, c, cratesDamaged, cleared, crateSeen);
      this.damageCrate(r, c - 1, cratesDamaged, cleared, crateSeen);
      this.damageCrate(r, c + 1, cratesDamaged, cleared, crateSeen);
    });

    // Trigger any existing power-ups caught inside the matched cells
    Array.from(toClear).forEach((k) => {
      const [r, c] = k.split(',').map(Number);
      const item = this.grid[r][c].item;
      if (item && item.type === 'piece' && item.powerUp && !spawns.has(k)) {
        this.expandPowerUpBlast(
          r,
          c,
          item.powerUp,
          item.kind,
          toClear,
          blasts,
          cratesDamaged,
          cleared,
          crateSeen,
          triggered,
        );
      }
    });

    // Clear matched tiles (keeping spawn cells to receive newly forged power-ups!)
    toClear.forEach((k) => {
      const [r, c] = k.split(',').map(Number);
      const cell = this.grid[r][c];
      if (!cell.item || cell.item.type !== 'piece') return;

      const spawnInfo = spawns.get(k);
      if (spawnInfo) {
        this.recordGoal(cell.item.kind, 1);
        cleared.push({
          row: r,
          col: c,
          uid: cell.item.uid,
          kind: cell.item.kind,
        });
        const newUid = this.nextUid++;
        cell.item = {
          uid: newUid,
          type: 'piece',
          kind: spawnInfo.kind,
          powerUp: spawnInfo.powerUp,
        };
        powerUpsSpawned.push({
          row: r,
          col: c,
          uid: newUid,
          powerUp: spawnInfo.powerUp,
          kind: spawnInfo.kind,
        });
        this.score += 150 * combo;
      } else {
        this.recordGoal(cell.item.kind, 1);
        cleared.push({
          row: r,
          col: c,
          uid: cell.item.uid,
          kind: cell.item.kind,
          powerUp: cell.item.powerUp,
        });
        cell.item = null;
        this.score += 45 * combo;
      }
    });

    const rescued: Array<{ row: number; col: number; kind: DropItemKind; uid: number }> = [];
    const falls: DropFallEvent[] = [];
    this.collectBottomDrops(rescued);
    this.applyGravityAndRefill(falls);

    return {
      combo,
      cleared,
      cratesDamaged,
      powerUpsSpawned,
      blasts,
      rescued,
      falls,
    };
  }

  private collectBottomDrops(
    rescued: Array<{ row: number; col: number; kind: DropItemKind; uid: number }>,
  ) {
    const bottom = this.level.rows - 1;
    for (const c of this.level.exitCols) {
      const cell = this.grid[bottom][c];
      if (cell.item && cell.item.type === 'drop') {
        this.recordGoal(cell.item.kind, 1);
        rescued.push({ row: bottom, col: c, kind: cell.item.kind, uid: cell.item.uid });
        cell.item = null;
        this.score += 500;
      }
    }
  }

  private applyGravityAndRefill(falls: DropFallEvent[]) {
    const { rows, cols } = this.level;

    // 1. Vertical column drops
    for (let c = 0; c < cols; c++) {
      for (let r = rows - 1; r >= 0; r--) {
        const cell = this.grid[r][c];
        if (cell.crateHp > 0 || cell.item !== null) continue;

        // Look straight up for the nearest falling item (stops if blocked by a solid crate!)
        for (let srcR = r - 1; srcR >= 0; srcR--) {
          const src = this.grid[srcR][c];
          if (src.crateHp > 0) break;
          if (src.item !== null) {
            cell.item = src.item;
            src.item = null;
            falls.push({
              uid: cell.item.uid,
              fromRow: srcR,
              fromCol: c,
              toRow: r,
              toCol: c,
              isNew: false,
            });
            break;
          }
        }
      }
    }

    // 2. Gentle diagonal slide-in to fill cells tucked beneath unbroken crates
    let slid = true;
    while (slid) {
      slid = false;
      for (let r = rows - 1; r >= 1; r--) {
        for (let c = 0; c < cols; c++) {
          const cell = this.grid[r][c];
          if (cell.crateHp > 0 || cell.item !== null) continue;
          const up = this.grid[r - 1][c];
          if (up.crateHp === 0) continue; // Only slide diagonally when straight-above is blocked by a crate!

          for (const dc of [-1, 1]) {
            const sc = c + dc;
            if (!this.inBounds(r - 1, sc)) continue;
            const diag = this.grid[r - 1][sc];
            if (diag.crateHp === 0 && diag.item !== null) {
              cell.item = diag.item;
              diag.item = null;
              falls.push({
                uid: cell.item.uid,
                fromRow: r - 1,
                fromCol: sc,
                toRow: r,
                toCol: c,
                isNew: false,
              });
              slid = true;
              break;
            }
          }
        }
      }
    }

    // 3. Re-run vertical drop for any holes left by diagonal slides
    for (let c = 0; c < cols; c++) {
      for (let r = rows - 1; r >= 0; r--) {
        const cell = this.grid[r][c];
        if (cell.crateHp > 0 || cell.item !== null) continue;
        for (let srcR = r - 1; srcR >= 0; srcR--) {
          const src = this.grid[srcR][c];
          if (src.crateHp > 0) break;
          if (src.item !== null) {
            cell.item = src.item;
            src.item = null;
            falls.push({
              uid: cell.item.uid,
              fromRow: srcR,
              fromCol: c,
              toRow: r,
              toCol: c,
              isNew: false,
            });
            break;
          }
        }
      }
    }

    // 4. Spawn fresh tumbling farm pieces from above the board frame!
    for (let c = 0; c < cols; c++) {
      let spawnOffset = 1;
      for (let r = rows - 1; r >= 0; r--) {
        const cell = this.grid[r][c];
        if (cell.crateHp > 0) break; // Crates cap direct top refill until cleared
        if (cell.item === null) {
          const pick =
            this.level.kinds[Math.floor(Math.random() * this.level.kinds.length)];
          const uid = this.nextUid++;
          cell.item = { uid, type: 'piece', kind: pick, powerUp: null };
          falls.push({
            uid,
            fromRow: -spawnOffset,
            fromCol: c,
            toRow: r,
            toCol: c,
            isNew: true,
            itemKind: pick,
          });
          spawnOffset++;
        }
      }
    }
  }

  private resolveCascades(startCombo: number): ResolutionWave[] {
    const waves: ResolutionWave[] = [];
    let combo = startCombo;

    for (let safety = 0; safety < 18; safety++) {
      // Check if a drop item landed on the bottom mat from the previous fall
      const rescued: Array<{ row: number; col: number; kind: DropItemKind; uid: number }> = [];
      this.collectBottomDrops(rescued);
      if (rescued.length > 0) {
        const rescueFalls: DropFallEvent[] = [];
        this.applyGravityAndRefill(rescueFalls);
        waves.push({
          combo,
          cleared: [],
          cratesDamaged: [],
          powerUpsSpawned: [],
          blasts: [],
          rescued,
          falls: rescueFalls,
        });
        continue;
      }

      const runs = this.findRuns();
      if (runs.length === 0) break;
      waves.push(this.resolveMatchWave(runs, combo, []));
      combo++;
    }

    return waves;
  }

  findValidMoves(): SwapMove[] {
    const { rows, cols } = this.level;
    const moves: SwapMove[] = [];

    const check = (r1: number, c1: number, r2: number, c2: number) => {
      if (!this.inBounds(r1, c1) || !this.inBounds(r2, c2)) return;
      const a = this.grid[r1][c1];
      const b = this.grid[r2][c2];
      if (a.crateHp > 0 || b.crateHp > 0 || !a.item || !b.item) return;

      const pA = a.item.type === 'piece' && a.item.powerUp !== null;
      const pB = b.item.type === 'piece' && b.item.powerUp !== null;
      if ((pA && pB) || (a.item.type === 'piece' && a.item.powerUp === 'bull' && b.item.type === 'piece') || (b.item.type === 'piece' && b.item.powerUp === 'bull' && a.item.type === 'piece')) {
        moves.push({ from: { row: r1, col: c1 }, to: { row: r2, col: c2 } });
        return;
      }

      const tmp = a.item;
      a.item = b.item;
      b.item = tmp;
      const valid = this.findRuns().length > 0;
      b.item = a.item;
      a.item = tmp;
      if (valid) {
        moves.push({ from: { row: r1, col: c1 }, to: { row: r2, col: c2 } });
      }
    };

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        check(r, c, r, c + 1);
        check(r, c, r + 1, c);
      }
    }
    return moves;
  }

  findBestHint(): SwapMove | null {
    const moves = this.findValidMoves();
    if (moves.length === 0) return null;
    // Prefer a swap involving a power-up!
    for (const m of moves) {
      const a = this.grid[m.from.row][m.from.col].item;
      const b = this.grid[m.to.row][m.to.col].item;
      if ((a?.type === 'piece' && a.powerUp) || (b?.type === 'piece' && b.powerUp)) {
        return m;
      }
    }
    return moves[0];
  }

  shufflePieces() {
    const coords: Coord[] = [];
    const kinds: PieceKind[] = [];
    for (let r = 0; r < this.level.rows; r++) {
      for (let c = 0; c < this.level.cols; c++) {
        const cell = this.grid[r][c];
        if (cell.crateHp === 0 && cell.item && cell.item.type === 'piece' && !cell.item.powerUp) {
          coords.push({ row: r, col: c });
          kinds.push(cell.item.kind);
        }
      }
    }
    for (let attempt = 0; attempt < 15; attempt++) {
      for (let i = kinds.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
      }
      coords.forEach((p, idx) => {
        const item = this.grid[p.row][p.col].item;
        if (item && item.type === 'piece') item.kind = kinds[idx];
      });
      if (this.findRuns().length === 0 && this.findValidMoves().length > 0) {
        return;
      }
    }
  }
}
