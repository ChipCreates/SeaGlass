import { ArrowLeft, Check, Settings } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CoveRestoration } from './components/CoveRestoration';
import { CrewGallery } from './components/CrewGallery';
import { HomeHub } from './components/HomeHub';
import { LevelCompleteModal } from './components/LevelCompleteModal';
import { OutOfMovesModal } from './components/OutOfMovesModal';
import { PowerGuide } from './components/PowerGuide';
import { SettingsModal } from './components/SettingsModal';
import { ShopView } from './components/ShopView';
import { BoosterIcon, GoalPieceIcon } from './components/StitchIcons';
import { LOCATION_BACKDROPS } from './game/assets';
import {
  COVE_TASKS,
  SHOP_BOOSTERS,
  createDefaultMeta,
  getCrew,
  loadPlayerMeta,
  savePlayerMeta,
  todayIsoDate,
  type CoveTask,
  type CrewId,
  type PlayerMetaState,
  type ScreenId,
  type ShopBoosterItem,
} from './game/store';
import { GEM_LEVELS, getLocation } from './gem/levels';
import { GemViewport } from './gem/renderer';
import type { BoosterKind, GemSnapshot } from './gem/types';

const CONTINUE_COST = 900;

function makeInitialSnapshot(levelIndex: number): GemSnapshot {
  const lvl = GEM_LEVELS[levelIndex] ?? GEM_LEVELS[0];
  return {
    levelIndex,
    levelTitle: lvl.title,
    levelSubtitle: lvl.subtitle,
    score: 0,
    bestScore: 0,
    moves: 0,
    movesRemaining: lvl.movesLimit,
    movesLimit: lvl.movesLimit,
    maxCombo: 0,
    undoDepth: 0,
    goals: lvl.goals.map((g) => ({ ...g, current: 0 })),
    won: false,
    completedLevels: [],
  };
}

export default function App() {
  const [meta, setMeta] = useState<PlayerMetaState>(loadPlayerMeta);
  const [screen, setScreen] = useState<ScreenId>('map');
  const [activeLevelIndex, setActiveLevelIndex] = useState<number>(0);

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [armedBooster, setArmedBooster] = useState<BoosterKind | null>(null);
  const [cheerIndex, setCheerIndex] = useState(0);
  const [crewBurst, setCrewBurst] = useState(0);
  const prevScoreRef = useRef(0);

  const [snap, setSnap] = useState<GemSnapshot>(() => makeInitialSnapshot(0));
  const [winClaimed, setWinClaimed] = useState(false);
  const [showOutOfMoves, setShowOutOfMoves] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const vpRef = useRef<GemViewport | null>(null);
  const initialLevelRef = useRef<number>(activeLevelIndex);
  const metaRef = useRef(meta);
  metaRef.current = meta;

  useEffect(() => {
    savePlayerMeta(meta);
  }, [meta]);

  const coveHasAffordable = useMemo(
    () => COVE_TASKS.some((t) => !meta.completedTasks.includes(t.id) && meta.stars >= t.starCost),
    [meta.completedTasks, meta.stars],
  );

  const activeCrew = useMemo(() => getCrew(meta.activeCrew), [meta.activeCrew]);
  const cheerText = activeCrew.cheers[cheerIndex % activeCrew.cheers.length];

  const handleStateChange = useCallback((next: GemSnapshot) => {
    setSnap(next);
    setActiveLevelIndex(next.levelIndex);
    if (next.score - prevScoreRef.current >= 180) {
      setCrewBurst((n) => n + 1);
      setCheerIndex((i) => i + 1);
    }
    prevScoreRef.current = next.score;
    if (!next.won) {
      setWinClaimed(false);
    }
    if (next.movesRemaining > 0 || next.won) {
      setShowOutOfMoves(false);
    }
  }, []);

  const handleBoosterUsed = useCallback((kind: BoosterKind) => {
    setArmedBooster(null);
    setMeta((prev) => ({
      ...prev,
      boosters: {
        ...prev.boosters,
        [kind]: Math.max(0, prev.boosters[kind] - 1),
      },
    }));
  }, []);

  // Mount & dispose GemViewport cleanly whenever entering/leaving Gameplay screen
  useEffect(() => {
    if (screen !== 'play') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const vp = new GemViewport(
      canvas,
      {
        soundEnabled: metaRef.current.soundEnabled,
        shakeEnabled: metaRef.current.shakeEnabled,
      },
      {
        onStateChange: handleStateChange,
        onFeedback: setFeedback,
        onBoosterUsed: handleBoosterUsed,
      },
    );
    vpRef.current = vp;
    vp.start();
    if (initialLevelRef.current !== 0) {
      vp.loadLevel(initialLevelRef.current);
    }

    return () => {
      vpRef.current = null;
      vp.dispose();
    };
  }, [screen, handleBoosterUsed, handleStateChange]);

  // Keep renderer audio/shake settings synced
  useEffect(() => {
    vpRef.current?.updateSettings({
      soundEnabled: meta.soundEnabled,
      shakeEnabled: meta.shakeEnabled,
    });
  }, [meta.soundEnabled, meta.shakeEnabled]);

  // Wait for final cascades to finish before showing Out of Moves modal
  useEffect(() => {
    if (
      screen !== 'play' ||
      snap.won ||
      meta.unlimitedMoves ||
      snap.moves <= 0 ||
      snap.movesRemaining > 0
    ) {
      setShowOutOfMoves(false);
      return;
    }

    const timer = window.setInterval(() => {
      const vp = vpRef.current;
      if (vp && !vp.isBusy()) {
        setShowOutOfMoves(true);
        window.clearInterval(timer);
      }
    }, 150);

    return () => window.clearInterval(timer);
  }, [screen, snap.won, snap.moves, snap.movesRemaining, meta.unlimitedMoves]);

  // Keyboard shortcuts during gameplay
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') {
        setSettingsOpen(false);
        setGuideOpen(false);
        setArmedBooster(null);
        vpRef.current?.setArmedBooster(null);
        return;
      }
      if (screen !== 'play') return;
      if (e.key === 'z' || e.key === 'Z') vpRef.current?.undo();
      else if (e.key === 'r' || e.key === 'R') vpRef.current?.restart();
      else if (e.key === 'h' || e.key === 'H') vpRef.current?.triggerHint();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen]);

  const handlePlayLevel = useCallback((idx: number) => {
    const clamped = Math.max(0, Math.min(GEM_LEVELS.length - 1, idx));
    initialLevelRef.current = clamped;
    setActiveLevelIndex(clamped);
    setSnap(makeInitialSnapshot(clamped));
    setArmedBooster(null);
    setWinClaimed(false);
    setShowOutOfMoves(false);
    setFeedback(null);
    setScreen('play');
  }, []);

  const handleSwitchLevelInGame = useCallback((idx: number) => {
    setArmedBooster(null);
    setWinClaimed(false);
    setShowOutOfMoves(false);
    vpRef.current?.setArmedBooster(null);
    vpRef.current?.loadLevel(idx);
  }, []);

  const handleTapBooster = useCallback(
    (kind: BoosterKind) => {
      if (snap.won || showOutOfMoves) return;
      const owned = meta.boosters[kind];
      if (owned <= 0) {
        setFeedback('Restock boosters in the Shop!');
        return;
      }
      if (kind === 'whirl') {
        setArmedBooster(null);
        vpRef.current?.setArmedBooster('whirl');
        return;
      }
      const next = armedBooster === kind ? null : kind;
      setArmedBooster(next);
      vpRef.current?.setArmedBooster(next);
    },
    [armedBooster, meta.boosters, showOutOfMoves, snap.won],
  );

  const handleCompleteTask = useCallback((task: CoveTask) => {
    setMeta((prev) => {
      if (prev.completedTasks.includes(task.id) || prev.stars < task.starCost) return prev;
      return {
        ...prev,
        stars: prev.stars - task.starCost,
        chapterStars: Math.min(prev.chapterStarGoal, prev.chapterStars + task.starCost),
        completedTasks: [...prev.completedTasks, task.id],
      };
    });
  }, []);

  const handleBuyBundle = useCallback(() => {
    setMeta((prev) => {
      if (prev.coins < 900) return prev;
      return {
        ...prev,
        coins: prev.coins - 900 + 250,
        boosters: {
          oar: prev.boosters.oar + 1,
          wave: prev.boosters.wave + 1,
          pearl: prev.boosters.pearl + 1,
          whirl: prev.boosters.whirl + 1,
        },
      };
    });
  }, []);

  const handleBuyBooster = useCallback((item: ShopBoosterItem) => {
    setMeta((prev) => {
      if (prev.coins < item.cost) return prev;
      return {
        ...prev,
        coins: prev.coins - item.cost,
        boosters: {
          ...prev.boosters,
          [item.id]: prev.boosters[item.id] + 1,
        },
      };
    });
  }, []);

  const handleClaimDaily = useCallback(() => {
    const today = todayIsoDate();
    setMeta((prev) => {
      if (prev.dailyGiftDate === today) return prev;
      return {
        ...prev,
        coins: prev.coins + 100,
        dailyGiftDate: today,
      };
    });
  }, []);

  const handleSelectCrew = useCallback((id: CrewId) => {
    setMeta((prev) => ({ ...prev, activeCrew: id }));
    setCheerIndex(0);
  }, []);

  const activeLevel = GEM_LEVELS[snap.levelIndex] ?? GEM_LEVELS[0];
  const activeLocation = getLocation(activeLevel.location);
  const activeBackdrop = LOCATION_BACKDROPS[activeLocation.id];
  const unusedMoves = Math.max(0, snap.movesRemaining);
  const starsEarned = meta.unlimitedMoves
    ? 3
    : unusedMoves >= 8
      ? 3
      : unusedMoves >= 3
        ? 2
        : 1;
  const coinsEarned = 120 + unusedMoves * 20;

  const bankWinReward = useCallback(() => {
    if (winClaimed) return;
    setWinClaimed(true);
    setMeta((prev) => {
      const prevStars = prev.levelStars[activeLevel.id] ?? 0;
      const prevBest = prev.levelBest[activeLevel.id] ?? 0;
      return {
        ...prev,
        coins: prev.coins + coinsEarned,
        stars: prev.stars + starsEarned,
        chapterStars: Math.min(prev.chapterStarGoal, prev.chapterStars + starsEarned),
        levelStars: {
          ...prev.levelStars,
          [activeLevel.id]: Math.max(prevStars, starsEarned),
        },
        levelBest: {
          ...prev.levelBest,
          [activeLevel.id]: Math.max(prevBest, snap.score),
        },
      };
    });
  }, [activeLevel.id, coinsEarned, snap.score, starsEarned, winClaimed]);

  const handlePlayOn = useCallback(() => {
    if (meta.coins < CONTINUE_COST) return;
    setMeta((prev) => ({ ...prev, coins: prev.coins - CONTINUE_COST }));
    setShowOutOfMoves(false);
    vpRef.current?.addBonusMovesAndBomb(5);
  }, [meta.coins]);

  const handleRetryLevel = useCallback(() => {
    setShowOutOfMoves(false);
    setWinClaimed(false);
    setArmedBooster(null);
    vpRef.current?.setArmedBooster(null);
    vpRef.current?.restart();
  }, []);

  const handleResetProgress = useCallback(() => {
    const fresh = createDefaultMeta();
    setMeta(fresh);
    setActiveLevelIndex(0);
    setSettingsOpen(false);
    setWinClaimed(false);
    setShowOutOfMoves(false);
    if (screen === 'play') {
      vpRef.current?.loadLevel(0);
    }
  }, [screen]);

  const movesLow = !meta.unlimitedMoves && snap.movesRemaining <= 5;

  return (
    <div className="relative flex min-h-[100dvh] w-full items-center justify-center overflow-hidden bg-[#F7FAF6] text-[#181C1A] sm:p-4">
      {/* Subtle full-bleed coastal desktop backdrop matching active location */}
      <div className="pointer-events-none fixed inset-0 z-0 hidden sm:block">
        <img
          src={activeBackdrop}
          alt=""
          aria-hidden="true"
          className="h-full w-full scale-105 object-cover opacity-88 saturate-[1.05] blur-[1px]"
        />
        <div
          className={`absolute inset-0 ${
            activeLocation.isDarkBackdrop
              ? 'bg-gradient-to-b from-[#0E1E26]/40 via-[#0E1E26]/22 to-[#0E1E26]/50'
              : 'bg-gradient-to-b from-[#F7FAF6]/22 via-[#F7FAF6]/8 to-[#0E3642]/24'
          }`}
        />
      </div>

      {/* Stitch Mobile Phone Frame (full-bleed on phones, elevated 9:16-friendly shell on desktop) */}
      <div className="relative z-10 flex h-[100dvh] w-full flex-col overflow-hidden bg-[#F7FAF6] sm:h-[min(100dvh-2rem,884px)] sm:max-w-[440px] sm:rounded-[28px] sm:border-2 sm:border-[#BEC9C2] sm:shadow-[0_24px_60px_rgba(26,46,53,0.28)]">
        {screen === 'map' && (
          <HomeHub
            meta={meta}
            activeLevelIndex={activeLevelIndex}
            coveHasAffordable={coveHasAffordable}
            onPlayLevel={handlePlayLevel}
            onNavigate={setScreen}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {screen === 'cove' && (
          <CoveRestoration
            meta={meta}
            coveHasAffordable={coveHasAffordable}
            onCompleteTask={handleCompleteTask}
            onNavigate={setScreen}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {screen === 'shop' && (
          <ShopView
            meta={meta}
            coveHasAffordable={coveHasAffordable}
            onBuyBundle={handleBuyBundle}
            onBuyBooster={handleBuyBooster}
            onClaimDaily={handleClaimDaily}
            onNavigate={setScreen}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {screen === 'crew' && (
          <CrewGallery
            meta={meta}
            coveHasAffordable={coveHasAffordable}
            onSelectCrew={handleSelectCrew}
            onNavigate={setScreen}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {screen === 'play' && (
          <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#F7FAF6]">
            {/* Location-Specific Coastal Backdrop */}
            <div className="pointer-events-none absolute inset-0 z-0">
              <img
                src={activeBackdrop}
                alt={`${activeLocation.name} backdrop`}
                className="h-full w-full object-cover opacity-90 saturate-[1.06]"
              />
              <div
                className={`absolute inset-0 ${
                  activeLocation.isDarkBackdrop
                    ? 'bg-gradient-to-b from-[#0E1E26]/42 via-[#0E1E26]/16 to-[#0E1E26]/44'
                    : 'bg-gradient-to-b from-[#F7FAF6]/30 via-[#F7FAF6]/14 to-[#F7FAF6]/28'
                }`}
              />
            </div>

            {/* Top Navigation & Side-by-Side Moves / Goals Header */}
            <header className="relative z-10 flex shrink-0 flex-col gap-2 px-3 pt-3 pb-1">
              {/* Top Bar */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setArmedBooster(null);
                    setScreen('map');
                  }}
                  aria-label="Back to Home Hub"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#BEC9C2] bg-white text-[#181C1A] shadow-sm transition-colors hover:bg-[#F1F4F0] active:translate-y-px"
                >
                  <ArrowLeft className="h-5 w-5" strokeWidth={2.4} aria-hidden="true" />
                </button>

                <div className="inline-flex items-center gap-1 rounded-full border-2 border-[#BEC9C2] bg-white px-3.5 py-1 shadow-sm">
                  <span className="font-display text-[17px] leading-tight font-bold text-[#00513D]">
                    Sea Glass
                  </span>
                  <span className="font-body text-[12px] font-bold text-[#3F4944]">
                    · Lv {activeLevel.id}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  aria-label="Settings"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#BEC9C2] bg-white text-[#181C1A] shadow-sm transition-colors hover:bg-[#F1F4F0] active:translate-y-px"
                >
                  <Settings className="h-5 w-5" strokeWidth={2.2} aria-hidden="true" />
                </button>
              </div>

              {/* Side-by-Side Moves & Objectives + Companion Cheer */}
              <div className="grid grid-cols-12 items-stretch gap-2">
                {/* Moves Counter */}
                <div className="col-span-3 flex flex-col items-center justify-center rounded-[14px] border-2 border-[#BEC9C2] bg-white px-2 py-1 shadow-sm">
                  <span className="font-body text-[10px] leading-tight font-bold tracking-[0.04em] text-[#3F4944] uppercase">
                    Moves
                  </span>
                  <span
                    className={`font-mono text-[22px] leading-none font-bold tabular-nums ${
                      movesLow ? 'text-[#BA1A1A]' : 'text-[#00513D]'
                    }`}
                  >
                    {meta.unlimitedMoves ? '∞' : snap.movesRemaining}
                  </span>
                </div>

                {/* Objectives + Companion */}
                <div className="col-span-9 flex items-center justify-between gap-1.5 rounded-[14px] border-2 border-[#BEC9C2] bg-white px-2.5 py-1.5 shadow-sm">
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    {snap.goals.map((g) => {
                      const left = Math.max(0, g.target - g.current);
                      const done = left === 0;
                      return (
                        <div key={g.kind} className="flex items-center gap-1">
                          <GoalPieceIcon
                            kind={g.kind}
                            theme={activeLevel.theme ?? 'core'}
                            className="h-6 w-6 shrink-0"
                          />
                          {done ? (
                            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#22A05B] text-white">
                              <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                            </span>
                          ) : (
                            <span className="font-mono text-[14px] leading-none font-bold text-[#181C1A] tabular-nums">
                              {left}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Companion Cheer Pill (bounces with sparkle on big combos!) */}
                  <button
                    key={crewBurst}
                    type="button"
                    onClick={() => {
                      setCheerIndex((i) => i + 1);
                      setCrewBurst((n) => n + 1);
                    }}
                    title="Tap for companion tip"
                    className={`relative flex shrink-0 items-center gap-1 rounded-full border border-[#BEC9C2] bg-[#F1F4F0] py-0.5 pr-2 pl-0.5 transition-colors hover:bg-[#E6E9E5] ${
                      crewBurst > 0 ? 'crew-combo-pop border-[#FDBA45] bg-[#FFF8E2]' : ''
                    }`}
                  >
                    <img
                      src={activeCrew.avatar}
                      alt={activeCrew.name}
                      className="h-6 w-6 shrink-0 rounded-full object-cover"
                    />
                    <span className="hidden max-w-[82px] truncate font-body text-[11px] font-bold text-[#00513D] min-[380px]:inline">
                      {cheerText}
                    </span>
                    {crewBurst > 0 && (
                      <span
                        aria-hidden="true"
                        className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#FDBA45] text-[8px] font-bold text-[#6F4B00] shadow-xs"
                      >
                        ✦
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </header>

            {/* 9x16 Driftwood Game Board Stage */}
            <main className="relative z-10 flex min-h-0 flex-1 items-center justify-center px-2 py-0.5">
              <canvas
                ref={canvasRef}
                className="block h-full w-full touch-none select-none"
                aria-label="Sea Glass Match-3 Puzzle Board"
              />

              {feedback && !snap.won && !showOutOfMoves && (
                <div className="pointer-events-none absolute top-2 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-[#BEC9C2] bg-white/96 px-3 py-1 font-body text-[12px] font-bold text-[#00513D] shadow-sm">
                  {feedback}
                </div>
              )}
            </main>

            {/* Clean 4-Booster Bottom Tray (original tools tucked into Settings / Pause drawer) */}
            <footer className="relative z-10 shrink-0 px-3 pt-1.5 pb-3">
              <div className="grid grid-cols-4 gap-2 rounded-[18px] border-2 border-[#BEC9C2] bg-white/95 p-2 shadow-sm">
                {SHOP_BOOSTERS.map((item) => {
                  const owned = meta.boosters[item.id];
                  const isArmed = armedBooster === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleTapBooster(item.id)}
                      className={`relative flex flex-col items-center justify-center gap-1 rounded-[12px] border-2 py-2 transition-all active:translate-y-px ${
                        isArmed
                          ? 'border-[#D99B26] bg-[#FFF4D6] shadow-sm ring-2 ring-[#FDBA45]/50'
                          : owned > 0
                            ? 'border-[#BEC9C2] bg-[#F7FAF6] hover:bg-[#EBEFEB]'
                            : 'border-[#D7DBD7] bg-[#F7FAF6] opacity-60'
                      }`}
                    >
                      <BoosterIcon kind={item.id} className="h-9 w-9" />
                      <span className="font-body text-[11px] leading-none font-bold text-[#181C1A]">
                        {item.shortName}
                      </span>
                      <span
                        className={`absolute -top-1.5 -right-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 font-mono text-[11px] leading-none font-bold tabular-nums shadow-sm ${
                          owned > 0
                            ? 'bg-[#00513D] text-white'
                            : 'bg-[#BA1A1A] text-white'
                        }`}
                      >
                        {owned}
                      </span>
                    </button>
                  );
                })}
              </div>
            </footer>
          </div>
        )}
      </div>

      {/* Modals */}
      {settingsOpen && (
        <SettingsModal
          meta={meta}
          gameplayTools={
            screen === 'play'
              ? {
                  activeLevelIndex: snap.levelIndex,
                  undoDepth: snap.undoDepth,
                  onUndo: () => vpRef.current?.undo(),
                  onHint: () => vpRef.current?.triggerHint(),
                  onResetBoard: handleRetryLevel,
                  onOpenGuide: () => setGuideOpen(true),
                  onSwitchLevel: handleSwitchLevelInGame,
                }
              : undefined
          }
          onToggleSound={() => setMeta((p) => ({ ...p, soundEnabled: !p.soundEnabled }))}
          onToggleShake={() => setMeta((p) => ({ ...p, shakeEnabled: !p.shakeEnabled }))}
          onToggleUnlimited={() => setMeta((p) => ({ ...p, unlimitedMoves: !p.unlimitedMoves }))}
          onResetProgress={handleResetProgress}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {guideOpen && <PowerGuide variant="modal" onClose={() => setGuideOpen(false)} />}

      {screen === 'play' && snap.won && (
        <LevelCompleteModal
          levelId={activeLevel.id}
          levelIndex={snap.levelIndex}
          score={snap.score}
          unusedMoves={unusedMoves}
          starsEarned={starsEarned}
          coinsEarned={coinsEarned}
          claimed={winClaimed}
          meta={meta}
          unlimitedMoves={meta.unlimitedMoves}
          onClaim={bankWinReward}
          onNextLevel={() => {
            bankWinReward();
            handleSwitchLevelInGame(snap.levelIndex + 1);
          }}
          onGoCove={() => {
            bankWinReward();
            setScreen('cove');
          }}
          onGoMap={() => {
            bankWinReward();
            setScreen('map');
          }}
        />
      )}

      {screen === 'play' && !snap.won && showOutOfMoves && (
        <OutOfMovesModal
          levelId={activeLevel.id}
          goals={snap.goals}
          meta={meta}
          continueCost={CONTINUE_COST}
          onPlayOn={handlePlayOn}
          onRetry={handleRetryLevel}
          onGiveUp={() => {
            setShowOutOfMoves(false);
            setScreen('map');
          }}
        />
      )}
    </div>
  );
}
