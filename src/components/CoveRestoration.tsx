import { CheckCircle2, Hammer, Lightbulb, Paintbrush, Sparkles, Star } from 'lucide-react';
import { STITCH_ASSETS } from '../game/assets';
import { COVE_TASKS, type CoveTask, type PlayerMetaState, type ScreenId } from '../game/store';
import { BackdropLayers } from './BackdropLayers';
import { BottomNav } from './BottomNav';
import { ResourceBar } from './ResourceBar';

interface CoveRestorationProps {
  meta: PlayerMetaState;
  coveHasAffordable: boolean;
  onCompleteTask: (task: CoveTask) => void;
  onNavigate: (screen: ScreenId) => void;
  onOpenSettings: () => void;
}

function TaskIcon({ icon }: { icon: CoveTask['icon'] }) {
  if (icon === 'lantern') {
    return (
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border border-[#BEC9C2] bg-[#FDBA45]/35">
        <Lightbulb className="h-6 w-6 fill-[#E5A01D] text-[#7F5700]" strokeWidth={2} aria-hidden="true" />
      </div>
    );
  }
  if (icon === 'paint') {
    return (
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] border border-[#BEC9C2] bg-[#176B53]/18">
        <Paintbrush className="h-6 w-6 text-[#00513D]" strokeWidth={2.2} aria-hidden="true" />
      </div>
    );
  }
  if (icon === 'pier') {
    return <Hammer className="h-5 w-5 shrink-0 text-[#00513D]" aria-hidden="true" />;
  }
  return <Sparkles className="h-5 w-5 shrink-0 text-[#00513D]" aria-hidden="true" />;
}

export function CoveRestoration({
  meta,
  coveHasAffordable,
  onCompleteTask,
  onNavigate,
  onOpenSettings,
}: CoveRestorationProps) {
  const progressPct = Math.min(100, Math.round((meta.chapterStars / meta.chapterStarGoal) * 100));
  const pendingTasks = COVE_TASKS.filter((t) => !meta.completedTasks.includes(t.id));
  const doneTasks = COVE_TASKS.filter((t) => meta.completedTasks.includes(t.id));
  const allDone = pendingTasks.length === 0;

  return (
    <div className="relative flex min-h-full w-full flex-col justify-between overflow-hidden bg-[#F7FAF6]">
      <BackdropLayers location="cove" alt="Sunlit coastal cove and island archipelago" />

      {/* Header */}
      <header className="relative z-10 mx-auto flex w-full max-w-5xl flex-col gap-2 px-3 pt-4 pb-2 md:px-6">
        <ResourceBar
          lives={meta.lives}
          coins={meta.coins}
          stars={meta.stars}
          onOpenSettings={onOpenSettings}
          onTapCoins={() => onNavigate('shop')}
          onTapStars={() => onNavigate('cove')}
          onTapAvatar={() => onNavigate('crew')}
        />

        <article className="flex items-center gap-3 rounded-[16px] border-2 border-[#BEC9C2] bg-white/95 px-3 py-2 shadow-sm">
          <img
            src={STITCH_ASSETS.treasureChest}
            alt="Tidepool Cove Treasure Chest"
            className="h-12 w-12 shrink-0 rounded-[8px] border border-[#BEC9C2] object-cover"
          />
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex items-center gap-1.5">
              <h1 className="truncate font-display text-[18px] leading-tight font-bold text-[#181C1A]">
                Tidepool Cove
              </h1>
              <span className="inline-flex shrink-0 items-center rounded-full bg-[#FDBA45] px-2 py-0.5 font-body text-[11px] leading-none font-bold text-[#6F4B00]">
                Ch. 2
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#E0E3E0]">
                <div
                  className="h-full rounded-full bg-[#00513D] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <span className="shrink-0 font-mono text-[12px] font-bold text-[#3F4944] tabular-nums">
                {meta.chapterStars}/{meta.chapterStarGoal}
              </span>
            </div>
          </div>
        </article>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col gap-3 overflow-y-auto px-3 py-1 no-scrollbar md:px-6 lg:grid lg:grid-cols-12 lg:items-start lg:gap-4">
        {/* Cove Preview Card */}
        <section className="overflow-hidden rounded-[16px] border-2 border-[#BEC9C2] bg-white/95 shadow-sm lg:col-span-5">
          <div className="relative h-36 w-full overflow-hidden lg:h-64">
            <img
              src={STITCH_ASSETS.coveMap}
              alt="Tidepool Cove restoration area"
              className="h-full w-full object-cover md:hidden"
            />
            <img
              src={STITCH_ASSETS.coveMapLand}
              alt="Tidepool Cove restoration area"
              className="hidden h-full w-full object-cover md:block"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#1A2E35]/80 via-[#1A2E35]/15 to-transparent" />
            <div className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full border border-[#BEC9C2] bg-white/95 px-2.5 py-1 shadow-sm">
              <CheckCircle2 className="h-4 w-4 fill-[#22A05B] text-white" aria-hidden="true" />
              <span className="font-body text-[12px] leading-none font-bold text-[#181C1A]">
                {allDone ? 'Cove Restored!' : 'Pier Restored'}
              </span>
            </div>
            <p className="absolute right-3 bottom-2.5 left-3 font-body text-[12px] leading-snug font-medium text-white text-balance">
              {allDone
                ? 'Every lantern glows bright! The Sunken Chest awaits in Chapter 3.'
                : 'Light the harbor lantern & paint the boat shed to open the Sunken Chest.'}
            </p>
          </div>
        </section>

        {/* Restoration Tasks */}
        <section className="flex flex-col gap-2 pb-1 lg:col-span-7">
          <div className="flex items-center justify-between rounded-full border border-[#BEC9C2] bg-white/92 px-3 py-1 shadow-xs">
            <h2 className="font-display text-[17px] leading-tight font-bold text-[#181C1A]">Cove Tasks</h2>
            <span className="font-body text-[11.5px] font-bold text-[#00513D]">
              Spend stars to rebuild
            </span>
          </div>

          {pendingTasks.map((task) => {
            const canAfford = meta.stars >= task.starCost;
            return (
              <article
                key={task.id}
                className="flex items-center justify-between gap-3 rounded-[16px] border-2 border-[#BEC9C2] bg-white/95 p-3 shadow-sm"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <TaskIcon icon={task.icon} />
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <h3 className="truncate font-display text-[16px] leading-tight font-bold text-[#181C1A]">
                      {task.title}
                    </h3>
                    <p className="font-body text-[12px] leading-snug font-medium text-[#3F4944] text-balance">
                      {task.description}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onCompleteTask(task)}
                  className={`inline-flex shrink-0 items-center justify-center gap-1 rounded-full border-2 px-3.5 py-2 font-mono text-[15px] leading-none font-bold transition-transform active:translate-y-0.5 ${
                    canAfford
                      ? 'stitch-btn-primary border-[#176B53] bg-[#00513D] text-white hover:bg-[#176B53]'
                      : 'cursor-not-allowed border-[#BEC9C2] bg-[#E0E3E0] text-[#6F7974]'
                  }`}
                >
                  <Star className="h-4 w-4 fill-[#FDBA45] text-[#FDBA45]" aria-hidden="true" />
                  <span className="tabular-nums">{task.starCost}</span>
                </button>
              </article>
            );
          })}

          {doneTasks.map((task) => (
            <article
              key={task.id}
              className="flex items-center justify-between gap-3 rounded-[16px] border-2 border-[#BEC9C2] bg-[#F1F4F0]/95 px-3 py-2.5"
            >
              <div className="flex min-w-0 items-center gap-2">
                <CheckCircle2 className="h-5 w-5 shrink-0 fill-[#22A05B] text-white" aria-hidden="true" />
                <span className="truncate font-body text-[14px] font-medium text-[#3F4944]">
                  {task.title}
                </span>
              </div>
              <span className="shrink-0 rounded-full bg-[#DAE5DE] px-2.5 py-1 font-body text-[12px] leading-none font-bold text-[#3F4944]">
                Done
              </span>
            </article>
          ))}
        </section>
      </main>

      <footer className="relative z-10 mx-auto w-full max-w-md px-3 pt-2 pb-4">
        <BottomNav active="cove" coveHasAffordable={coveHasAffordable} onSelect={onNavigate} />
      </footer>
    </div>
  );
}
