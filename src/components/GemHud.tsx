import {
  Box,
  Check,
  Flame,
  Gem,
  HelpCircle,
  Lightbulb,
  RotateCcw,
  Undo2,
  Vibrate,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GEM_LEVELS } from '../gem/levels';
import {
  GEM_HEX,
  GOAL_LABEL,
  type GemSettings,
  type GoalKind,
  type GoalState,
} from '../gem/types';

interface GemHudProps {
  levelIndex: number;
  goals: GoalState[];
  undoDepth: number;
  completedLevels: number[];
  settings: GemSettings;
  onSelectLevel: (idx: number) => void;
  onUndo: () => void;
  onHint: () => void;
  onRestart: () => void;
  onOpenGuide: () => void;
  onToggleSetting: (key: keyof GemSettings) => void;
}

function GoalIcon({ kind }: { kind: GoalKind }) {
  if (kind === 'crate') {
    return <Box className="h-4 w-4 shrink-0 text-[#966130]" strokeWidth={2.2} />;
  }
  if (kind === 'plate') {
    return (
      <span
        className="inline-block h-3.5 w-3.5 shrink-0 rounded-[3px] border border-[#2f99a3] bg-[#8be4e8]"
        aria-hidden="true"
      />
    );
  }
  if (kind === 'lantern') {
    return <Flame className="h-4 w-4 shrink-0 text-[#d48814]" strokeWidth={2.3} />;
  }
  if (kind === 'treasure') {
    return <Gem className="h-4 w-4 shrink-0 text-[#c99212]" strokeWidth={2.2} />;
  }

  const pal = GEM_HEX[kind];
  if (kind === 'ruby') {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
        <polygon points="8,2 16,2 22,8 22,16 16,22 8,22 2,16 2,8" fill={pal.base} stroke={pal.dark} strokeWidth="1.6" />
        <polygon points="9,6 15,6 18,9 18,15 15,18 9,18 6,15 6,9" fill={pal.light} fillOpacity="0.45" />
      </svg>
    );
  }
  if (kind === 'sapphire') {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
        <polygon points="12,1.5 22,12 12,22.5 2,12" fill={pal.base} stroke={pal.dark} strokeWidth="1.6" />
        <polygon points="12,6.5 17,12 12,17.5 7,12" fill={pal.light} fillOpacity="0.48" />
      </svg>
    );
  }
  if (kind === 'emerald') {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
        <polygon points="6.5,3 17.5,3 21,6.5 21,17.5 17.5,21 6.5,21 3,17.5 3,6.5" fill={pal.base} stroke={pal.dark} strokeWidth="1.6" />
        <rect x="7" y="7" width="10" height="10" rx="1.5" fill={pal.light} fillOpacity="0.45" />
      </svg>
    );
  }
  if (kind === 'topaz') {
    return (
      <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
        <polygon points="12,2 21,7 21,17 12,22 3,17 3,7" fill={pal.base} stroke={pal.dark} strokeWidth="1.6" />
        <polygon points="12,6.5 17,9.5 17,14.5 12,17.5 7,14.5 7,9.5" fill={pal.light} fillOpacity="0.45" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <polygon points="12,2 22,9.5 18.2,21 5.8,21 2,9.5" fill={pal.base} stroke={pal.dark} strokeWidth="1.6" />
      <polygon points="12,6.5 17.5,10.5 15.5,17 8.5,17 6.5,10.5" fill={pal.light} fillOpacity="0.45" />
    </svg>
  );
}

export function GemHud({
  levelIndex,
  goals,
  undoDepth,
  completedLevels,
  settings,
  onSelectLevel,
  onUndo,
  onHint,
  onRestart,
  onOpenGuide,
  onToggleSetting,
}: GemHudProps) {
  const surface =
    'bg-[rgba(244,248,250,0.92)] backdrop-blur-md border border-[rgba(22,38,48,0.14)] shadow-[0_8px_24px_rgba(18,38,50,0.14)]';

  return (
    <>
      <div
        className={`pointer-events-auto absolute top-2.5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rounded-[11px] px-3.5 py-1.5 sm:top-3.5 sm:gap-4 sm:px-5 sm:py-2 ${surface}`}
        aria-label="Level goals"
      >
        {goals.map((g) => {
          const left = Math.max(0, g.target - g.current);
          const done = left === 0;
          const pct = g.target > 0 ? Math.min(100, Math.round((g.current / g.target) * 100)) : 100;
          return (
            <div
              key={g.kind}
              className={`flex min-w-[44px] flex-col gap-0.5 ${
                done ? 'text-[#1f5c4e]' : 'text-[#1a262f]'
              }`}
            >
              <div className="flex items-center justify-center gap-1.5 whitespace-nowrap text-[13px] font-medium">
                <GoalIcon kind={g.kind} />
                <span className="hidden sm:inline">{GOAL_LABEL[g.kind]}</span>
                <span className="tabular-nums font-semibold">
                  {done ? <Check className="h-4 w-4 text-[#1f5c4e]" strokeWidth={2.6} /> : left}
                </span>
              </div>
              <div className="h-[2.5px] w-full overflow-hidden rounded-full bg-[rgba(22,38,48,0.12)]">
                <div
                  className="h-full rounded-full bg-[#1f5c4e] transition-[width] duration-200"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div
        className={`pointer-events-auto absolute bottom-2.5 left-1/2 z-20 flex max-w-[calc(100vw-16px)] -translate-x-1/2 flex-nowrap items-center justify-center gap-1 overflow-x-auto rounded-[11px] px-2 py-1 sm:bottom-3.5 sm:gap-1.5 sm:px-2.5 sm:py-1.5 ${surface}`}
        role="toolbar"
        aria-label="Game controls"
      >
        {/* Level quick-switch stays visible on mobile/tablet where left sidebar is hidden */}
        <div className="flex items-center gap-1 border-r border-[rgba(22,32,38,0.12)] pr-1.5 lg:hidden">
          {GEM_LEVELS.map((lvl, idx) => {
            const active = idx === levelIndex;
            const done = completedLevels.includes(lvl.id);
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => onSelectLevel(idx)}
                className={`flex h-8 shrink-0 items-center gap-0.5 whitespace-nowrap rounded-[7px] px-2 text-[12px] font-semibold transition-colors ${
                  active
                    ? 'bg-[#1f5c4e] text-white'
                    : 'text-[#24343f] hover:bg-[rgba(22,32,38,0.08)]'
                }`}
                title={lvl.title}
              >
                <span className="tabular-nums">L{lvl.id}</span>
                {done && (
                  <Check
                    className={`h-3 w-3 ${active ? 'text-[#d9f3e7]' : 'text-[#1f5c4e]'}`}
                    strokeWidth={2.6}
                  />
                )}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onUndo}
          disabled={undoDepth === 0}
          className="flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[7px] px-2.5 text-[12px] font-medium text-[#1b2730] transition-colors hover:bg-[rgba(22,32,38,0.08)] disabled:cursor-not-allowed disabled:opacity-40"
          title="Undo last move (Z)"
        >
          <Undo2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Undo</span>
          <span className="tabular-nums text-[11px] opacity-65">{undoDepth}</span>
        </button>

        <button
          type="button"
          onClick={onHint}
          className="flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[7px] px-2.5 text-[12px] font-medium text-[#1b2730] transition-colors hover:bg-[rgba(22,32,38,0.08)]"
          title="Show best move (H)"
        >
          <Lightbulb className="h-3.5 w-3.5 text-[#c88a12]" />
          <span className="hidden sm:inline">Hint</span>
        </button>

        <button
          type="button"
          onClick={onRestart}
          className="flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[7px] px-2.5 text-[12px] font-medium text-[#1b2730] transition-colors hover:bg-[rgba(22,32,38,0.08)]"
          title="Restart level (R)"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Restart</span>
        </button>

        <div className="flex items-center gap-0.5 border-l border-[rgba(22,32,38,0.12)] pl-1">
          <button
            type="button"
            onClick={onOpenGuide}
            aria-label="Open power-up guide"
            title="Power-up guide"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px] text-[#334b5a] transition-colors hover:bg-[rgba(22,32,38,0.08)] lg:hidden"
          >
            <HelpCircle className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onToggleSetting('soundEnabled')}
            aria-label={settings.soundEnabled ? 'Mute sound' : 'Unmute sound'}
            title={settings.soundEnabled ? 'Sound on' : 'Sound off'}
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px] transition-colors ${
              settings.soundEnabled
                ? 'text-[#1f5c4e] hover:bg-[rgba(31,92,78,0.1)]'
                : 'text-[#6c7b86] hover:bg-[rgba(22,32,38,0.08)]'
            }`}
          >
            {settings.soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => onToggleSetting('shakeEnabled')}
            aria-label={settings.shakeEnabled ? 'Disable blast shake' : 'Enable blast shake'}
            title={settings.shakeEnabled ? 'Shake on' : 'Shake off'}
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px] transition-colors ${
              settings.shakeEnabled
                ? 'text-[#1f5c4e] hover:bg-[rgba(31,92,78,0.1)]'
                : 'text-[#6c7b86] hover:bg-[rgba(22,32,38,0.08)]'
            }`}
          >
            <Vibrate className="h-4 w-4" />
          </button>
        </div>
      </div>
    </>
  );
}
