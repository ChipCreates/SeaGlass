import {
  Box,
  Check,
  Cherry,
  Compass,
  Gem,
  Lightbulb,
  Mountain,
  RotateCcw,
  Square,
  Trees,
  Undo2,
  Vibrate,
  Volume2,
  VolumeX,
  Wheat,
} from 'lucide-react';
import { MATCH_LEVELS } from '../match3/levels';
import {
  GOAL_LABEL,
  type GoalProgress,
  type GoalType,
  type MatchSettings,
} from '../match3/types';

interface BoardHudProps {
  levelIndex: number;
  goals: GoalProgress[];
  undoDepth: number;
  completedLevels: number[];
  settings: MatchSettings;
  onSelectLevel: (index: number) => void;
  onUndo: () => void;
  onHint: () => void;
  onRestart: () => void;
  onToggleSetting: (key: keyof MatchSettings) => void;
}

function GoalIcon({ type }: { type: GoalType }) {
  const cls = 'h-4 w-4 shrink-0';
  switch (type) {
    case 'goat':
      return <span className="inline-flex h-4 w-4 items-center justify-center rounded-sm bg-[#1f5c4e] text-[10px] font-bold text-[#f4ede2]">G</span>;
    case 'treasure':
      return <Gem className={`${cls} text-[#c88a12]`} strokeWidth={2.2} />;
    case 'crate':
      return <Box className={`${cls} text-[#966130]`} strokeWidth={2.2} />;
    case 'log':
      return <Trees className={`${cls} text-[#8a552a]`} strokeWidth={2.2} />;
    case 'brick':
      return <Square className={`${cls} fill-[#c84b36] text-[#9b3422]`} strokeWidth={1.8} />;
    case 'stone':
      return <Mountain className={`${cls} text-[#556f84]`} strokeWidth={2.2} />;
    case 'hay':
      return <Wheat className={`${cls} text-[#bf8c1c]`} strokeWidth={2.2} />;
    case 'melon':
      return <Cherry className={`${cls} text-[#237449]`} strokeWidth={2.2} />;
  }
}

export function BoardHud({
  levelIndex,
  goals,
  undoDepth,
  completedLevels,
  settings,
  onSelectLevel,
  onUndo,
  onHint,
  onRestart,
  onToggleSetting,
}: BoardHudProps) {
  const surfaceCls =
    'bg-[rgba(244,247,249,0.94)] border border-[rgba(22,32,38,0.14)] shadow-[0_6px_22px_rgba(22,32,38,0.12)]';

  return (
    <>
      <div
        className={`pointer-events-auto absolute top-4 left-1/2 z-20 flex -translate-x-1/2 items-center gap-3 rounded-[10px] px-3.5 py-2 ${surfaceCls}`}
        aria-label="Level goals"
      >
        {goals.map((g) => {
          const remaining = Math.max(0, g.target - g.current);
          const done = remaining === 0;
          return (
            <div
              key={g.type}
              className={`flex items-center gap-1.5 whitespace-nowrap px-1.5 py-0.5 text-[13px] font-medium ${
                done ? 'text-[#1f5c4e]' : 'text-[#1b2730]'
              }`}
            >
              <GoalIcon type={g.type} />
              <span className="hidden sm:inline">{GOAL_LABEL[g.type]}</span>
              <span className="tabular-nums font-semibold">
                {done ? <Check className="h-4 w-4 text-[#1f5c4e]" strokeWidth={2.6} /> : remaining}
              </span>
            </div>
          );
        })}
      </div>

      <div
        className={`pointer-events-auto absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 flex-wrap items-center justify-center gap-1.5 rounded-[10px] px-2.5 py-2 ${surfaceCls}`}
        role="toolbar"
        aria-label="Game controls"
      >
        <div className="flex items-center gap-1 border-r border-[rgba(22,32,38,0.12)] pr-2">
          {MATCH_LEVELS.map((lvl, idx) => {
            const active = idx === levelIndex;
            const completed = completedLevels.includes(lvl.id);
            return (
              <button
                key={lvl.id}
                type="button"
                onClick={() => onSelectLevel(idx)}
                className={`flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-[7px] px-2.5 text-[12px] font-semibold transition-colors ${
                  active
                    ? 'bg-[#1f5c4e] text-white'
                    : 'text-[#24343f] hover:bg-[rgba(22,32,38,0.08)]'
                }`}
                title={lvl.title}
              >
                <span className="tabular-nums">L{lvl.id}</span>
                {completed && (
                  <Check
                    className={`h-3.5 w-3.5 ${active ? 'text-[#d9f3e7]' : 'text-[#1f5c4e]'}`}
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
          <span>Undo</span>
          <span className="tabular-nums text-[11px] opacity-70">{undoDepth}</span>
        </button>

        <button
          type="button"
          onClick={onHint}
          className="flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[7px] px-2.5 text-[12px] font-medium text-[#1b2730] transition-colors hover:bg-[rgba(22,32,38,0.08)]"
          title="Highlight a move"
        >
          <Lightbulb className="h-3.5 w-3.5 text-[#c88a12]" />
          <span>Hint</span>
        </button>

        <button
          type="button"
          onClick={onRestart}
          className="flex h-8 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[7px] px-2.5 text-[12px] font-medium text-[#1b2730] transition-colors hover:bg-[rgba(22,32,38,0.08)]"
          title="Restart level (R)"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Restart</span>
        </button>

        <div className="flex items-center gap-0.5 border-l border-[rgba(22,32,38,0.12)] pl-1.5">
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

          <button
            type="button"
            onClick={() => onToggleSetting('tiltCamera')}
            aria-label={settings.tiltCamera ? 'Disable 3D tilt' : 'Enable 3D tilt'}
            title={settings.tiltCamera ? '3D tilt on' : '3D tilt off'}
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px] transition-colors ${
              settings.tiltCamera
                ? 'text-[#1f5c4e] hover:bg-[rgba(31,92,78,0.1)]'
                : 'text-[#6c7b86] hover:bg-[rgba(22,32,38,0.08)]'
            }`}
          >
            <Compass className="h-4 w-4" />
          </button>
        </div>
      </div>
    </>
  );
}
