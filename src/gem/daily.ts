import { hashStringSeed, mulberry32Next } from './rng';
import type { GoalSpec, LevelDef, LocationId, PieceTheme } from './types';

const DAILY_EPOCH_MS = Date.UTC(2026, 11, 1); // 2026-12-01

export function todayDateKey(now: Date = new Date()): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDailyTideNumber(dateKey: string = todayDateKey()): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  const utc = Date.UTC(y, (m || 1) - 1, d || 1);
  return Math.max(1, Math.floor((utc - DAILY_EPOCH_MS) / 86_400_000) + 1);
}

export interface DailyTideLevel {
  dateKey: string;
  tideNumber: number;
  seed: number;
  level: LevelDef;
}

const THEMES: Array<{ location: LocationId; theme: PieceTheme; label: string }> = [
  { location: 'cove', theme: 'core', label: 'Tidepool' },
  { location: 'lagoon', theme: 'reef', label: 'Lagoon' },
  { location: 'dusk', theme: 'deep', label: 'Dusk Cove' },
];

export function buildDailyTide(dateKey: string = todayDateKey()): DailyTideLevel {
  const tideNumber = getDailyTideNumber(dateKey);
  const seed = hashStringSeed(`sea-glass-daily:${dateKey}`);
  let state = seed;
  const rand = () => {
    const r = mulberry32Next(state);
    state = r.nextState;
    return r.value;
  };
  const randInt = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));

  const pickTheme = THEMES[tideNumber % THEMES.length];
  const rows = 10;
  const cols = 7;

  // Build symmetric frosted plate pattern (14–20 plates)
  const plateKeys = new Set<string>();
  const rStart = randInt(2, 3);
  const rEnd = rStart + randInt(3, 4);
  for (let r = rStart; r <= Math.min(rows - 3, rEnd); r++) {
    for (let c = 1; c <= 3; c++) {
      if (rand() < 0.78) {
        plateKeys.add(`${r},${c}`);
        plateKeys.add(`${r},${cols - 1 - c}`);
      }
    }
  }

  // Place 4–8 symmetric wooden crates away from plates
  const crateKeys = new Set<string>();
  const crates: Array<[number, number, number]> = [];
  for (let r = 4; r <= 7; r++) {
    for (let c = 1; c <= 2; c++) {
      if (crates.length >= 8) break;
      const k1 = `${r},${c}`;
      const k2 = `${r},${cols - 1 - c}`;
      if (!plateKeys.has(k1) && !plateKeys.has(k2) && rand() < 0.38) {
        const hp = rand() < 0.3 ? 2 : 1;
        crateKeys.add(k1);
        crateKeys.add(k2);
        crates.push([r, c, hp]);
        crates.push([r, cols - 1 - c, hp]);
      }
    }
  }

  const plates: Array<[number, number]> = Array.from(plateKeys).map((k) => {
    const [r, c] = k.split(',').map(Number);
    return [r, c];
  });

  const goals: GoalSpec[] = [];
  if (plates.length > 0) {
    goals.push({ kind: 'plate', target: plates.length });
  }
  if (crates.length >= 4) {
    goals.push({ kind: 'crate', target: crates.length });
  } else {
    const colorPool = ['ruby', 'sapphire', 'emerald', 'topaz', 'amethyst'] as const;
    goals.push({ kind: colorPool[randInt(0, colorPool.length - 1)], target: randInt(16, 22) });
  }

  const movesLimit = Math.max(16, Math.min(26, 12 + Math.round(plates.length * 0.25) + crates.length));

  const level: LevelDef = {
    id: 1000 + tideNumber,
    title: `Daily Tide #${tideNumber}`,
    subtitle: `${pickTheme.label} · ${dateKey} · Keep the rising tide at bay!`,
    location: pickTheme.location,
    theme: pickTheme.theme,
    rows,
    cols,
    movesLimit,
    tideEvery: 3,
    goals,
    exitCols: [],
    crates,
    plates,
    drops: [],
  };

  return { dateKey, tideNumber, seed, level };
}

export function formatDailyShareText(
  tideNumber: number,
  won: boolean,
  starsEarned: number,
  movesUsed: number,
  movesLimit: number,
  score: number,
  tidesPlayed: number,
): string {
  const starBar = won ? '⭐'.repeat(Math.max(1, Math.min(3, starsEarned))) : '🌊';
  const status = won ? `${movesUsed}/${movesLimit} moves` : 'Tide won today';
  return [
    `Sea Glass · Daily Tide #${tideNumber} ${starBar}`,
    `${status} · ${score.toLocaleString()} pts`,
    `Total tides played: ${tidesPlayed}`,
    `https://chipcreates.github.io/SeaGlass/`,
  ].join('\n');
}
