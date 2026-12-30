import {
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  RotateCcw,
  Settings2,
  Shuffle,
  Undo2,
  Volume2,
  VolumeX,
  ArrowUpRight,
  Zap,
  Check,
} from 'lucide-react';
import { useState } from 'react';
import { FARM_LEVELS } from '../core/farmLevels';
import {
  PIECE_COUNTS,
  PILE_LAYOUT_LABEL,
  type GameMode,
  type GraphicsQuality,
  type PieceCountOption,
  type PileLayout,
  type ToolInventory,
  type ToolKind,
  type ToySettings,
} from '../core/types';

interface ControlDockProps {
  mode: GameMode;
  levelIndex: number;
  completedLevels: number[];
  pieceCount: PieceCountOption;
  layout: PileLayout;
  undoDepth: number;
  tools: ToolInventory;
  armedTool: ToolKind | null;
  settings: ToySettings;
  collapsed: boolean;
  onToggleCollapse: () => void;
  onSelectFarmLevel: (index: number) => void;
  onSelectToyMode: () => void;
  onPieceCountChange: (count: PieceCountOption) => void;
  onLayoutChange: (layout: PileLayout) => void;
  onArmTool: (tool: ToolKind | null) => void;
  onUndo: () => void;
  onRestart: () => void;
  onShuffle: () => void;
  onResetCamera: () => void;
  onSettingsChange: (next: ToySettings) => void;
}

const LAYOUT_KEYS: PileLayout[] = ['mixed', 'timber-wall', 'quarry', 'with-pipes'];
const QUALITY_OPTIONS: Array<{ value: GraphicsQuality; label: string }> = [
  { value: 'auto', label: 'Auto' },
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

export function ControlDock({
  mode,
  levelIndex,
  completedLevels,
  pieceCount,
  layout,
  undoDepth,
  tools,
  armedTool,
  settings,
  collapsed,
  onToggleCollapse,
  onSelectFarmLevel,
  onSelectToyMode,
  onPieceCountChange,
  onLayoutChange,
  onArmTool,
  onUndo,
  onRestart,
  onShuffle,
  onResetCamera,
  onSettingsChange,
}: ControlDockProps) {
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-20 flex flex-col items-center px-3">
      {/* Settings drawer anchored cleanly above the dock */}
      {settingsOpen && !collapsed && (
        <div
          className="pointer-events-auto mb-2 w-full max-w-[460px] rounded-xl border border-[#162026]/14 bg-[#f4f7f9]/96 p-4 text-[#162026] shadow-lg"
          role="dialog"
          aria-label="Game settings"
        >
          {mode === 'toy' && (
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-[#162026]/10">
              <span className="text-xs font-semibold">Toy layout</span>
              <div className="flex flex-wrap items-center gap-1">
                {LAYOUT_KEYS.map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onLayoutChange(key)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      layout === key
                        ? 'bg-[#1f5c4e] text-white'
                        : 'text-[#44535d] hover:bg-[#162026]/6 hover:text-[#162026]'
                    }`}
                  >
                    {PILE_LAYOUT_LABEL[key]}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() =>
                onSettingsChange({ ...settings, soundEnabled: !settings.soundEnabled })
              }
              className="flex items-center justify-between rounded-lg border border-[#162026]/12 bg-white/85 px-3 py-2 text-xs font-medium text-[#162026] hover:bg-white transition-colors"
            >
              <span className="flex items-center gap-2">
                {settings.soundEnabled ? (
                  <Volume2 className="h-3.5 w-3.5 text-[#1f5c4e]" />
                ) : (
                  <VolumeX className="h-3.5 w-3.5 text-[#687882]" />
                )}
                Sound
              </span>
              <span className="tabular-nums text-[#52616b]">
                {settings.soundEnabled ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                onSettingsChange({ ...settings, shakeEnabled: !settings.shakeEnabled })
              }
              className="flex items-center justify-between rounded-lg border border-[#162026]/12 bg-white/85 px-3 py-2 text-xs font-medium text-[#162026] hover:bg-white transition-colors"
            >
              <span>Screen shake</span>
              <span className="tabular-nums text-[#52616b]">
                {settings.shakeEnabled ? 'On' : 'Off'}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                onSettingsChange({ ...settings, xrayHidden: !settings.xrayHidden })
              }
              className="flex items-center justify-between rounded-lg border border-[#162026]/12 bg-white/85 px-3 py-2 text-xs font-medium text-[#162026] hover:bg-white transition-colors sm:col-span-2"
            >
              <span className="flex items-center gap-2">
                <Eye className="h-3.5 w-3.5 text-[#1f5c4e]" />
                Show hidden pieces in cluster
              </span>
              <span className="tabular-nums text-[#52616b]">
                {settings.xrayHidden ? 'On' : 'Off'}
              </span>
            </button>
          </div>

          <div className="mt-3 flex items-center justify-between gap-3 pt-3 border-t border-[#162026]/10">
            <span className="text-xs font-medium text-[#44535d] whitespace-nowrap">
              Graphics
            </span>
            <div className="flex items-center gap-1 rounded-lg bg-[#162026]/6 p-1">
              {QUALITY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() =>
                    onSettingsChange({ ...settings, graphicsQuality: opt.value })
                  }
                  className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    settings.graphicsQuality === opt.value
                      ? 'bg-white text-[#162026] shadow-sm'
                      : 'text-[#52616b] hover:text-[#162026]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Collapse handle */}
      <button
        type="button"
        onClick={() => {
          setSettingsOpen(false);
          onToggleCollapse();
        }}
        className="pointer-events-auto mb-1 inline-flex items-center gap-1.5 rounded-t-lg border border-b-0 border-[#162026]/14 bg-[#f4f7f9]/92 px-3 py-1 text-[11px] font-medium text-[#3c4b55] hover:bg-white hover:text-[#162026] transition-colors whitespace-nowrap"
        aria-label={collapsed ? 'Show controls' : 'Hide controls'}
      >
        {collapsed ? (
          <>
            <ChevronUp className="h-3.5 w-3.5" />
            Controls
          </>
        ) : (
          <>
            <ChevronDown className="h-3.5 w-3.5" />
            Hide
          </>
        )}
      </button>

      {/* Main bottom dock */}
      {!collapsed && (
        <div
          className="pointer-events-auto flex max-w-[min(960px,96vw)] flex-wrap items-center justify-center gap-2 rounded-xl border border-[#162026]/14 bg-[#f4f7f9]/94 px-3 py-2 shadow-md"
          role="toolbar"
          aria-label="Game controls"
        >
          {/* Earned Royal Match-style Tool Tray (Farm rescue mode) */}
          {mode === 'farm' && (
            <>
              <div className="flex items-center gap-1.5" role="group" aria-label="Earned tools">
                <button
                  type="button"
                  disabled={tools.pitchfork === 0}
                  onClick={() => onArmTool(armedTool === 'pitchfork' ? null : 'pitchfork')}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    armedTool === 'pitchfork'
                      ? 'border-[#b87b16] bg-[#e5a229] text-[#162026]'
                      : tools.pitchfork > 0
                        ? 'border-[#c48b28]/60 bg-[#fdf3de] text-[#5c3e08] hover:bg-[#fae8be]'
                        : 'border-[#162026]/10 bg-white/55 text-[#75848e] cursor-not-allowed'
                  }`}
                  title="Match 4 touching pieces to earn a Pitchfork (flings any single piece)"
                >
                  <ArrowUpRight className="h-3.5 w-3.5" />
                  <span>Pitchfork</span>
                  <span className="font-mono text-[11px] tabular-nums opacity-85">
                    ×{tools.pitchfork}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={tools.bull === 0}
                  onClick={() => onArmTool(armedTool === 'bull' ? null : 'bull')}
                  className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    armedTool === 'bull'
                      ? 'border-[#b54420] bg-[#e05d30] text-white'
                      : tools.bull > 0
                        ? 'border-[#cf5730]/55 bg-[#fceae3] text-[#7a2a12] hover:bg-[#fad7ca]'
                        : 'border-[#162026]/10 bg-white/55 text-[#75848e] cursor-not-allowed'
                  }`}
                  title="Match 5+ touching pieces to earn a Bull (charges across a row)"
                >
                  <Zap className="h-3.5 w-3.5" />
                  <span>Bull</span>
                  <span className="font-mono text-[11px] tabular-nums opacity-85">
                    ×{tools.bull}
                  </span>
                </button>
              </div>
              <span className="hidden h-5 w-px bg-[#162026]/12 md:block" aria-hidden="true" />
            </>
          )}

          {/* Mode & Level Selector */}
          <div
            className="flex items-center gap-0.5 rounded-lg bg-[#162026]/7 p-0.5"
            role="group"
            aria-label="Level selector"
          >
            {FARM_LEVELS.map((lvl, idx) => {
              const active = mode === 'farm' && levelIndex === idx;
              const done = completedLevels.includes(lvl.id);
              return (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => onSelectFarmLevel(idx)}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-[#1f5c4e] text-white'
                      : 'text-[#44535d] hover:text-[#162026]'
                  }`}
                  title={`Farm Level ${lvl.id}: ${lvl.title}`}
                >
                  L{lvl.id}
                  {done && <Check className="h-3 w-3 opacity-85" />}
                </button>
              );
            })}
            <button
              type="button"
              onClick={onSelectToyMode}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                mode === 'toy'
                  ? 'bg-[#1f5c4e] text-white'
                  : 'text-[#44535d] hover:text-[#162026]'
              }`}
              title="Open 40-100 piece sandbox toy"
            >
              Toy
            </button>
          </div>

          {/* Sandbox piece count selector when in Toy mode */}
          {mode === 'toy' && (
            <div
              className="flex items-center gap-0.5 rounded-lg bg-[#162026]/7 p-0.5"
              role="group"
              aria-label="Piece count"
            >
              {PIECE_COUNTS.map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => onPieceCountChange(count)}
                  className={`rounded-md px-2 py-1.5 text-xs font-medium tabular-nums whitespace-nowrap shrink-0 transition-colors ${
                    pieceCount === count
                      ? 'bg-white text-[#162026] shadow-sm'
                      : 'text-[#44535d] hover:text-[#162026]'
                  }`}
                >
                  {count}
                </button>
              ))}
            </div>
          )}

          <span className="hidden h-5 w-px bg-[#162026]/12 sm:block" aria-hidden="true" />

          {/* Core play actions */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onUndo}
              disabled={undoDepth === 0}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#162026]/12 bg-white/85 px-2.5 text-xs font-medium text-[#162026] hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0 transition-colors"
              title="Undo last move (Z)"
            >
              <Undo2 className="h-3.5 w-3.5" />
              Undo
              {undoDepth > 0 && (
                <span className="font-mono text-[11px] tabular-nums text-[#52616b]">
                  {undoDepth}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onRestart}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#162026]/12 bg-white/85 px-2.5 text-xs font-medium text-[#162026] hover:bg-white whitespace-nowrap shrink-0 transition-colors"
              title="Restart level (R)"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restart
            </button>

            {mode === 'toy' && (
              <button
                type="button"
                onClick={onShuffle}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#162026]/12 bg-white/85 px-2.5 text-xs font-medium text-[#162026] hover:bg-white whitespace-nowrap shrink-0 transition-colors"
                title="Deal a fresh pile"
              >
                <Shuffle className="h-3.5 w-3.5" />
                New
              </button>
            )}

            <button
              type="button"
              onClick={onResetCamera}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-[#162026]/12 bg-white/85 px-2.5 text-[#162026] hover:bg-white shrink-0 transition-colors"
              title="Reset camera view"
              aria-label="Reset camera view"
            >
              <Compass className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen((prev) => !prev)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                settingsOpen
                  ? 'border-[#1f5c4e] bg-[#1f5c4e] text-white'
                  : 'border-[#162026]/12 bg-white/85 text-[#162026] hover:bg-white'
              }`}
              aria-expanded={settingsOpen}
              title="Audio, screen shake, and graphics"
            >
              <Settings2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Settings</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
