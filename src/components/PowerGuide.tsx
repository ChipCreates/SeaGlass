import { X } from 'lucide-react';
import { STITCH_ASSETS } from '../game/assets';
import { PearlBombIcon, TideWhirlIcon, WaveDartIcon } from './StitchIcons';

const spriteBase = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');

interface PowerGuideProps {
  variant: 'panel' | 'modal';
  onClose?: () => void;
}

const POWER_ROWS = [
  {
    id: 'wave',
    icon: <WaveDartIcon className="h-8 w-8 shrink-0" />,
    name: 'Wave Dart',
    shape: '4 in a line',
    effect: 'Clears a full row or column',
  },
  {
    id: 'scout',
    icon: (
      <img
        src={`${spriteBase}sprites/powerups/2x/otter_scout.png`}
        alt="Otter Scout"
        className="h-8 w-8 shrink-0 object-contain"
      />
    ),
    name: 'Otter Scout',
    shape: '2×2 square',
    effect: 'Flies straight to a goal tile',
  },
  {
    id: 'pearl',
    icon: <PearlBombIcon className="h-8 w-8 shrink-0" />,
    name: 'Pearl Bomb',
    shape: 'L or T shape',
    effect: 'Blasts a 3×3 ocean cluster',
  },
  {
    id: 'whirl',
    icon: <TideWhirlIcon className="h-8 w-8 shrink-0" />,
    name: 'Tide Whirl',
    shape: '5 in a line',
    effect: 'Wipes every piece of one color',
  },
  {
    id: 'cross',
    icon: (
      <img
        src={`${spriteBase}sprites/powerups/2x/riptide_cross.png`}
        alt="Riptide Cross"
        className="h-8 w-8 shrink-0 object-contain"
      />
    ),
    name: 'Riptide Cross',
    shape: '4+ L/T shape',
    effect: 'Blasts full row & column',
  },
  {
    id: 'flare',
    icon: (
      <img
        src={`${spriteBase}sprites/powerups/2x/harbor_flare.png`}
        alt="Harbor Flare"
        className="h-8 w-8 shrink-0 object-contain"
      />
    ),
    name: 'Harbor Flare',
    shape: '6+ L/T shape',
    effect: 'Wide 5×5 starburst blast',
  },
  {
    id: 'conch',
    icon: (
      <img
        src={`${spriteBase}sprites/powerups/2x/siren_conch.png`}
        alt="Siren Conch"
        className="h-8 w-8 shrink-0 object-contain"
      />
    ),
    name: 'Siren Conch',
    shape: '6+ in a line',
    effect: 'Clears a color + crate splash',
  },
  {
    id: 'barnacle',
    icon: (
      <img
        src={`${spriteBase}sprites/powerups/2x/barnacle_lock.png`}
        alt="Barnacle Lock"
        className="h-8 w-8 shrink-0 object-contain"
      />
    ),
    name: 'Barnacle Lock',
    shape: 'Net blocker',
    effect: 'Match through to snap it free',
  },
];

const COMBO_TIPS = [
  { pair: 'Scout + Bomb', effect: 'Delivers a 3×3 blast to a goal' },
  { pair: 'Scout + Scout', effect: 'Launches 3 homing Scouts' },
  { pair: 'Bomb + Wave', effect: 'Sweeps 3 rows and 3 columns' },
  { pair: 'Whirl + Whirl', effect: 'Clears the entire board once' },
];

export function PowerGuide({ variant, onClose }: PowerGuideProps) {
  const inner = (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-[20px] leading-tight font-bold text-[#181C1A]">
            Field Guide
          </h2>
          <p className="font-body text-[12px] font-medium text-[#3F4944]">
            Swap any two specials to combine
          </p>
        </div>
        {variant === 'modal' && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[#BEC9C2] bg-white text-[#181C1A] hover:bg-[#F1F4F0]"
          >
            <X className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="relative flex items-center gap-2.5 overflow-hidden rounded-[14px] border-2 border-[#BEC9C2] bg-[#F1F4F0] p-2.5">
        <img
          src={STITCH_ASSETS.soraia}
          alt="Soraia the Glassblower"
          className="h-12 w-12 shrink-0 rounded-full border-2 border-white object-cover shadow-xs"
        />
        <p className="font-body text-[12px] leading-snug font-medium text-[#181C1A]">
          Tap any bottom booster, then tap the board to trigger it without spending a move!
        </p>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {POWER_ROWS.map((item) => (
          <div
            key={item.id}
            className="flex items-center gap-2.5 rounded-[12px] border border-[#BEC9C2] bg-[#F7FAF6] px-2.5 py-2"
          >
            {item.icon}
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate font-display text-[14px] font-bold text-[#181C1A]">
                  {item.name}
                </span>
                <span className="shrink-0 rounded-full bg-[#DAE5DE] px-2 py-0.5 font-body text-[10px] leading-none font-bold text-[#00513D]">
                  {item.shape}
                </span>
              </div>
              <p className="font-body text-[11.5px] leading-snug font-medium text-[#3F4944]">
                {item.effect}
              </p>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-[12px] border border-[#BEC9C2] bg-[#F1F4F0] p-2.5">
        <h3 className="font-display text-[13px] font-bold text-[#181C1A]">Favorite Combos</h3>
        <dl className="mt-1.5 space-y-1">
          {COMBO_TIPS.map((c) => (
            <div key={c.pair} className="flex items-baseline justify-between gap-2 text-[11.5px]">
              <dt className="shrink-0 font-bold text-[#00513D]">{c.pair}</dt>
              <dd className="text-right font-medium text-[#3F4944]">{c.effect}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="space-y-0.5 text-center font-body text-[11px] font-medium text-[#6F7974]">
        <p>Rising Tide: match at the foam line on your first clear to push water back</p>
        <p>Double-tap a power-up to fire · Z Undo · H Hint · R Reset</p>
      </div>
    </div>
  );

  if (variant === 'modal') {
    return (
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A2E35]/70 p-4 backdrop-blur-[2px]"
        role="dialog"
        aria-modal="true"
        aria-label="Power-up field guide"
        onClick={onClose}
      >
        <div
          className="max-h-[calc(100dvh-2rem)] w-full max-w-[380px] overflow-y-auto rounded-[24px] border-2 border-[#BEC9C2] bg-white p-4 shadow-xl no-scrollbar sm:max-w-[640px] sm:p-5"
          onClick={(e) => e.stopPropagation()}
        >
          {inner}
        </div>
      </div>
    );
  }

  return (
    <aside
      className="flex max-h-full w-full flex-col overflow-y-auto rounded-[20px] border-2 border-[#BEC9C2] bg-white/95 p-4 shadow-sm backdrop-blur-md no-scrollbar"
      aria-label="Power-up field guide"
    >
      {inner}
    </aside>
  );
}
