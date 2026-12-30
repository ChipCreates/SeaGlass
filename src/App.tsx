import { useCallback, useEffect, useRef, useState } from 'react';
import { GemHud } from './components/GemHud';
import { GEM_LEVELS } from './gem/levels';
import { GemViewport } from './gem/renderer';
import {
  STORAGE_KEY_GEM_SETTINGS,
  type GemSettings,
  type GemSnapshot,
} from './gem/types';

const DEFAULT_SETTINGS: GemSettings = {
  soundEnabled: true,
  shakeEnabled: true,
};

function loadSettings(): GemSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_GEM_SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<GemSettings>;
    return {
      soundEnabled: parsed.soundEnabled ?? true,
      shakeEnabled: parsed.shakeEnabled ?? true,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const vpRef = useRef<GemViewport | null>(null);

  const [settings, setSettings] = useState<GemSettings>(loadSettings);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [snap, setSnap] = useState<GemSnapshot>({
    levelIndex: 0,
    levelTitle: GEM_LEVELS[0].title,
    levelSubtitle: GEM_LEVELS[0].subtitle,
    score: 0,
    bestScore: 0,
    moves: 0,
    maxCombo: 0,
    undoDepth: 0,
    goals: GEM_LEVELS[0].goals.map((g) => ({ ...g, current: 0 })),
    won: false,
    completedLevels: [],
  });

  const handleStateChange = useCallback((next: GemSnapshot) => {
    setSnap(next);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const vp = new GemViewport(canvas, loadSettings(), {
      onStateChange: handleStateChange,
      onFeedback: setFeedback,
    });
    vpRef.current = vp;
    vp.start();
    return () => {
      vpRef.current = null;
      vp.dispose();
    };
  }, [handleStateChange]);

  useEffect(() => {
    vpRef.current?.updateSettings(settings);
    try {
      localStorage.setItem(STORAGE_KEY_GEM_SETTINGS, JSON.stringify(settings));
    } catch {
      // Ignore storage errors
    }
  }, [settings]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'z' || e.key === 'Z') vpRef.current?.undo();
      else if (e.key === 'r' || e.key === 'R') vpRef.current?.restart();
      else if (e.key === 'h' || e.key === 'H') vpRef.current?.triggerHint();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const handleToggleSetting = useCallback((key: keyof GemSettings) => {
    setSettings((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const hasNext = snap.levelIndex < GEM_LEVELS.length - 1;

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#d6e1e8] text-[#1b2730]">
      <canvas ref={canvasRef} className="block h-full w-full touch-none select-none" />

      <header className="pointer-events-none absolute top-4 left-5 z-20 hidden md:block">
        <h1 className="font-display text-[22px] font-bold leading-none tracking-[-0.02em] text-[#16232c]">
          Sea Glass
        </h1>
        <p className="mt-1 text-[12px] font-medium text-[#3b515e]">
          Level {snap.levelIndex + 1} · {snap.levelTitle}
        </p>
      </header>

      <div className="pointer-events-none absolute top-4 right-5 z-20 hidden text-right md:block">
        <div className="tabular-nums text-[20px] font-semibold leading-none text-[#16232c]">
          {snap.score.toLocaleString()}
        </div>
        <div className="mt-1 text-[11px] font-medium text-[#465c69]">
          Moves <span className="tabular-nums font-semibold text-[#16232c]">{snap.moves}</span>
        </div>
      </div>

      {feedback && !snap.won && (
        <div className="pointer-events-none absolute top-[54px] left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-[8px] border border-[rgba(22,32,38,0.12)] bg-[rgba(246,249,251,0.96)] px-3 py-1 text-[12px] font-semibold text-[#1f5c4e] shadow-[0_4px_12px_rgba(22,32,38,0.1)] sm:top-[62px]">
          {feedback}
        </div>
      )}

      <GemHud
        levelIndex={snap.levelIndex}
        goals={snap.goals}
        undoDepth={snap.undoDepth}
        completedLevels={snap.completedLevels}
        settings={settings}
        onSelectLevel={(idx) => vpRef.current?.loadLevel(idx)}
        onUndo={() => vpRef.current?.undo()}
        onHint={() => vpRef.current?.triggerHint()}
        onRestart={() => vpRef.current?.restart()}
        onToggleSetting={handleToggleSetting}
      />

      {snap.won && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-[rgba(20,30,38,0.34)]">
          <div className="w-[316px] rounded-[14px] border border-[rgba(22,32,38,0.14)] bg-[#f6f9fb] p-6 text-center shadow-[0_18px_48px_rgba(22,32,38,0.24)]">
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[#1f5c4e]">
              Level {snap.levelIndex + 1} Complete
            </p>
            <h2 className="mt-1 font-display text-[26px] font-bold tracking-[-0.02em] text-[#16232c]">
              {snap.levelTitle}
            </h2>
            <div className="mt-4 flex justify-center gap-5 border-y border-[rgba(22,32,38,0.1)] py-3 text-[#3b515e]">
              <div>
                <div className="tabular-nums text-[18px] font-semibold text-[#16232c]">
                  {snap.moves}
                </div>
                <div className="text-[11px]">Moves</div>
              </div>
              <div>
                <div className="tabular-nums text-[18px] font-semibold text-[#16232c]">
                  {snap.maxCombo}x
                </div>
                <div className="text-[11px]">Best Combo</div>
              </div>
              <div>
                <div className="tabular-nums text-[18px] font-semibold text-[#16232c]">
                  {snap.score.toLocaleString()}
                </div>
                <div className="text-[11px]">Score</div>
              </div>
            </div>
            <div className="mt-5 flex flex-col gap-2">
              {hasNext && (
                <button
                  type="button"
                  onClick={() => vpRef.current?.loadLevel(snap.levelIndex + 1)}
                  className="h-10 w-full rounded-[8px] bg-[#1f5c4e] text-[14px] font-semibold text-white transition-colors hover:bg-[#184a3f]"
                >
                  Next level
                </button>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => vpRef.current?.restart()}
                  className="h-9 flex-1 rounded-[8px] border border-[rgba(22,32,38,0.16)] bg-white text-[13px] font-medium text-[#1b2730] hover:bg-[#e9eff3]"
                >
                  Replay
                </button>
                <button
                  type="button"
                  onClick={() => vpRef.current?.undo()}
                  className="h-9 flex-1 rounded-[8px] border border-[rgba(22,32,38,0.16)] bg-white text-[13px] font-medium text-[#1b2730] hover:bg-[#e9eff3]"
                >
                  Undo
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
