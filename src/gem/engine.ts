import { GEM_LEVELS } from './levels';
import { mulberry32Next } from './rng';
import {
  GEM_COLORS,
  type BlastEvent,
  type BoardCell,
  type BoosterKind,
  type CellCoord,
  type CellPiece,
  type ClearedGemEvent,
  type DropKind,
  type FallEvent,
  type GemColor,
  type GemMoveResult,
  type GemPower,
  type GemSwap,
  type GemTile,
  type GemWave,
  type GoalKind,
  type GoalState,
  type LevelDef,
  type ScoutFlightEvent,
  type SpawnedPowerEvent,
} from './types';

interface MatchRun {
  orientation: 'h' | 'v';
  color: GemColor;
  cells: CellCoord[];
}

interface SquareMatch {
  color: GemColor;
  cells: CellCoord[];
}

interface Snapshot {
  grid: BoardCell[][];
  counts: Record<GoalKind, number>;
  score: number;
  moves: number;
  maxCombo: number;
  nextId: number;
  rngState: number;
  tideHeight: number;
  tideCounter: number;
}

const MAX_UNDO = 40;

function emptyCounts(): Record<GoalKind, number> {
  return {
    ruby: 0,
    sapphire: 0,
    emerald: 0,
    topaz: 0,
    amethyst: 0,
    crate: 0,
    plate: 0,
    barnacle: 0,
    lantern: 0,
    treasure: 0,
    bottle: 0,
  };
}

export class GemEngine {
  private levelIndex = 0;
  private level: LevelDef = GEM_LEVELS[0];
  private grid: BoardCell[][] = [];
  private counts: Record<GoalKind, number> = emptyCounts();
  private nextId = 1;
  private score = 0;
  private moves = 0;
  private bonusMoves = 0;
  private maxCombo = 0;
  private undoStack: Snapshot[] = [];
  private rngState = (Date.now() >>> 0) || 0x9e3779b9;
  private customSeed: number | null = null;
  private customLevel: LevelDef | null = null;
  private tideHeight = 0;
  private tideCounter = 0;

  private rand(): number {
    const r = mulberry32Next(this.rngState);
    this.rngState = r.nextState;
    return r.value;
  }

  getTideHeight(): number {
    return this.tideHeight;
  }

  getTideCountdown(): number {
    if (!this.level.tideEvery || this.level.tideEvery <= 0) return 0;
    return Math.max(1, this.level.tideEvery - this.tideCounter);
  }

  isDailyLevel(): boolean {
    return this.customLevel !== null;
  }

  loadCustomLevel(level: LevelDef, seed: number) {
    this.customLevel = level;
    this.customSeed = seed >>> 0;
    this.level = level;
    this.rngState = this.customSeed || 0x9e3779b9;
    this.initBoard();
  }

  constructor() {
    this.loadLevel(0);
  }

  get rows(): number {
    return this.level.rows;
  }

  get cols(): number {
    return this.level.cols;
  }

  getLevel(): LevelDef {
    return this.level;
  }

  getLevelIndex(): number {
    return this.levelIndex;
  }

  loadLevel(index: number) {
    this.customLevel = null;
    this.customSeed = null;
    this.levelIndex = Math.max(0, Math.min(GEM_LEVELS.length - 1, index));
    this.level = GEM_LEVELS[this.levelIndex];
    this.rngState = ((Date.now() ^ Math.imul(this.levelIndex + 1, 2654435761)) >>> 0) || 0x9e3779b9;
    this.initBoard();
  }

  private initBoard() {
    this.nextId = 1;
    this.score = 0;
    this.moves = 0;
    this.bonusMoves = 0;
    this.maxCombo = 0;
    this.undoStack = [];
    this.counts = emptyCounts();
    this.tideHeight = this.level.tideEvery ? 1 : 0;
    this.tideCounter = 0;

    this.grid = Array.from({ length: this.level.rows }, (_, r) =>
      Array.from({ length: this.level.cols }, (_, c) => ({
        row: r,
        col: c,
        crateHp: 0,
        plateHp: 0,
        barnacleHp: 0,
        piece: null,
      })),
    );

    for (const [r, c, hp] of this.level.crates) {
      if (this.inBounds(r, c)) this.grid[r][c].crateHp = hp;
    }

    for (const [r, c] of this.level.plates) {
      if (this.inBounds(r, c) && this.grid[r][c].crateHp === 0) {
        this.grid[r][c].plateHp = 1;
      }
    }

    for (const [r, c, drop] of this.level.drops) {
      if (this.inBounds(r, c) && this.grid[r][c].crateHp === 0) {
        this.grid[r][c].piece = { id: this.nextId++, kind: 'drop', drop };
      }
    }

    for (const [r, c] of this.level.barnacles ?? []) {
      if (this.inBounds(r, c) && this.grid[r][c].crateHp === 0) {
        this.grid[r][c].barnacleHp = 1;
      }
    }

    // Fill open slots with ZERO starting 3-in-a-row AND zero starting 2x2 squares
    for (let r = 0; r < this.level.rows; r++) {
      for (let c = 0; c < this.level.cols; c++) {
        const cell = this.grid[r][c];
        if (cell.crateHp > 0 || cell.piece !== null) continue;
        const forbidden = new Set<GemColor>();
        const l1 = this.gemColorAt(r, c - 1);
        const l2 = this.gemColorAt(r, c - 2);
        if (l1 && l1 === l2) forbidden.add(l1);
        const u1 = this.gemColorAt(r - 1, c);
        const u2 = this.gemColorAt(r - 2, c);
        if (u1 && u1 === u2) forbidden.add(u1);
        // Prevent accidental starting 2x2 square
        const ul = this.gemColorAt(r - 1, c - 1);
        if (l1 && u1 && ul && l1 === u1 && u1 === ul) forbidden.add(l1);

        const choices = GEM_COLORS.filter((color) => !forbidden.has(color));
        const pick = choices[Math.floor(this.rand() * choices.length)] ?? GEM_COLORS[0];
        cell.piece = { id: this.nextId++, kind: 'gem', color: pick, power: null };
      }
    }

    if (this.levelIndex === 0) {
      this.seedOpeningScoutMove();
    }

    if (this.findValidMoves().length === 0) {
      this.shuffle();
    }
  }

  private seedOpeningScoutMove() {
    // Seed an inviting 2x2 Ruby Scout swap right in the sunlit center plates!
    // (3,3)=ruby, (3,4)=ruby, (4,3)=ruby, (4,4)=sapphire, (4,5)=ruby
    // Swapping (4,5) left into (4,4) immediately forms a 2x2 Homing Scout!
    const safeSet = (r: number, c: number, color: GemColor) => {
      if (!this.inBounds(r, c)) return;
      const cell = this.grid[r][c];
      if (cell.crateHp === 0 && cell.piece?.kind === 'gem') {
        cell.piece.color = color;
      }
    };
    const isSafeAt = (r: number, c: number, color: GemColor): boolean => {
      const k = (rr: number, cc: number) =>
        rr === r && cc === c ? color : this.gemColorAt(rr, cc);
      // Check horizontal triples through (r, c)
      for (const sc of [c - 2, c - 1, c]) {
        const a = k(r, sc), b = k(r, sc + 1), d = k(r, sc + 2);
        if (a && a === b && b === d) return false;
      }
      // Check vertical triples through (r, c)
      for (const sr of [r - 2, r - 1, r]) {
        const a = k(sr, c), b = k(sr + 1, c), d = k(sr + 2, c);
        if (a && a === b && b === d) return false;
      }
      // Check 2x2 squares through (r, c)
      for (const sr of [r - 1, r]) {
        for (const sc of [c - 1, c]) {
          const a = k(sr, sc), b = k(sr, sc + 1), d = k(sr + 1, sc), e = k(sr + 1, sc + 1);
          if (a && a === b && b === d && d === e) return false;
        }
      }
      return true;
    };

    const safeAvoid = (r: number, c: number, avoid: GemColor) => {
      if (!this.inBounds(r, c)) return;
      const cell = this.grid[r][c];
      if (cell.crateHp > 0 || cell.piece?.kind !== 'gem') return;
      if (cell.piece.color !== avoid && isSafeAt(r, c, cell.piece.color)) return;
      for (const candidate of GEM_COLORS) {
        if (candidate !== avoid && isSafeAt(r, c, candidate)) {
          cell.piece.color = candidate;
          return;
        }
      }
    };

    const cr = Math.floor(this.level.rows / 2) - 1;
    const cc = Math.floor(this.level.cols / 2) - 1;

    safeSet(cr, cc, 'ruby');
    safeSet(cr, cc + 1, 'ruby');
    safeSet(cr + 1, cc, 'ruby');
    safeSet(cr + 1, cc + 1, 'sapphire');
    safeSet(cr + 1, cc + 2, 'ruby');

    safeAvoid(cr - 1, cc, 'ruby');
    safeAvoid(cr - 1, cc + 1, 'ruby');
    safeAvoid(cr, cc - 1, 'ruby');
    safeAvoid(cr, cc + 2, 'ruby');
    safeAvoid(cr + 1, cc - 1, 'ruby');
    safeAvoid(cr + 2, cc, 'ruby');
    safeAvoid(cr + 2, cc + 1, 'ruby');
    safeAvoid(cr + 2, cc + 2, 'ruby');
    safeAvoid(cr + 1, cc + 3, 'ruby');
    safeAvoid(cr + 1, cc + 3, 'sapphire');
    safeAvoid(cr + 2, cc + 1, 'sapphire');
    safeAvoid(cr - 1, cc + 1, 'sapphire');
  }

  reset() {
    if (this.customLevel && this.customSeed !== null) {
      this.loadCustomLevel(this.customLevel, this.customSeed);
    } else {
      this.loadLevel(this.levelIndex);
    }
  }

  getGrid(): BoardCell[][] {
    return this.grid;
  }

  getScore(): number {
    return this.score;
  }

  getMoves(): number {
    return this.moves;
  }

  getMovesLimit(): number {
    return this.level.movesLimit + this.bonusMoves;
  }

  getMovesRemaining(): number {
    return Math.max(0, this.getMovesLimit() - this.moves);
  }

  addBonusMovesAndBomb(extraMoves = 5): CellCoord | null {
    this.bonusMoves += extraMoves;
    const candidates: CellCoord[] = [];
    for (let r = 0; r < this.level.rows; r++) {
      for (let c = 0; c < this.level.cols; c++) {
        const cell = this.grid[r][c];
        if (cell.crateHp === 0 && cell.piece?.kind === 'gem' && !cell.piece.power) {
          candidates.push({ row: r, col: c });
        }
      }
    }
    if (candidates.length === 0) return null;
    const pick = candidates[Math.floor(this.rand() * candidates.length)];
    const p = this.grid[pick.row][pick.col].piece;
    if (p?.kind === 'gem') {
      p.power = 'bomb';
    }
    return pick;
  }

  applyBooster(kind: BoosterKind, target?: CellCoord): GemMoveResult {
    if (kind === 'whirl') {
      this.pushUndo();
      this.shuffle();
      return { valid: true, waves: [], shuffled: true, won: this.isWon() };
    }

    if (!target || !this.inBounds(target.row, target.col)) {
      return { valid: false, waves: [], shuffled: false, won: false };
    }

    const cell = this.grid[target.row][target.col];
    if (kind === 'oar' && cell.crateHp === 0 && !cell.piece) {
      return { valid: false, waves: [], shuffled: false, won: false };
    }

    this.pushUndo();
    const toClear = new Set<string>();
    const blasts: BlastEvent[] = [];
    const scouts: ScoutFlightEvent[] = [];
    const cratesDamaged: Array<{ row: number; col: number; remainingHp: number }> = [];
    const platesCleared: CellCoord[] = [];
    const cleared: ClearedGemEvent[] = [];
    const crateSeen = new Set<string>();
    const triggered = new Set<string>();
    const scoutExclude = new Set<string>();

    const hitBoosterCell = (nr: number, nc: number) => {
      if (!this.inBounds(nr, nc)) return;
      const cc = this.grid[nr][nc];
      if (cc.crateHp > 0) {
        this.damageCrate(nr, nc, cratesDamaged, cleared, crateSeen);
        return;
      }
      if (!cc.piece || cc.piece.kind !== 'gem') return;
      const nk = this.key(nr, nc);
      toClear.add(nk);
      if (cc.piece.power && !triggered.has(nk)) {
        this.expandPower(
          nr,
          nc,
          cc.piece.power,
          cc.piece.color,
          toClear,
          blasts,
          scouts,
          cratesDamaged,
          platesCleared,
          cleared,
          crateSeen,
          triggered,
          scoutExclude,
        );
      }
    };

    if (kind === 'oar') {
      if (cell.crateHp > 0) {
        this.damageCrate(target.row, target.col, cratesDamaged, cleared, crateSeen);
      } else if ((cell.barnacleHp ?? 0) > 0) {
        cell.barnacleHp = 0;
        this.counts.barnacle += 1;
      } else {
        hitBoosterCell(target.row, target.col);
        this.clearPlate(target.row, target.col, platesCleared);
      }
    } else if (kind === 'spyglass') {
      // Brass Spyglass: clears up to 2 high-priority goal tiles anywhere on the board!
      const picked = new Set<string>();
      for (let i = 0; i < 2; i++) {
        const tgt = this.chooseScoutTarget(picked);
        if (!tgt) break;
        picked.add(this.key(tgt.row, tgt.col));
        blasts.push({ kind: 'bomb', row: tgt.row, col: tgt.col });
        hitBoosterCell(tgt.row, tgt.col);
        this.clearPlate(tgt.row, tgt.col, platesCleared);
      }
    } else if (kind === 'wave') {
      blasts.push({ kind: 'row', row: target.row, col: target.col });
      for (let x = 0; x < this.level.cols; x++) {
        hitBoosterCell(target.row, x);
      }
    } else if (kind === 'pearl') {
      blasts.push({ kind: 'bomb', row: target.row, col: target.col });
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          hitBoosterCell(target.row + dy, target.col + dx);
        }
      }
    }

    const waves: GemWave[] = [
      this.finishClearWave(toClear, blasts, scouts, cratesDamaged, platesCleared, cleared, [], 1),
      ...this.resolveCascades(2),
    ];

    let shuffled = false;
    if (!this.isWon() && this.findValidMoves().length === 0) {
      this.shuffle();
      shuffled = true;
    }
    return { valid: true, waves, shuffled, won: this.isWon() };
  }

  getMaxCombo(): number {
    return this.maxCombo;
  }

  getUndoDepth(): number {
    return this.undoStack.length;
  }

  getGoals(): GoalState[] {
    return this.level.goals.map((g) => ({
      ...g,
      current: Math.min(g.target, this.counts[g.kind]),
    }));
  }

  isWon(): boolean {
    return this.level.goals.every((g) => this.counts[g.kind] >= g.target);
  }

  inBounds(r: number, c: number): boolean {
    return r >= 0 && r < this.level.rows && c >= 0 && c < this.level.cols;
  }

  private key(r: number, c: number): string {
    return `${r},${c}`;
  }

  private gemColorAt(r: number, c: number): GemColor | null {
    if (!this.inBounds(r, c)) return null;
    const cell = this.grid[r][c];
    if (cell.crateHp > 0 || !cell.piece || cell.piece.kind !== 'gem') return null;
    if (cell.piece.power === 'prism') return null;
    return cell.piece.color;
  }

  private cloneGrid(): BoardCell[][] {
    return this.grid.map((row) =>
      row.map((cell) => ({
        row: cell.row,
        col: cell.col,
        crateHp: cell.crateHp,
        plateHp: cell.plateHp,
        piece: cell.piece ? { ...cell.piece } : null,
      })),
    );
  }

  private pushUndo() {
    this.undoStack.push({
      grid: this.cloneGrid(),
      counts: { ...this.counts },
      score: this.score,
      moves: this.moves,
      maxCombo: this.maxCombo,
      nextId: this.nextId,
      rngState: this.rngState,
      tideHeight: this.tideHeight,
      tideCounter: this.tideCounter,
    });
    if (this.undoStack.length > MAX_UNDO) {
      this.undoStack.shift();
    }
  }

  undo(): boolean {
    const snap = this.undoStack.pop();
    if (!snap) return false;
    this.grid = snap.grid;
    this.counts = snap.counts;
    this.score = snap.score;
    this.moves = snap.moves;
    this.maxCombo = snap.maxCombo;
    this.nextId = snap.nextId;
    this.rngState = snap.rngState;
    this.tideHeight = snap.tideHeight;
    this.tideCounter = snap.tideCounter;
    return true;
  }

  private findRuns(): MatchRun[] {
    const runs: MatchRun[] = [];
    for (let r = 0; r < this.level.rows; r++) {
      let c = 0;
      while (c < this.level.cols) {
        const col = this.gemColorAt(r, c);
        if (!col) {
          c++;
          continue;
        }
        let end = c + 1;
        while (end < this.level.cols && this.gemColorAt(r, end) === col) end++;
        if (end - c >= 3) {
          const cells: CellCoord[] = [];
          for (let x = c; x < end; x++) cells.push({ row: r, col: x });
          runs.push({ orientation: 'h', color: col, cells });
        }
        c = end;
      }
    }
    for (let c = 0; c < this.level.cols; c++) {
      let r = 0;
      while (r < this.level.rows) {
        const col = this.gemColorAt(r, c);
        if (!col) {
          r++;
          continue;
        }
        let end = r + 1;
        while (end < this.level.rows && this.gemColorAt(end, c) === col) end++;
        if (end - r >= 3) {
          const cells: CellCoord[] = [];
          for (let y = r; y < end; y++) cells.push({ row: y, col: c });
          runs.push({ orientation: 'v', color: col, cells });
        }
        r = end;
      }
    }
    return runs;
  }

  private findSquares(): SquareMatch[] {
    const squares: SquareMatch[] = [];
    for (let r = 0; r < this.level.rows - 1; r++) {
      for (let c = 0; c < this.level.cols - 1; c++) {
        const a = this.gemColorAt(r, c);
        if (!a) continue;
        if (
          this.gemColorAt(r, c + 1) === a &&
          this.gemColorAt(r + 1, c) === a &&
          this.gemColorAt(r + 1, c + 1) === a
        ) {
          squares.push({
            color: a,
            cells: [
              { row: r, col: c },
              { row: r, col: c + 1 },
              { row: r + 1, col: c },
              { row: r + 1, col: c + 1 },
            ],
          });
        }
      }
    }
    return squares;
  }

  private hasAnyMatch(): boolean {
    return this.findRuns().length > 0 || this.findSquares().length > 0;
  }

  private mostCommonColor(): GemColor {
    const freq: Record<GemColor, number> = {
      ruby: 0,
      sapphire: 0,
      emerald: 0,
      topaz: 0,
      amethyst: 0,
    };
    for (let r = 0; r < this.level.rows; r++) {
      for (let c = 0; c < this.level.cols; c++) {
        const p = this.grid[r][c].piece;
        if (p?.kind === 'gem' && p.power !== 'prism') freq[p.color]++;
      }
    }
    let best: GemColor = 'ruby';
    for (const color of GEM_COLORS) {
      if (freq[color] > freq[best]) best = color;
    }
    return best;
  }

  private damageCrate(
    r: number,
    c: number,
    cratesDamaged: Array<{ row: number; col: number; remainingHp: number }>,
    cleared: ClearedGemEvent[],
    seen: Set<string>,
  ) {
    if (!this.inBounds(r, c)) return;
    const k = this.key(r, c);
    if (seen.has(k)) return;
    const cell = this.grid[r][c];
    if (cell.crateHp <= 0) return;
    seen.add(k);
    cell.crateHp -= 1;
    cratesDamaged.push({ row: r, col: c, remainingHp: cell.crateHp });
    if (cell.crateHp === 0) {
      this.counts.crate += 1;
      cleared.push({ id: -1, row: r, col: c, color: 'crate', power: null });
      this.score += 110;
    }
  }

  private clearPlate(r: number, c: number, platesCleared: CellCoord[]) {
    if (!this.inBounds(r, c)) return;
    const cell = this.grid[r][c];
    if (cell.plateHp > 0) {
      cell.plateHp = 0;
      this.counts.plate += 1;
      platesCleared.push({ row: r, col: c });
      this.score += 90;
    }
  }

  private chooseScoutTarget(exclude: Set<string>): CellCoord | null {
    // 1. Prioritize crates sitting directly beneath any Lantern/Treasure drop!
    for (let c = 0; c < this.level.cols; c++) {
      let sawDrop = false;
      for (let r = 0; r < this.level.rows; r++) {
        const cell = this.grid[r][c];
        if (cell.piece?.kind === 'drop') sawDrop = true;
        else if (sawDrop && cell.crateHp > 0 && !exclude.has(this.key(r, c))) {
          return { row: r, col: c };
        }
      }
    }

    // 2. Remaining crates
    const crates: CellCoord[] = [];
    const plates: CellCoord[] = [];
    const goalGems: CellCoord[] = [];
    const anyGems: CellCoord[] = [];

    const neededColors = new Set<GemColor>();
    for (const g of this.level.goals) {
      if (
        (g.kind === 'ruby' ||
          g.kind === 'sapphire' ||
          g.kind === 'emerald' ||
          g.kind === 'topaz' ||
          g.kind === 'amethyst') &&
        this.counts[g.kind] < g.target
      ) {
        neededColors.add(g.kind);
      }
    }

    for (let r = 0; r < this.level.rows; r++) {
      for (let c = 0; c < this.level.cols; c++) {
        const k = this.key(r, c);
        if (exclude.has(k)) continue;
        const cell = this.grid[r][c];
        if (cell.crateHp > 0) crates.push({ row: r, col: c });
        else if (cell.plateHp > 0) plates.push({ row: r, col: c });
        else if (cell.piece?.kind === 'gem') {
          if (neededColors.has(cell.piece.color)) goalGems.push({ row: r, col: c });
          else anyGems.push({ row: r, col: c });
        }
      }
    }

    const pickFrom = (arr: CellCoord[]) =>
      arr.length > 0 ? arr[Math.floor(this.rand() * arr.length)] : null;
    return pickFrom(crates) ?? pickFrom(plates) ?? pickFrom(goalGems) ?? pickFrom(anyGems);
  }

  private expandPower(
    r: number,
    c: number,
    power: GemPower,
    targetColor: GemColor | undefined,
    toClear: Set<string>,
    blasts: BlastEvent[],
    scouts: ScoutFlightEvent[],
    cratesDamaged: Array<{ row: number; col: number; remainingHp: number }>,
    platesCleared: CellCoord[],
    cleared: ClearedGemEvent[],
    crateSeen: Set<string>,
    triggered: Set<string>,
    scoutExclude: Set<string>,
  ) {
    const tk = this.key(r, c);
    if (triggered.has(tk)) return;
    triggered.add(tk);

    const hitCell = (nr: number, nc: number) => {
      if (!this.inBounds(nr, nc)) return;
      const cell = this.grid[nr][nc];
      if (cell.crateHp > 0) {
        this.damageCrate(nr, nc, cratesDamaged, cleared, crateSeen);
        return;
      }
      if (!cell.piece || cell.piece.kind !== 'gem') return;
      const nk = this.key(nr, nc);
      toClear.add(nk);
      if (cell.piece.power && !triggered.has(nk)) {
        this.expandPower(
          nr,
          nc,
          cell.piece.power,
          cell.piece.color,
          toClear,
          blasts,
          scouts,
          cratesDamaged,
          platesCleared,
          cleared,
          crateSeen,
          triggered,
          scoutExclude,
        );
      }
    };

    if (power === 'row') {
      blasts.push({ kind: 'row', row: r, col: c });
      for (let x = 0; x < this.level.cols; x++) hitCell(r, x);
    } else if (power === 'col') {
      blasts.push({ kind: 'col', row: r, col: c });
      for (let y = 0; y < this.level.rows; y++) hitCell(y, c);
    } else if (power === 'cross') {
      blasts.push({ kind: 'cross', row: r, col: c });
      for (let x = 0; x < this.level.cols; x++) hitCell(r, x);
      for (let y = 0; y < this.level.rows; y++) hitCell(y, c);
    } else if (power === 'flare') {
      blasts.push({ kind: 'superbomb', row: r, col: c });
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) hitCell(r + dy, c + dx);
      }
    } else if (power === 'conch') {
      const color = targetColor ?? this.mostCommonColor();
      const targets: CellCoord[] = [];
      for (let y = 0; y < this.level.rows; y++) {
        for (let x = 0; x < this.level.cols; x++) {
          const p = this.grid[y][x].piece;
          if (p?.kind === 'gem' && p.power !== 'prism' && p.power !== 'conch' && p.color === color) {
            targets.push({ row: y, col: x });
          }
        }
      }
      blasts.push({ kind: 'prism', row: r, col: c, targetColor: color, targets });
      for (const p of targets) {
        hitCell(p.row, p.col);
        this.clearPlate(p.row, p.col, platesCleared);
        this.damageCrate(p.row - 1, p.col, cratesDamaged, cleared, crateSeen);
        this.damageCrate(p.row + 1, p.col, cratesDamaged, cleared, crateSeen);
        this.damageCrate(p.row, p.col - 1, cratesDamaged, cleared, crateSeen);
        this.damageCrate(p.row, p.col + 1, cratesDamaged, cleared, crateSeen);
      }
    } else if (power === 'bomb') {
      blasts.push({ kind: 'bomb', row: r, col: c });
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) hitCell(r + dy, c + dx);
      }
    } else if (power === 'scout') {
      // Take-off clears the 4 orthogonal neighbors immediately around the Scout...
      for (const [dr, dc] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ]) {
        hitCell(r + dr, c + dc);
      }
      // ...then flies straight to the exact highest-priority goal tile!
      const target = this.chooseScoutTarget(scoutExclude);
      if (target) {
        scoutExclude.add(this.key(target.row, target.col));
        scouts.push({
          fromRow: r,
          fromCol: c,
          toRow: target.row,
          toCol: target.col,
          color: targetColor ?? 'topaz',
          payload: 'none',
        });
        hitCell(target.row, target.col);
        this.clearPlate(target.row, target.col, platesCleared);
      }
    } else if (power === 'prism') {
      const color = targetColor ?? this.mostCommonColor();
      const targets: CellCoord[] = [];
      for (let y = 0; y < this.level.rows; y++) {
        for (let x = 0; x < this.level.cols; x++) {
          const p = this.grid[y][x].piece;
          if (p?.kind === 'gem' && p.power !== 'prism' && p.color === color) {
            targets.push({ row: y, col: x });
          }
        }
      }
      blasts.push({ kind: 'prism', row: r, col: c, targetColor: color, targets });
      for (const p of targets) {
        hitCell(p.row, p.col);
        // Orthogonal crate splash when Prism wipes a gem next to a crate!
        this.damageCrate(p.row - 1, p.col, cratesDamaged, cleared, crateSeen);
        this.damageCrate(p.row + 1, p.col, cratesDamaged, cleared, crateSeen);
        this.damageCrate(p.row, p.col - 1, cratesDamaged, cleared, crateSeen);
        this.damageCrate(p.row, p.col + 1, cratesDamaged, cleared, crateSeen);
      }
    }
  }

  activatePower(coord: CellCoord): GemMoveResult {
    if (!this.inBounds(coord.row, coord.col)) {
      return { valid: false, waves: [], shuffled: false, won: false };
    }
    const cell = this.grid[coord.row][coord.col];
    if (cell.crateHp > 0 || !cell.piece || cell.piece.kind !== 'gem' || !cell.piece.power) {
      return { valid: false, waves: [], shuffled: false, won: false };
    }

    this.pushUndo();
    this.moves++;
    const toClear = new Set<string>([this.key(coord.row, coord.col)]);
    const blasts: BlastEvent[] = [];
    const scouts: ScoutFlightEvent[] = [];
    const cratesDamaged: Array<{ row: number; col: number; remainingHp: number }> = [];
    const platesCleared: CellCoord[] = [];
    const cleared: ClearedGemEvent[] = [];
    const crateSeen = new Set<string>();
    const triggered = new Set<string>();
    const scoutExclude = new Set<string>([this.key(coord.row, coord.col)]);

    this.expandPower(
      coord.row,
      coord.col,
      cell.piece.power,
      cell.piece.power === 'prism' ? this.mostCommonColor() : cell.piece.color,
      toClear,
      blasts,
      scouts,
      cratesDamaged,
      platesCleared,
      cleared,
      crateSeen,
      triggered,
      scoutExclude,
    );

    const waves: GemWave[] = [
      this.finishClearWave(toClear, blasts, scouts, cratesDamaged, platesCleared, cleared, [], 1),
    ];
    waves.push(...this.resolveCascades(2));

    let shuffled = false;
    if (!this.isWon() && this.findValidMoves().length === 0) {
      this.shuffle();
      shuffled = true;
    }
    return { valid: true, waves, shuffled, won: this.isWon() };
  }

  isSubmerged(r: number): boolean {
    return this.tideHeight > 0 && r >= this.level.rows - this.tideHeight;
  }

  attemptSwap(from: CellCoord, to: CellCoord): GemMoveResult {
    if (!this.inBounds(from.row, from.col) || !this.inBounds(to.row, to.col)) {
      return { valid: false, waves: [], shuffled: false, won: false };
    }
    if (Math.abs(from.row - to.row) + Math.abs(from.col - to.col) !== 1) {
      return { valid: false, waves: [], shuffled: false, won: false };
    }
    // Submerged tiles under the Rising Tide cannot be directly swapped (match above them to recede!)
    if (this.isSubmerged(from.row) || this.isSubmerged(to.row)) {
      return { valid: false, waves: [], shuffled: false, won: false };
    }

    const cellA = this.grid[from.row][from.col];
    const cellB = this.grid[to.row][to.col];
    if (
      cellA.crateHp > 0 ||
      cellB.crateHp > 0 ||
      (cellA.barnacleHp ?? 0) > 0 ||
      (cellB.barnacleHp ?? 0) > 0 ||
      !cellA.piece ||
      !cellB.piece
    ) {
      return { valid: false, waves: [], shuffled: false, won: false };
    }

    const pA = cellA.piece;
    const pB = cellB.piece;
    const powA = pA.kind === 'gem' ? pA.power : null;
    const powB = pB.kind === 'gem' ? pB.power : null;
    const isPrismSwap =
      (powA === 'prism' && pB.kind === 'gem') || (powB === 'prism' && pA.kind === 'gem');
    const isDoublePower = powA !== null && powB !== null;

    if (isPrismSwap || isDoublePower) {
      this.pushUndo();
      this.moves++;
      const waves = [
        this.executeComboSwap(from, to, pA as GemTile, pB as GemTile),
        ...this.resolveCascades(2),
      ];
      let shuffled = false;
      if (!this.isWon() && this.findValidMoves().length === 0) {
        this.shuffle();
        shuffled = true;
      }
      return { valid: true, waves, shuffled, won: this.isWon() };
    }

    // Perform tentative swap
    cellA.piece = pB;
    cellB.piece = pA;

    const runs = this.findRuns();
    const squares = this.findSquares();
    const directDropExit =
      (pA.kind === 'drop' &&
        to.row === this.level.rows - 1 &&
        this.level.exitCols.includes(to.col)) ||
      (pB.kind === 'drop' &&
        from.row === this.level.rows - 1 &&
        this.level.exitCols.includes(from.col));

    if (runs.length === 0 && squares.length === 0 && !directDropExit) {
      cellA.piece = pA;
      cellB.piece = pB;
      return { valid: false, waves: [], shuffled: false, won: false };
    }

    // Commit snapshot before mutating
    cellA.piece = pA;
    cellB.piece = pB;
    this.pushUndo();
    cellA.piece = pB;
    cellB.piece = pA;
    this.moves++;

    const waves: GemWave[] = [];
    if (runs.length > 0 || squares.length > 0) {
      waves.push(this.resolveMatchesWave(runs, squares, 1, [from, to]));
    } else {
      const rescued: Array<{ id: number; row: number; col: number; drop: DropKind }> = [];
      this.collectBottomDrops(rescued);
      const falls = this.applyGravityAndRefill();
      waves.push({
        combo: 1,
        points: 500,
        cleared: [],
        cratesDamaged: [],
        platesCleared: [],
        rescued,
        spawned: [],
        blasts: [],
        scouts: [],
        falls,
      });
    }

    waves.push(...this.resolveCascades(2));

    let shuffled = false;
    if (!this.isWon() && this.findValidMoves().length === 0) {
      this.shuffle();
      shuffled = true;
    }

    return { valid: true, waves, shuffled, won: this.isWon() };
  }

  private executeComboSwap(
    from: CellCoord,
    to: CellCoord,
    a: GemTile,
    b: GemTile,
  ): GemWave {
    const toClear = new Set<string>([this.key(from.row, from.col), this.key(to.row, to.col)]);
    const blasts: BlastEvent[] = [];
    const scouts: ScoutFlightEvent[] = [];
    const cratesDamaged: Array<{ row: number; col: number; remainingHp: number }> = [];
    const platesCleared: CellCoord[] = [];
    const cleared: ClearedGemEvent[] = [];
    const crateSeen = new Set<string>();
    const triggered = new Set<string>([this.key(from.row, from.col), this.key(to.row, to.col)]);
    const scoutExclude = new Set<string>([this.key(from.row, from.col), this.key(to.row, to.col)]);

    const hit = (nr: number, nc: number) => {
      if (!this.inBounds(nr, nc)) return;
      const cell = this.grid[nr][nc];
      if (cell.crateHp > 0) {
        this.damageCrate(nr, nc, cratesDamaged, cleared, crateSeen);
        return;
      }
      if (cell.piece?.kind !== 'gem') return;
      const nk = this.key(nr, nc);
      toClear.add(nk);
      if (cell.piece.power && !triggered.has(nk)) {
        this.expandPower(
          nr,
          nc,
          cell.piece.power,
          cell.piece.color,
          toClear,
          blasts,
          scouts,
          cratesDamaged,
          platesCleared,
          cleared,
          crateSeen,
          triggered,
          scoutExclude,
        );
      }
    };

    const pA = a.power;
    const pB = b.power;

    // 1. Prism + Prism: Grand Sweep!
    if (pA === 'prism' && pB === 'prism') {
      blasts.push({ kind: 'sweep', row: to.row, col: to.col });
      for (let r = 0; r < this.level.rows; r++) {
        for (let c = 0; c < this.level.cols; c++) {
          if (this.grid[r][c].crateHp > 0) {
            this.damageCrate(r, c, cratesDamaged, cleared, crateSeen);
          } else if (this.grid[r][c].piece?.kind === 'gem') {
            toClear.add(this.key(r, c));
          }
        }
      }
    }
    // 2. Prism + Power-Up (Row/Col/Bomb/Scout)
    else if (pA === 'prism' || pB === 'prism') {
      const other = pA === 'prism' ? b : a;
      const targetColor = other.color;
      const targets: CellCoord[] = [];
      for (let r = 0; r < this.level.rows; r++) {
        for (let c = 0; c < this.level.cols; c++) {
          const p = this.grid[r][c].piece;
          if (p?.kind === 'gem' && p.power !== 'prism' && p.color === targetColor) {
            targets.push({ row: r, col: c });
          }
        }
      }
      blasts.push({ kind: 'prism', row: to.row, col: to.col, targetColor, targets });

      if (other.power === 'scout') {
        for (let i = 0; i < 5; i++) {
          const tgt = this.chooseScoutTarget(scoutExclude);
          if (!tgt) break;
          scoutExclude.add(this.key(tgt.row, tgt.col));
          scouts.push({
            fromRow: to.row,
            fromCol: to.col,
            toRow: tgt.row,
            toCol: tgt.col,
            color: targetColor,
            payload: 'none',
          });
          hit(tgt.row, tgt.col);
        }
      } else if (other.power === 'row' || other.power === 'col') {
        for (const p of targets) {
          const orient = this.rand() < 0.5 ? 'row' : 'col';
          blasts.push({ kind: orient, row: p.row, col: p.col });
          if (orient === 'row') {
            for (let x = 0; x < this.level.cols; x++) hit(p.row, x);
          } else {
            for (let y = 0; y < this.level.rows; y++) hit(y, p.col);
          }
        }
      } else if (other.power === 'bomb') {
        for (const p of targets) {
          blasts.push({ kind: 'bomb', row: p.row, col: p.col });
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) hit(p.row + dy, p.col + dx);
          }
        }
      } else {
        for (const p of targets) {
          hit(p.row, p.col);
          this.damageCrate(p.row - 1, p.col, cratesDamaged, cleared, crateSeen);
          this.damageCrate(p.row + 1, p.col, cratesDamaged, cleared, crateSeen);
          this.damageCrate(p.row, p.col - 1, cratesDamaged, cleared, crateSeen);
          this.damageCrate(p.row, p.col + 1, cratesDamaged, cleared, crateSeen);
        }
      }
    }
    // 3. Scout + Scout: Trio of Homing Scouts!
    else if (pA === 'scout' && pB === 'scout') {
      for (let i = 0; i < 3; i++) {
        const tgt = this.chooseScoutTarget(scoutExclude);
        if (!tgt) break;
        scoutExclude.add(this.key(tgt.row, tgt.col));
        scouts.push({
          fromRow: to.row,
          fromCol: to.col,
          toRow: tgt.row,
          toCol: tgt.col,
          color: a.color,
          payload: 'none',
        });
        hit(tgt.row, tgt.col);
      }
    }
    // 4. Scout + Bomb / Row / Col: Homing Payload Delivery!
    else if (pA === 'scout' || pB === 'scout') {
      const otherPower = pA === 'scout' ? pB! : pA!;
      const tgt = this.chooseScoutTarget(scoutExclude) ?? to;
      scoutExclude.add(this.key(tgt.row, tgt.col));
      scouts.push({
        fromRow: to.row,
        fromCol: to.col,
        toRow: tgt.row,
        toCol: tgt.col,
        color: pA === 'scout' ? a.color : b.color,
        payload: otherPower === 'bomb' ? 'bomb' : otherPower === 'col' ? 'col' : 'row',
      });
      if (otherPower === 'bomb') {
        blasts.push({ kind: 'bomb', row: tgt.row, col: tgt.col });
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) hit(tgt.row + dy, tgt.col + dx);
        }
      } else if (otherPower === 'col') {
        blasts.push({ kind: 'col', row: tgt.row, col: tgt.col });
        for (let y = 0; y < this.level.rows; y++) hit(y, tgt.col);
      } else {
        blasts.push({ kind: 'row', row: tgt.row, col: tgt.col });
        for (let x = 0; x < this.level.cols; x++) hit(tgt.row, x);
      }
    }
    // 5. Bomb + Bomb: 5x5 Supernova!
    else if (pA === 'bomb' && pB === 'bomb') {
      blasts.push({ kind: 'superbomb', row: to.row, col: to.col });
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) hit(to.row + dy, to.col + dx);
      }
    }
    // 6. Bomb + Row/Col: 3-Row & 3-Col Mega Cross!
    else if (pA === 'bomb' || pB === 'bomb') {
      blasts.push({ kind: 'megacross', row: to.row, col: to.col });
      for (let off = -1; off <= 1; off++) {
        const rr = to.row + off;
        if (rr >= 0 && rr < this.level.rows) {
          for (let c = 0; c < this.level.cols; c++) hit(rr, c);
        }
        const cc = to.col + off;
        if (cc >= 0 && cc < this.level.cols) {
          for (let r = 0; r < this.level.rows; r++) hit(r, cc);
        }
      }
    }
    // 7. Row/Col + Row/Col: Cross Blast!
    else {
      blasts.push({ kind: 'cross', row: to.row, col: to.col });
      for (let c = 0; c < this.level.cols; c++) hit(to.row, c);
      for (let r = 0; r < this.level.rows; r++) hit(r, to.col);
    }

    return this.finishClearWave(
      toClear,
      blasts,
      scouts,
      cratesDamaged,
      platesCleared,
      cleared,
      [],
      1,
    );
  }

  private resolveMatchesWave(
    runs: MatchRun[],
    squares: SquareMatch[],
    combo: number,
    preferred: CellCoord[],
  ): GemWave {
    const toClear = new Set<string>();
    const blasts: BlastEvent[] = [];
    const scouts: ScoutFlightEvent[] = [];
    const cratesDamaged: Array<{ row: number; col: number; remainingHp: number }> = [];
    const platesCleared: CellCoord[] = [];
    const cleared: ClearedGemEvent[] = [];
    const crateSeen = new Set<string>();
    const triggered = new Set<string>();
    const scoutExclude = new Set<string>();
    const spawns = new Map<string, { color: GemColor; power: GemPower }>();

    // First handle line runs (Prism, Bomb L/T, Row/Col Arrow)
    const usedRuns = new Set<number>();
    for (let i = 0; i < runs.length; i++) {
      if (usedRuns.has(i)) continue;
      usedRuns.add(i);
      const group: MatchRun[] = [runs[i]];
      const cells = new Set(runs[i].cells.map((p) => this.key(p.row, p.col)));

      let expanded = true;
      while (expanded) {
        expanded = false;
        for (let j = 0; j < runs.length; j++) {
          if (usedRuns.has(j) || runs[j].color !== runs[i].color) continue;
          if (runs[j].cells.some((p) => cells.has(this.key(p.row, p.col)))) {
            usedRuns.add(j);
            group.push(runs[j]);
            runs[j].cells.forEach((p) => cells.add(this.key(p.row, p.col)));
            expanded = true;
          }
        }
      }

      cells.forEach((k) => toClear.add(k));
      const longest = Math.max(...group.map((g) => g.cells.length));
      const hasH = group.some((g) => g.orientation === 'h');
      const hasV = group.some((g) => g.orientation === 'v');

      let power: GemPower | null = null;
      if (longest >= 6) power = 'conch';
      else if (longest === 5) power = 'prism';
      else if (hasH && hasV && cells.size >= 6 && longest >= 4) power = 'flare';
      else if (hasH && hasV && longest >= 4) power = 'cross';
      else if (hasH && hasV) power = 'bomb';
      else if (longest === 4) power = group[0].orientation === 'h' ? 'row' : 'col';

      if (power) {
        const list = Array.from(cells);
        let chosen = list[Math.floor(list.length / 2)];
        for (const p of preferred) {
          const pk = this.key(p.row, p.col);
          if (cells.has(pk)) {
            chosen = pk;
            break;
          }
        }
        spawns.set(chosen, { color: runs[i].color, power });
      }
    }

    // Handle 2x2 squares -> Homing Scout! (Does not overwrite higher-tier Prism/Bomb/Line!)
    for (const sq of squares) {
      const sqKeys = sq.cells.map((p) => this.key(p.row, p.col));
      sqKeys.forEach((k) => toClear.add(k));
      if (sqKeys.some((k) => spawns.has(k))) continue;

      let chosen = sqKeys[0];
      for (const p of preferred) {
        const pk = this.key(p.row, p.col);
        if (sqKeys.includes(pk)) {
          chosen = pk;
          break;
        }
      }
      spawns.set(chosen, { color: sq.color, power: 'scout' });
    }

    // Normal matches crack orthogonally adjacent crates!
    for (const k of Array.from(toClear)) {
      const [r, c] = k.split(',').map(Number);
      this.damageCrate(r - 1, c, cratesDamaged, cleared, crateSeen);
      this.damageCrate(r + 1, c, cratesDamaged, cleared, crateSeen);
      this.damageCrate(r, c - 1, cratesDamaged, cleared, crateSeen);
      this.damageCrate(r, c + 1, cratesDamaged, cleared, crateSeen);
    }

    // Trigger any existing power-ups caught inside the matched cells
    for (const k of Array.from(toClear)) {
      if (spawns.has(k)) continue;
      const [r, c] = k.split(',').map(Number);
      const p = this.grid[r][c].piece;
      if (p?.kind === 'gem' && p.power) {
        this.expandPower(
          r,
          c,
          p.power,
          p.color,
          toClear,
          blasts,
          scouts,
          cratesDamaged,
          platesCleared,
          cleared,
          crateSeen,
          triggered,
          scoutExclude,
        );
      }
    }

    return this.finishClearWave(
      toClear,
      blasts,
      scouts,
      cratesDamaged,
      platesCleared,
      cleared,
      Array.from(spawns.entries()).map(([k, v]) => {
        const [row, col] = k.split(',').map(Number);
        return { row, col, color: v.color, power: v.power };
      }),
      combo,
    );
  }

  private finishClearWave(
    toClear: Set<string>,
    blasts: BlastEvent[],
    scouts: ScoutFlightEvent[],
    cratesDamaged: Array<{ row: number; col: number; remainingHp: number }>,
    platesCleared: CellCoord[],
    cleared: ClearedGemEvent[],
    spawnPlans: Array<{ row: number; col: number; color: GemColor; power: GemPower }>,
    combo: number,
  ): GemWave {
    if (combo > this.maxCombo) this.maxCombo = combo;
    const spawnMap = new Map<string, { color: GemColor; power: GemPower }>();
    for (const sp of spawnPlans) {
      spawnMap.set(this.key(sp.row, sp.col), { color: sp.color, power: sp.power });
    }

    const spawned: SpawnedPowerEvent[] = [];
    let points = 0;

    toClear.forEach((k) => {
      const [r, c] = k.split(',').map(Number);
      const cell = this.grid[r][c];
      if (!cell.piece || cell.piece.kind !== 'gem') return;
      const g = cell.piece;

      // Barnacle Lock absorbs the first hit: snaps the rope net off and spares the gem!
      if ((cell.barnacleHp ?? 0) > 0) {
        cell.barnacleHp = 0;
        this.counts.barnacle += 1;
        this.clearPlate(r, c, platesCleared);
        points += 75 * combo;
        return;
      }

      if (g.power !== 'prism' && g.power !== 'conch') {
        this.counts[g.color] += 1;
      }
      this.clearPlate(r, c, platesCleared);
      cleared.push({ id: g.id, row: r, col: c, color: g.color, power: g.power });

      const sp = spawnMap.get(k);
      if (sp) {
        const id = this.nextId++;
        cell.piece = { id, kind: 'gem', color: sp.color, power: sp.power };
        spawned.push({ id, row: r, col: c, color: sp.color, power: sp.power });
        points += 140 * combo;
      } else {
        cell.piece = null;
        points += 45 * combo;
      }
    });

    this.score += points;
    if (this.level.tideEvery && this.level.tideEvery > 0 && combo === 1) {
      const waterlineRow = this.level.rows - this.tideHeight;
      const hitTide = cleared.some((ev) => ev.row >= waterlineRow);
      if (hitTide) {
        if (this.tideHeight > 1) this.tideHeight -= 1;
        this.tideCounter = 0;
      } else {
        this.tideCounter += 1;
        if (this.tideCounter >= this.level.tideEvery) {
          this.tideCounter = 0;
          this.tideHeight = Math.min(4, this.level.rows - 2, this.tideHeight + 1);
        }
      }
    }
    const rescued: Array<{ id: number; row: number; col: number; drop: DropKind }> = [];
    this.collectBottomDrops(rescued);
    const falls = this.applyGravityAndRefill();

    return {
      combo,
      points,
      cleared,
      cratesDamaged,
      platesCleared,
      rescued,
      spawned,
      blasts,
      scouts,
      falls,
    };
  }

  private collectBottomDrops(
    rescued: Array<{ id: number; row: number; col: number; drop: DropKind }>,
  ) {
    if (this.level.exitCols.length === 0) return;
    const bottom = this.level.rows - 1;
    for (const c of this.level.exitCols) {
      const cell = this.grid[bottom][c];
      if (cell.piece?.kind === 'drop') {
        this.counts[cell.piece.drop] += 1;
        rescued.push({
          id: cell.piece.id,
          row: bottom,
          col: c,
          drop: cell.piece.drop,
        });
        cell.piece = null;
        this.score += 500;
      }
    }
  }

  private applyGravityAndRefill(): FallEvent[] {
    const falls: FallEvent[] = [];
    const { rows, cols } = this.level;

    // 1. Vertical drop within each column (stops at solid wooden crates!)
    for (let c = 0; c < cols; c++) {
      for (let r = rows - 1; r >= 0; r--) {
        const cell = this.grid[r][c];
        if (cell.crateHp > 0 || cell.piece !== null) continue;
        for (let srcR = r - 1; srcR >= 0; srcR--) {
          const src = this.grid[srcR][c];
          if (src.crateHp > 0) break;
          if (src.piece !== null) {
            cell.piece = src.piece;
            src.piece = null;
            falls.push({
              id: cell.piece.id,
              fromRow: srcR,
              fromCol: c,
              toRow: r,
              toCol: c,
              piece: { ...cell.piece },
              isNew: false,
            });
            break;
          }
        }
      }
    }

    // 2. Diagonal slide into cells tucked underneath unbroken wooden crates
    let moved = true;
    while (moved) {
      moved = false;
      for (let r = rows - 1; r >= 1; r--) {
        for (let c = 0; c < cols; c++) {
          const cell = this.grid[r][c];
          if (cell.crateHp > 0 || cell.piece !== null) continue;
          if (this.grid[r - 1][c].crateHp === 0) continue;
          for (const dc of [-1, 1]) {
            const sc = c + dc;
            if (!this.inBounds(r - 1, sc)) continue;
            const diag = this.grid[r - 1][sc];
            if (diag.crateHp === 0 && diag.piece !== null) {
              cell.piece = diag.piece;
              diag.piece = null;
              falls.push({
                id: cell.piece.id,
                fromRow: r - 1,
                fromCol: sc,
                toRow: r,
                toCol: c,
                piece: { ...cell.piece },
                isNew: false,
              });
              moved = true;
              break;
            }
          }
        }
      }
    }

    // 3. Re-pack vertical holes created by diagonal slides
    for (let c = 0; c < cols; c++) {
      for (let r = rows - 1; r >= 0; r--) {
        const cell = this.grid[r][c];
        if (cell.crateHp > 0 || cell.piece !== null) continue;
        for (let srcR = r - 1; srcR >= 0; srcR--) {
          const src = this.grid[srcR][c];
          if (src.crateHp > 0) break;
          if (src.piece !== null) {
            cell.piece = src.piece;
            src.piece = null;
            falls.push({
              id: cell.piece.id,
              fromRow: srcR,
              fromCol: c,
              toRow: r,
              toCol: c,
              piece: { ...cell.piece },
              isNew: false,
            });
            break;
          }
        }
      }
    }

    // 4. Spawn fresh gems into the open segment at the top of each column (above the first crate!)
    //    and repeat until no diagonal pockets can still slide down.
    let settled = false;
    let safety = 0;
    while (!settled && safety < rows + 2) {
      settled = true;
      safety++;
      for (let c = 0; c < cols; c++) {
        let top = 0;
        while (top < rows && this.grid[top][c].crateHp === 0) top++;
        let spawnIdx = 1;
        for (let r = top - 1; r >= 0; r--) {
          const cell = this.grid[r][c];
          if (cell.piece === null) {
            const color = GEM_COLORS[Math.floor(this.rand() * GEM_COLORS.length)];
            const piece: CellPiece = { id: this.nextId++, kind: 'gem', color, power: null };
            cell.piece = piece;
            falls.push({
              id: piece.id,
              fromRow: -spawnIdx,
              fromCol: c,
              toRow: r,
              toCol: c,
              piece: { ...piece },
              isNew: true,
            });
            spawnIdx++;
            settled = false;
          }
        }
      }

      if (settled) break;

      // One more diagonal slide + vertical pack pass so freshly spawned gems fill pockets below crates
      let slideMoved = false;
      for (let r = rows - 1; r >= 1; r--) {
        for (let c = 0; c < cols; c++) {
          const cell = this.grid[r][c];
          if (cell.crateHp > 0 || cell.piece !== null) continue;
          if (this.grid[r - 1][c].crateHp === 0) continue;
          for (const dc of [-1, 1]) {
            const sc = c + dc;
            if (!this.inBounds(r - 1, sc)) continue;
            const diag = this.grid[r - 1][sc];
            if (diag.crateHp === 0 && diag.piece !== null) {
              cell.piece = diag.piece;
              diag.piece = null;
              falls.push({
                id: cell.piece.id,
                fromRow: r - 1,
                fromCol: sc,
                toRow: r,
                toCol: c,
                piece: { ...cell.piece },
                isNew: false,
              });
              slideMoved = true;
              break;
            }
          }
        }
      }

      if (slideMoved) {
        settled = false;
        for (let c = 0; c < cols; c++) {
          for (let r = rows - 1; r >= 0; r--) {
            const cell = this.grid[r][c];
            if (cell.crateHp > 0 || cell.piece !== null) continue;
            for (let srcR = r - 1; srcR >= 0; srcR--) {
              const src = this.grid[srcR][c];
              if (src.crateHp > 0) break;
              if (src.piece !== null) {
                cell.piece = src.piece;
                src.piece = null;
                falls.push({
                  id: cell.piece.id,
                  fromRow: srcR,
                  fromCol: c,
                  toRow: r,
                  toCol: c,
                  piece: { ...cell.piece },
                  isNew: false,
                });
                break;
              }
            }
          }
        }
      }
    }

    return falls;
  }

  private resolveCascades(startCombo: number): GemWave[] {
    const waves: GemWave[] = [];
    let combo = startCombo;
    for (let safety = 0; safety < 22; safety++) {
      const rescued: Array<{ id: number; row: number; col: number; drop: DropKind }> = [];
      this.collectBottomDrops(rescued);
      if (rescued.length > 0) {
        const falls = this.applyGravityAndRefill();
        waves.push({
          combo,
          points: 500,
          cleared: [],
          cratesDamaged: [],
          platesCleared: [],
          rescued,
          spawned: [],
          blasts: [],
          scouts: [],
          falls,
        });
        continue;
      }

      const runs = this.findRuns();
      const squares = this.findSquares();
      if (runs.length === 0 && squares.length === 0) break;
      waves.push(this.resolveMatchesWave(runs, squares, combo, []));
      combo++;
    }
    return waves;
  }

  findValidMoves(): GemSwap[] {
    const moves: GemSwap[] = [];
    const test = (r1: number, c1: number, r2: number, c2: number) => {
      if (!this.inBounds(r1, c1) || !this.inBounds(r2, c2)) return;
      if (this.isSubmerged(r1) || this.isSubmerged(r2)) return;
      const a = this.grid[r1][c1];
      const b = this.grid[r2][c2];
      if (
        a.crateHp > 0 ||
        b.crateHp > 0 ||
        (a.barnacleHp ?? 0) > 0 ||
        (b.barnacleHp ?? 0) > 0 ||
        !a.piece ||
        !b.piece
      ) {
        return;
      }

      const powA = a.piece.kind === 'gem' ? a.piece.power : null;
      const powB = b.piece.kind === 'gem' ? b.piece.power : null;
      if (
        (powA === 'prism' && b.piece.kind === 'gem') ||
        (powB === 'prism' && a.piece.kind === 'gem') ||
        (powA !== null && powB !== null)
      ) {
        moves.push({ from: { row: r1, col: c1 }, to: { row: r2, col: c2 } });
        return;
      }

      const tmp = a.piece;
      a.piece = b.piece;
      b.piece = tmp;
      const ok = this.hasAnyMatch();
      b.piece = a.piece;
      a.piece = tmp;
      if (ok) moves.push({ from: { row: r1, col: c1 }, to: { row: r2, col: c2 } });
    };

    for (let r = 0; r < this.level.rows; r++) {
      for (let c = 0; c < this.level.cols; c++) {
        test(r, c, r, c + 1);
        test(r, c, r + 1, c);
      }
    }
    return moves;
  }

  findBestHint(): GemSwap | null {
    const moves = this.findValidMoves();
    if (moves.length === 0) return null;
    // Prioritize power-up combos first!
    for (const m of moves) {
      const a = this.grid[m.from.row][m.from.col].piece;
      const b = this.grid[m.to.row][m.to.col].piece;
      if (a?.kind === 'gem' && a.power && b?.kind === 'gem' && b.power) return m;
    }
    // Then any power-up swap
    for (const m of moves) {
      const a = this.grid[m.from.row][m.from.col].piece;
      const b = this.grid[m.to.row][m.to.col].piece;
      if ((a?.kind === 'gem' && a.power) || (b?.kind === 'gem' && b.power)) return m;
    }
    // Prefer moves that create a 2x2 Scout!
    for (const m of moves) {
      const a = this.grid[m.from.row][m.from.col];
      const b = this.grid[m.to.row][m.to.col];
      const tmp = a.piece;
      a.piece = b.piece;
      b.piece = tmp;
      const sq = this.findSquares().length > 0;
      b.piece = a.piece;
      a.piece = tmp;
      if (sq) return m;
    }
    return moves[0];
  }

  shuffle() {
    const slots: Array<{ row: number; col: number; color: GemColor }> = [];
    for (let r = 0; r < this.level.rows; r++) {
      for (let c = 0; c < this.level.cols; c++) {
        const cell = this.grid[r][c];
        if (cell.crateHp === 0 && cell.piece?.kind === 'gem' && cell.piece.power !== 'prism') {
          slots.push({ row: r, col: c, color: cell.piece.color });
        }
      }
    }
    const colors = slots.map((s) => s.color);
    for (let attempt = 0; attempt < 25; attempt++) {
      for (let i = colors.length - 1; i > 0; i--) {
        const j = Math.floor(this.rand() * (i + 1));
        [colors[i], colors[j]] = [colors[j], colors[i]];
      }
      slots.forEach((s, idx) => {
        const p = this.grid[s.row][s.col].piece;
        if (p?.kind === 'gem') p.color = colors[idx];
      });
      if (!this.hasAnyMatch() && this.findValidMoves().length > 0) return;
    }
  }
}
