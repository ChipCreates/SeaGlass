import {
  HelpCircle,
  Lightbulb,
  RefreshCw,
  RotateCcw,
  Smartphone,
  Sparkles,
  Undo2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { PlayerMetaState } from '../game/store';
import { GEM_LEVELS } from '../gem/levels';

export interface GameplayToolsProps {
  activeLevelIndex: number;
  undoDepth: number;
  onUndo: () => void;
  onHint: () => void;
  onResetBoard: () => void;
  onOpenGuide: () => void;
  onSwitchLevel: (index: number) => void;
}

interface SettingsModalProps {
  meta: PlayerMetaState;
  gameplayTools?: GameplayToolsProps;
  onToggleSound: () => void;
  onToggleShake: () => void;
  onToggleUnlimited: () => void;
  onResetProgress: () => void;
  onClose: () => void;
}

function ToggleRow({
  icon,
  label,
  description,
  enabled,
  onToggle,
}: {
  icon: React.ReactNode;
  label: string;
  description: string;
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      role="switch"
      aria-checked={enabled}
      className="flex w-full items-center justify-between gap-3 rounded-[14px] border-2 border-[#BEC9C2] bg-[#F1F4F0] px-3 py-2.5 text-left transition-colors hover:bg-[#E6E9E5]"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#BEC9C2] bg-white text-[#00513D]">
          {icon}
        </div>
        <div className="min-w-0">
          <div className="font-display text-[15px] leading-tight font-bold text-[#181C1A]">
            {label}
          </div>
          <div className="font-body text-[12px] font-medium text-[#3F4944]">
            {description}
          </div>
        </div>
      </div>

      <span
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
          enabled
            ? 'border-[#003829] bg-[#00513D]'
            : 'border-[#89938D] bg-[#D7DBD7]'
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${
            enabled ? 'translate-x-[22px]' : 'translate-x-[3px]'
          }`}
        />
      </span>
    </button>
  );
}

export function SettingsModal({
  meta,
  gameplayTools,
  onToggleSound,
  onToggleShake,
  onToggleUnlimited,
  onResetProgress,
  onClose,
}: SettingsModalProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A2E35]/70 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
      onClick={onClose}
    >
      <div
        className="max-h-[calc(100dvh-2rem)] w-full max-w-[380px] overflow-y-auto rounded-[24px] border-2 border-[#BEC9C2] bg-white shadow-xl no-scrollbar"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b-2 border-[#BEC9C2] bg-[#F7FAF6] px-4 py-3">
          <div>
            <h2 className="font-display text-[20px] leading-tight font-bold text-[#181C1A]">
              Settings
            </h2>
            <p className="font-body text-[12px] font-medium text-[#3F4944]">
              Sea Glass · No ads, always yours
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#BEC9C2] bg-white text-[#181C1A] transition-colors hover:bg-[#F1F4F0]"
          >
            <X className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
          </button>
        </div>

        <div className="flex flex-col gap-2.5 p-4">
          {gameplayTools && (
            <div className="flex flex-col gap-2 rounded-[14px] border-2 border-[#BEC9C2] bg-[#F7FAF6] p-2.5">
              <div className="flex items-center justify-between">
                <span className="font-display text-[14px] leading-none font-bold text-[#181C1A]">
                  Pause / Tools
                </span>
                <div
                  role="tablist"
                  aria-label="Level switcher"
                  className="inline-flex items-center gap-0.5 rounded-[8px] bg-[#EBEFEB] p-0.5"
                >
                  {(() => {
                    const activeLoc = (GEM_LEVELS[gameplayTools.activeLevelIndex] ?? GEM_LEVELS[0]).location;
                    return GEM_LEVELS.map((lvl, idx) => ({ lvl, idx }))
                      .filter(({ lvl }) => lvl.location === activeLoc)
                      .map(({ lvl, idx }) => {
                        const active = idx === gameplayTools.activeLevelIndex;
                        return (
                          <button
                            key={lvl.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            onClick={() => {
                              gameplayTools.onSwitchLevel(idx);
                              onClose();
                            }}
                            className={`rounded-[6px] px-2 py-0.5 font-body text-[11px] leading-none font-bold transition-colors ${
                              active
                                ? 'bg-[#00513D] text-white'
                                : 'text-[#3F4944] hover:bg-[#DAE5DE]'
                            }`}
                          >
                            L{lvl.id}
                          </button>
                        );
                      });
                  })()}
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  disabled={gameplayTools.undoDepth === 0}
                  onClick={() => {
                    gameplayTools.onUndo();
                    onClose();
                  }}
                  className="flex flex-col items-center gap-1 rounded-[10px] border border-[#BEC9C2] bg-white py-2 text-[#181C1A] transition-colors hover:bg-[#F1F4F0] disabled:opacity-45"
                >
                  <Undo2 className="h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
                  <span className="font-body text-[11px] leading-none font-bold">
                    Undo{gameplayTools.undoDepth > 0 ? ` (${gameplayTools.undoDepth})` : ''}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameplayTools.onHint();
                    onClose();
                  }}
                  className="flex flex-col items-center gap-1 rounded-[10px] border border-[#BEC9C2] bg-white py-2 text-[#D99B26] transition-colors hover:bg-[#F1F4F0]"
                >
                  <Lightbulb className="h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
                  <span className="font-body text-[11px] leading-none font-bold text-[#181C1A]">
                    Hint
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    gameplayTools.onResetBoard();
                    onClose();
                  }}
                  className="flex flex-col items-center gap-1 rounded-[10px] border border-[#BEC9C2] bg-white py-2 text-[#181C1A] transition-colors hover:bg-[#F1F4F0]"
                >
                  <RefreshCw className="h-4 w-4" strokeWidth={2.4} aria-hidden="true" />
                  <span className="font-body text-[11px] leading-none font-bold">
                    Reset
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    gameplayTools.onOpenGuide();
                  }}
                  className="flex flex-col items-center gap-1 rounded-[10px] border border-[#BEC9C2] bg-white py-2 text-[#00513D] transition-colors hover:bg-[#F1F4F0]"
                >
                  <HelpCircle className="h-4 w-4" strokeWidth={2.2} aria-hidden="true" />
                  <span className="font-body text-[11px] leading-none font-bold text-[#181C1A]">
                    Guide
                  </span>
                </button>
              </div>
            </div>
          )}

          <ToggleRow
            icon={
              meta.soundEnabled ? (
                <Volume2 className="h-5 w-5" aria-hidden="true" />
              ) : (
                <VolumeX className="h-5 w-5 text-[#6F7974]" aria-hidden="true" />
              )
            }
            label="Sound Effects"
            description="Ocean chimes and pop cues"
            enabled={meta.soundEnabled}
            onToggle={onToggleSound}
          />

          <ToggleRow
            icon={<Smartphone className="h-5 w-5" aria-hidden="true" />}
            label="Blast Shake"
            description="Board punch on power combos"
            enabled={meta.shakeEnabled}
            onToggle={onToggleShake}
          />

          <ToggleRow
            icon={<Sparkles className="h-5 w-5" aria-hidden="true" />}
            label="Unlimited Moves"
            description="Relaxed play with no move limit"
            enabled={meta.unlimitedMoves}
            onToggle={onToggleUnlimited}
          />

          <div className="mt-1 border-t border-[#BEC9C2] pt-3">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full border-2 border-[#BEC9C2] bg-[#F1F4F0] px-4 py-2 font-body text-[13px] font-bold text-[#BA1A1A] transition-colors hover:bg-[#FFDAD6]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reset Cove Progress</span>
              </button>
            ) : (
              <div className="flex flex-col gap-2 rounded-[14px] border-2 border-[#BA1A1A]/40 bg-[#FFDAD6]/45 p-2.5 text-center">
                <span className="font-body text-[12px] font-bold text-[#93000A]">
                  Reset coins, stars, boosters, and cove tasks?
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-full border-2 border-[#BEC9C2] bg-white px-3 py-1.5 font-body text-[12px] font-bold text-[#181C1A]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmReset(false);
                      onResetProgress();
                    }}
                    className="rounded-full border-2 border-[#93000A] bg-[#BA1A1A] px-3 py-1.5 font-body text-[12px] font-bold text-white"
                  >
                    Confirm Reset
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
