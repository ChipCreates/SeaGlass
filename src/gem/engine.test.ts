import assert from 'node:assert/strict';
import { buildDailyTide, formatDailyShareText } from './daily.ts';
import { GemEngine } from './engine.ts';
import { GEM_LEVELS } from './levels.ts';

function runTest(name: string, fn: () => void) {
  fn();
  console.log(`  ✓ ${name}`);
}

console.log('Sea Glass engine tests');

runTest('Daily Tide produces identical boards for the same date', () => {
  const daily = buildDailyTide('2026-12-30');
  const a = new GemEngine();
  const b = new GemEngine();
  a.loadCustomLevel(daily.level, daily.seed);
  b.loadCustomLevel(daily.level, daily.seed);
  assert.deepEqual(a.getGrid(), b.getGrid());
});

runTest('Undo restores exact board and RNG state (no reroll exploit)', () => {
  const daily = buildDailyTide('2026-12-30');
  const eng = new GemEngine();
  eng.loadCustomLevel(daily.level, daily.seed);
  const move = eng.findValidMoves()[0];
  assert.ok(move, 'expected at least one valid move');

  const first = eng.attemptSwap(move.from, move.to);
  assert.equal(first.valid, true);
  assert.equal(eng.undo(), true);
  const replay = eng.attemptSwap(move.from, move.to);
  assert.deepEqual(replay, first);
});

runTest('Rising Tide blocks submerged swaps and excludes them from findValidMoves', () => {
  const daily = buildDailyTide('2026-12-30');
  const eng = new GemEngine();
  eng.loadCustomLevel(daily.level, daily.seed);
  const th = eng.getTideHeight();
  assert.ok(th >= 1, 'tide level should start with tideHeight >= 1');

  const bottomRow = eng.rows - 1;
  assert.equal(eng.isSubmerged(bottomRow), true);
  assert.equal(eng.isSubmerged(0), false);

  const blocked = eng.attemptSwap({ row: bottomRow, col: 1 }, { row: bottomRow, col: 2 });
  assert.equal(blocked.valid, false);

  const validMoves = eng.findValidMoves();
  for (const m of validMoves) {
    assert.equal(eng.isSubmerged(m.from.row), false);
    assert.equal(eng.isSubmerged(m.to.row), false);
  }
});

runTest('Rising Tide caps cleanly at 4 rows and never deadlocks across 20 runs on Lv 5 & 6', () => {
  for (const li of [4, 5]) {
    for (let run = 0; run < 20; run++) {
      const eng = new GemEngine();
      eng.loadLevel(li);
      for (let t = 0; t < GEM_LEVELS[li].movesLimit; t++) {
        if (eng.isWon()) break;
        assert.ok(eng.getTideHeight() <= 4, `tide exceeded cap: ${eng.getTideHeight()}`);
        const moves = eng.findValidMoves();
        assert.ok(moves.length > 0, `dead board on Lv ${li + 1}`);
        const pick = moves[t % moves.length];
        eng.attemptSwap(pick.from, pick.to);
      }
    }
  }
});

runTest('Crate level 2 refills cleanly with zero empty cells after 30 random moves', () => {
  const eng = new GemEngine();
  eng.loadLevel(1); // Driftwood Pier
  for (let t = 0; t < 30; t++) {
    if (eng.isWon()) break;
    const moves = eng.findValidMoves();
    if (moves.length === 0) break;
    eng.attemptSwap(moves[0].from, moves[0].to);
    for (const row of eng.getGrid()) {
      for (const cell of row) {
        if (cell.crateHp === 0) {
          assert.ok(cell.piece !== null, `empty hole at (${cell.row},${cell.col})`);
        }
      }
    }
  }
});

runTest('Daily Tide share card formats cleanly', () => {
  const text = formatDailyShareText(30, true, 3, 14, 21, 12450, 5);
  assert.match(text, /Daily Tide #30 ⭐⭐⭐/);
  assert.match(text, /Total tides played: 5/);
});

console.log('All Sea Glass engine tests passed.');
