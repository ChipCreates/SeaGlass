import { Check } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import harborBackdrop from './assets/images/coastal_harbor_backdrop_1798639777421.jpg';
import harborEmblem from './assets/images/harbor_keeper_emblem_1798639777097.jpg';
import victoryChest from './assets/images/victory_harbor_chest_1798639775037.jpg';
import { GemHud } from './components/GemHud';
import { PowerGuide } from './components/PowerGuide';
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
  const [guideOpen, setGuideOpen] = useState(false);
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
      if (e.key === 'Escape') {
        setGuideOpen(false);
        return;
      }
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
  const activeLevel = GEM_LEVELS[snap.levelIndex];

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-gradient-to-b from-[#d9e7ee] to-[#b5cad6] text-[#1b2730]">
      {/* Full-bleed painted coastal harbor backdrop */}
      <img
        src={harborBackdrop}
        alt=""
        aria-hidden="true"
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 h-full w-full select-none object-cover object-center"
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
      {/* Gentle daylight mist scrim so the walnut board and frosted panels stay effortlessly legible */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[rgba(226,238,244,0.34)] via-[rgba(218,233,240,0.16)] to-[rgba(182,206,220,0.36)]"
        aria-hidden="true"
      />

      {/* Responsive 3-zone desktop stage / full-bleed phone stage */}
      <div className="relative z-10 grid h-full w-full grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)_260px] lg:gap-4 lg:px-5 xl:grid-cols-[290px_minmax(0,1fr)_290px] xl:gap-6 xl:px-7">
        {/* Left Harbor Journal Panel (desktop) */}
        <div className="hidden items-center py-5 lg:flex">
          <aside
            className="flex max-h-full w-full flex-col gap-4 overflow-y-auto rounded-[14px] border border-[rgba(22,38,48,0.13)] bg-[rgba(244,248,250,0.9)] p-4 shadow-[0_12px_32px_rgba(18,38,50,0.14)] backdrop-blur-md"
            aria-label="Sea Glass progress and levels"
          >
            <div className="flex items-center gap-3">
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[10px] bg-gradient-to-br from-[#c9dee8] to-[#98bcc9]">
                <img
                  src={harborEmblem}
                  alt="Sea Glass coastal compass and driftwood emblem"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
              <div className="min-w-0">
                <h1 className="font-display text-[24px] font-bold leading-none tracking-[-0.02em] text-[#16232c]">
                  Sea Glass
                </h1>
                <p className="mt-1 truncate text-[12px] font-medium text-[#3b515e]">
                  Level {activeLevel.id} · {activeLevel.title}
                </p>
              </div>
            </div>

            <p className="text-[12px] leading-relaxed text-[#465e6c]">
              {activeLevel.subtitle}
            </p>

            {/* Scoreboard strip */}
            <div className="grid grid-cols-3 gap-2 border-y border-[rgba(22,38,48,0.1)] py-3 text-center">
              <div>
                <div className="tabular-nums text-[17px] font-semibold leading-none text-[#16232c]">
                  {snap.score.toLocaleString()}
                </div>
                <div className="mt-1 text-[11px] text-[#506775]">Score</div>
              </div>
              <div>
                <div className="tabular-nums text-[17px] font-semibold leading-none text-[#16232c]">
                  {snap.moves}
                </div>
                <div className="mt-1 text-[11px] text-[#506775]">Moves</div>
              </div>
              <div>
                <div className="tabular-nums text-[17px] font-semibold leading-none text-[#16232c]">
                  {snap.bestScore.toLocaleString()}
                </div>
                <div className="mt-1 text-[11px] text-[#506775]">Best</div>
              </div>
            </div>

            {/* Level list */}
            <div>
              <h2 className="text-[12px] font-semibold text-[#16232c]">Harbor Chapters</h2>
              <div className="mt-2 flex flex-col gap-1.5">
                {GEM_LEVELS.map((lvl, idx) => {
                  const active = idx === snap.levelIndex;
                  const done = snap.completedLevels.includes(lvl.id);
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      onClick={() => vpRef.current?.loadLevel(idx)}
                      className={`flex items-center justify-between rounded-[9px] px-3 py-2 text-left transition-colors ${
                        active
                          ? 'bg-[#1f5c4e] text-white'
                          : 'text-[#1c2f3b] hover:bg-[rgba(22,38,48,0.07)]'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span
                          className={`tabular-nums text-[12px] font-semibold ${
                            active ? 'text-[#c9ecdc]' : 'text-[#526a78]'
                          }`}
                        >
                          0{lvl.id}
                        </span>
                        <span className="truncate text-[13px] font-medium">{lvl.title}</span>
                      </span>
                      {done && (
                        <Check
                          className={`h-4 w-4 shrink-0 ${
                            active ? 'text-[#d9f3e7]' : 'text-[#1f5c4e]'
                          }`}
                          strokeWidth={2.5}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="border-t border-[rgba(22,38,48,0.1)] pt-2.5 text-[11px] text-[#506775]">
              Unlimited moves · No ads · No timers
            </p>
          </aside>
        </div>

        {/* Center 9:16 Game Board Stage */}
        <section className="relative h-full w-full overflow-hidden">
          <canvas ref={canvasRef} className="block h-full w-full touch-none select-none" />

          {feedback && !snap.won && (
            <div className="pointer-events-none absolute top-[58px] left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-[8px] border border-[rgba(22,32,38,0.12)] bg-[rgba(246,249,251,0.96)] px-3 py-1 text-[12px] font-semibold text-[#1f5c4e] shadow-[0_4px_12px_rgba(22,32,38,0.12)] sm:top-[68px]">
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
            onOpenGuide={() => setGuideOpen(true)}
            onToggleSetting={handleToggleSetting}
          />
        </section>

        {/* Right Power-Up Field Guide Panel (desktop) */}
        <div className="hidden items-center py-5 lg:flex">
          <PowerGuide variant="panel" />
        </div>
      </div>

      {/* Mobile / Tablet Power-Up Guide Modal */}
      {guideOpen && <PowerGuide variant="modal" onClose={() => setGuideOpen(false)} />}

      {/* Celebratory Level Complete Modal */}
      {snap.won && (
        <div
          className="fixed inset-0 z-30 flex items-center justify-center bg-[rgba(18,32,42,0.4)] p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Level complete"
        >
          <div className="w-full max-w-[332px] overflow-hidden rounded-[16px] border border-[rgba(22,32,38,0.14)] bg-[#f4f8fa] text-center shadow-[0_22px_56px_rgba(16,28,36,0.3)]">
            <div className="relative flex justify-center bg-gradient-to-b from-[#d8e7ef] to-[#eaf2f6] px-6 pt-5 pb-2">
              <div className="relative h-32 w-32 overflow-hidden rounded-[14px] shadow-[0_8px_20px_rgba(18,38,50,0.14)]">
                <img
                  src={victoryChest}
                  alt="Open wooden keepsake chest overflowing with glowing aqua sea glass"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                  }}
                />
              </div>
            </div>

            <div className="px-6 pt-3 pb-6">
              <p className="text-[12px] font-semibold text-[#1f5c4e]">
                Level {snap.levelIndex + 1} complete
              </p>
              <h2 className="mt-0.5 font-display text-[26px] font-bold leading-tight tracking-[-0.02em] text-[#16232c]">
                {snap.levelTitle}
              </h2>

              <div className="mt-4 grid grid-cols-3 gap-2 border-y border-[rgba(22,32,38,0.1)] py-3 text-[#3b515e]">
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
                    className="h-10 w-full rounded-[9px] bg-[#1f5c4e] text-[14px] font-semibold text-white transition-colors hover:bg-[#184a3f]"
                  >
                    Next level
                  </button>
                )}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => vpRef.current?.restart()}
                    className="h-9 flex-1 rounded-[9px] border border-[rgba(22,32,38,0.16)] bg-white text-[13px] font-medium text-[#1b2730] transition-colors hover:bg-[#e9eff3]"
                  >
                    Replay
                  </button>
                  <button
                    type="button"
                    onClick={() => vpRef.current?.undo()}
                    className="h-9 flex-1 rounded-[9px] border border-[rgba(22,32,38,0.16)] bg-white text-[13px] font-medium text-[#1b2730] transition-colors hover:bg-[#e9eff3]"
                  >
                    Undo
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
