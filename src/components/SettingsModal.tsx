import { RotateCcw, Smartphone, Sparkles, Volume2, VolumeX, X } from 'lucide-react';
import { useState } from 'react';
import type { PlayerMetaState } from '../game/store';

interface SettingsModalProps {
  meta: PlayerMetaState;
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
        className="w-full max-w-[360px] overflow-hidden rounded-[24px] border-2 border-[#BEC9C2] bg-white shadow-xl"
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
