import { STITCH_ASSETS } from '../game/assets';
import {
  CREW_ROSTER,
  getCrew,
  type CrewId,
  type PlayerMetaState,
  type ScreenId,
} from '../game/store';
import { BottomNav } from './BottomNav';
import { ResourceBar } from './ResourceBar';

interface CrewGalleryProps {
  meta: PlayerMetaState;
  coveHasAffordable: boolean;
  onSelectCrew: (id: CrewId) => void;
  onNavigate: (screen: ScreenId) => void;
  onOpenSettings: () => void;
}

export function CrewGallery({
  meta,
  coveHasAffordable,
  onSelectCrew,
  onNavigate,
  onOpenSettings,
}: CrewGalleryProps) {
  const activeMember = getCrew(meta.activeCrew);

  return (
    <div className="relative flex min-h-full w-full flex-col justify-between overflow-hidden bg-[#F7FAF6]">
      {/* Backdrop */}
      <div className="pointer-events-none absolute inset-0 z-0">
        <img
          src={STITCH_ASSETS.coveMap}
          alt="Sunlit coastal cove and island archipelago"
          className="h-full w-full object-cover opacity-88 saturate-[1.06]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#F7FAF6]/36 via-[#F7FAF6]/16 to-[#F7FAF6]/36" />
      </div>

      {/* Header */}
      <header className="relative z-10 flex flex-col gap-2 px-3 pt-4 pb-2">
        <ResourceBar
          lives={meta.lives}
          coins={meta.coins}
          stars={meta.stars}
          onOpenSettings={onOpenSettings}
          onTapCoins={() => onNavigate('shop')}
          onTapStars={() => onNavigate('cove')}
          onTapAvatar={() => onNavigate('crew')}
        />

        <article className="flex items-center justify-between gap-3 rounded-[16px] border-2 border-[#BEC9C2] bg-white/95 px-3 py-2.5 shadow-sm">
          <div className="flex min-w-0 flex-col gap-0.5">
            <div className="flex items-center gap-1.5">
              <h1 className="truncate font-display text-[18px] leading-tight font-bold text-[#181C1A]">
                Tidepool Crew
              </h1>
              <span className="inline-flex shrink-0 items-center rounded-full bg-[#FDBA45] px-2 py-0.5 font-mono text-[11px] leading-none font-bold text-[#6F4B00] tabular-nums">
                {CREW_ROSTER.length}/{CREW_ROSTER.length}
              </span>
            </div>
            <p className="font-body text-[12px] leading-snug font-medium text-[#3F4944] text-balance">
              Choose a coastal companion to guide your next match-3 run.
            </p>
          </div>
          <span className="shrink-0 rounded-full border border-[#00513D]/25 bg-[#00513D]/10 px-2.5 py-1 font-body text-[12px] leading-none font-bold text-[#00513D]">
            {activeMember.shortName}
          </span>
        </article>
      </header>

      {/* Roster */}
      <main className="relative z-10 flex flex-1 flex-col gap-2.5 overflow-y-auto px-3 py-1 no-scrollbar">
        {CREW_ROSTER.map((member) => {
          const isActive = meta.activeCrew === member.id;
          return (
            <article
              key={member.id}
              className={`flex flex-col gap-2.5 rounded-[16px] border-2 bg-white/95 p-3 shadow-sm transition-colors ${
                isActive ? 'border-[#00513D]' : 'border-[#BEC9C2]'
              }`}
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={member.avatar}
                    alt={member.name}
                    className="h-16 w-16 shrink-0 rounded-[14px] border-2 border-[#BEC9C2] object-cover"
                  />
                  <div className="flex min-w-0 flex-col gap-1">
                    <h2 className="truncate font-display text-[17px] leading-tight font-bold text-[#181C1A]">
                      {member.name}
                    </h2>
                    <div>
                      <span className="inline-flex rounded-full bg-[#DAE5DE] px-2 py-0.5 font-body text-[11px] leading-none font-bold text-[#3F4944]">
                        {member.role}
                      </span>
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="whitespace-nowrap font-body text-[11px] leading-none font-bold text-[#00513D] tabular-nums">
                        Bond Lv. {member.bondLevel}
                      </span>
                      <div className="h-2 w-28 overflow-hidden rounded-full bg-[#E0E3E0]">
                        <div
                          className="h-full rounded-full bg-[#00513D]"
                          style={{ width: `${member.bondPct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onSelectCrew(member.id)}
                  className={`shrink-0 rounded-full px-3 py-1.5 font-body text-[12px] leading-none font-bold transition-colors ${
                    isActive
                      ? 'bg-[#00513D] text-white'
                      : 'border border-[#BEC9C2] bg-[#F1F4F0] text-[#181C1A] hover:bg-[#E6E9E5]'
                  }`}
                >
                  {isActive ? 'Active Guide' : 'Set Guide'}
                </button>
              </div>
              <p className="font-body text-[12px] leading-snug font-medium text-[#3F4944] text-balance">
                {member.tip}
              </p>
            </article>
          );
        })}
      </main>

      <footer className="relative z-10 px-3 pt-2 pb-4">
        <BottomNav active="crew" coveHasAffordable={coveHasAffordable} onSelect={onNavigate} />
      </footer>
    </div>
  );
}
