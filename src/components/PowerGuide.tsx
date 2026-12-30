import { X } from 'lucide-react';
import powerGuideImg from '../assets/images/power_guide_vignette_1798639776925.jpg';

interface PowerGuideProps {
  variant: 'panel' | 'modal';
  onClose?: () => void;
}

function PowerIcon({ kind }: { kind: 'arrow' | 'scout' | 'bomb' | 'prism' }) {
  if (kind === 'arrow') {
    return (
      <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden="true">
        <polygon points="10,4 22,4 28,10 28,22 22,28 10,28 4,22 4,10" fill="#2772dc" stroke="#113a7c" strokeWidth="1.6" />
        <line x1="7" y1="16" x2="25" y2="16" stroke="#fff5bd" strokeWidth="2.8" strokeLinecap="round" />
        <polygon points="27,16 21,11.5 21,20.5" fill="#fff5bd" />
        <polygon points="5,16 11,11.5 11,20.5" fill="#fff5bd" />
      </svg>
    );
  }
  if (kind === 'scout') {
    return (
      <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden="true">
        <g transform="translate(16 16)">
          <polygon points="0,0 4.5,-6.5 0,-13 -4.5,-6.5" fill="#d93848" stroke="#fff5cf" strokeWidth="1.1" />
          <polygon points="0,0 6.5,4.5 13,0 6.5,-4.5" fill="#ff96a1" stroke="#fff5cf" strokeWidth="1.1" />
          <polygon points="0,0 -4.5,6.5 0,13 4.5,6.5" fill="#d93848" stroke="#fff5cf" strokeWidth="1.1" />
          <polygon points="0,0 -6.5,-4.5 -13,0 -6.5,4.5" fill="#ff96a1" stroke="#fff5cf" strokeWidth="1.1" />
          <circle cx="0" cy="0" r="3.4" fill="#f3c651" stroke="#734b09" strokeWidth="1.1" />
        </g>
      </svg>
    );
  }
  if (kind === 'bomb') {
    return (
      <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden="true">
        <polygon points="16,3 28,10 28,22 16,29 4,22 4,10" fill="#e59d1a" stroke="#8c5506" strokeWidth="1.6" />
        <circle cx="16" cy="16" r="7.5" fill="none" stroke="#ffe582" strokeWidth="2.8" />
        <circle cx="16" cy="16" r="3.2" fill="#fff6cf" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8 shrink-0" aria-hidden="true">
      <defs>
        <radialGradient id="prismGuideGrad" cx="38%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="42%" stopColor="#ffe278" />
          <stop offset="74%" stopColor="#6ec6ff" />
          <stop offset="100%" stopColor="#583194" />
        </radialGradient>
      </defs>
      <polygon
        points="16,2 19,9.5 26,6 22.5,13 30,16 22.5,19 26,26 19,22.5 16,30 13,22.5 6,26 9.5,19 2,16 9.5,13 6,6 13,9.5"
        fill="url(#prismGuideGrad)"
        stroke="#fff5cf"
        strokeWidth="1.2"
      />
      <circle cx="16" cy="16" r="4" fill="#ffffff" />
    </svg>
  );
}

const POWER_ROWS: Array<{
  kind: 'arrow' | 'scout' | 'bomb' | 'prism';
  name: string;
  shape: string;
  effect: string;
}> = [
  { kind: 'arrow', name: 'Row or Col Arrow', shape: '4 in a line', effect: 'Clears a full row or column' },
  { kind: 'scout', name: 'Homing Scout', shape: '2×2 square', effect: 'Flies straight to a goal tile' },
  { kind: 'bomb', name: 'Lantern Bomb', shape: 'L or T shape', effect: 'Blasts a 3×3 gem cluster' },
  { kind: 'prism', name: 'Prism Star', shape: '5 in a line', effect: 'Wipes every gem of one color' },
];

const COMBO_TIPS = [
  { pair: 'Scout + Bomb', effect: 'Delivers a 3×3 blast to a goal' },
  { pair: 'Scout + Scout', effect: 'Launches 3 homing Scouts' },
  { pair: 'Bomb + Arrow', effect: 'Sweeps 3 rows and 3 columns' },
  { pair: 'Prism + Prism', effect: 'Clears the entire board once' },
];

export function PowerGuide({ variant, onClose }: PowerGuideProps) {
  const inner = (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-[17px] font-bold leading-tight tracking-[-0.01em] text-[#16232c]">
            Power Guide
          </h2>
          <p className="mt-0.5 text-[11px] text-[#48606e]">
            Swap any two specials to combine
          </p>
        </div>
        {variant === 'modal' && onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px] text-[#3b515e] transition-colors hover:bg-[rgba(22,32,38,0.08)]"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="relative overflow-hidden rounded-[9px] bg-gradient-to-br from-[#23323e] to-[#344a59] aspect-[4/3]">
        <img
          src={powerGuideImg}
          alt="Faceted jewels beside a brass harbor lantern and spinning compass kite"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
          onError={(e) => {
            e.currentTarget.style.display = 'none';
          }}
        />
      </div>

      <div className="divide-y divide-[rgba(22,32,38,0.08)]">
        {POWER_ROWS.map((item) => (
          <div key={item.kind} className="flex items-center gap-2.5 py-2 first:pt-0.5 last:pb-0.5">
            <PowerIcon kind={item.kind} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate text-[12px] font-semibold text-[#16232c]">
                  {item.name}
                </span>
                <span className="shrink-0 whitespace-nowrap text-[11px] text-[#1f5c4e]">
                  {item.shape}
                </span>
              </div>
              <p className="text-[11px] leading-snug text-[#4d6472]">{item.effect}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="border-t border-[rgba(22,32,38,0.1)] pt-2.5">
        <h3 className="text-[12px] font-semibold text-[#16232c]">Favorite Combos</h3>
        <dl className="mt-1.5 space-y-1">
          {COMBO_TIPS.map((c) => (
            <div key={c.pair} className="flex items-baseline justify-between gap-2 text-[11px]">
              <dt className="shrink-0 font-medium text-[#1e313d]">{c.pair}</dt>
              <dd className="text-right text-[#4d6472]">{c.effect}</dd>
            </div>
          ))}
        </dl>
      </div>

      <p className="border-t border-[rgba(22,32,38,0.1)] pt-2 text-[11px] text-[#536b79]">
        Double-tap any power-up to fire it in place · Keys: Z Undo · H Hint · R Restart
      </p>
    </div>
  );

  if (variant === 'modal') {
    return (
      <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-[rgba(16,28,36,0.42)] p-4 backdrop-blur-[2px]"
        role="dialog"
        aria-modal="true"
        aria-label="Power-up guide"
        onClick={onClose}
      >
        <div
          className="max-h-[90vh] w-full max-w-[330px] overflow-y-auto rounded-[14px] border border-[rgba(22,32,38,0.14)] bg-[#f4f8fa] p-4 shadow-[0_20px_50px_rgba(16,28,36,0.28)]"
          onClick={(e) => e.stopPropagation()}
        >
          {inner}
        </div>
      </div>
    );
  }

  return (
    <aside
      className="flex max-h-full w-full flex-col overflow-y-auto rounded-[14px] border border-[rgba(22,32,38,0.13)] bg-[rgba(244,248,250,0.9)] p-4 shadow-[0_12px_32px_rgba(18,38,50,0.14)] backdrop-blur-md"
      aria-label="Power-up guide"
    >
      {inner}
    </aside>
  );
}
