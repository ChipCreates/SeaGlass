import { Map, Sailboat, Store, Users } from 'lucide-react';
import type { ScreenId } from '../game/store';

interface BottomNavProps {
  active: ScreenId;
  coveHasAffordable: boolean;
  onSelect: (screen: ScreenId) => void;
}

const TABS: Array<{
  id: 'map' | 'cove' | 'shop' | 'crew';
  label: string;
  Icon: typeof Map;
}> = [
  { id: 'map', label: 'Map', Icon: Map },
  { id: 'cove', label: 'Cove', Icon: Sailboat },
  { id: 'shop', label: 'Shop', Icon: Store },
  { id: 'crew', label: 'Crew', Icon: Users },
];

export function BottomNav({ active, coveHasAffordable, onSelect }: BottomNavProps) {
  return (
    <nav className="w-full" aria-label="Main navigation">
      <div
        role="tablist"
        aria-label="Hub navigation"
        className="grid grid-cols-4 gap-1 rounded-[20px] border-2 border-[#BEC9C2] bg-white p-1 shadow-sm"
      >
        {TABS.map(({ id, label, Icon }) => {
          const isActive = active === id;
          return (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              onClick={() => onSelect(id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 rounded-[14px] px-2 py-1.5 transition-colors duration-120 ${
                isActive
                  ? 'bg-[#00513D] text-white'
                  : 'text-[#3F4944] hover:bg-[#EBEFEB]'
              }`}
            >
              <Icon className="h-[19px] w-[19px]" strokeWidth={isActive ? 2.4 : 2} aria-hidden="true" />
              <span className="font-body text-[12px] leading-[14px] font-bold tracking-[0.02em]">
                {label}
              </span>
              {id === 'cove' && coveHasAffordable && !isActive && (
                <span
                  role="status"
                  aria-label="New cove task available"
                  className="absolute top-1 right-3.5 h-2.5 w-2.5 rounded-full bg-[#BA1A1A] ring-2 ring-white"
                />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
