import React from 'react';
import { LogOut } from 'lucide-react';
import { ActiveTab } from '../types';
import { playKeyTick } from '../lib/audio';

interface TopBarProps {
  activeTab: ActiveTab;
  onTabChange: (tab: ActiveTab) => void;
  onSignOut: () => void;
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'katalog', label: 'KATALOG KRYPTYD' },
  { id: 'ranking', label: 'RANKING CWELI' },
  { id: 'profil', label: 'Mój Profil' },
];

export const TopBar: React.FC<TopBarProps> = ({ activeTab, onTabChange, onSignOut }) => {
  return (
    <header className="sticky top-0 z-40 w-full bg-[#0a0c0a]/95 backdrop-blur-sm border-b border-[#263326]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-line wordmark */}
        <button
          type="button"
          onClick={() => {
            playKeyTick();
            onTabChange('katalog');
          }}
          className="font-mono text-sm sm:text-lg font-bold tracking-tight text-[#39ff14] hover:text-[#66ff48] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39ff14]"
        >
          KRYPTYDOZOOLOGIA
        </button>

        {/* Zone 2: Primary navigation tabs (desktop inline, mobile clean single-row scrollable) */}
        <nav
          aria-label="Nawigacja główna"
          className="flex items-center gap-4 sm:gap-7 overflow-x-auto no-scrollbar min-w-0"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  playKeyTick();
                  onTabChange(item.id);
                }}
                className={`relative py-2 font-mono text-xs sm:text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39ff14] ${
                  isActive
                    ? 'text-[#39ff14]'
                    : 'text-[#9ab09a] hover:text-[#e6f3e6]'
                }`}
              >
                <span>{item.label}</span>
                {isActive && (
                  <span
                    className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#39ff14]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="shrink-0 flex items-center">
          <button
            type="button"
            onClick={onSignOut}
            className="flex items-center gap-1.5 py-1.5 px-3 border border-[#2c3b2c] hover:border-[#c94a3a] hover:text-[#f3a89e] text-[#b4c7b4] font-mono text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c94a3a]"
            title="Wyloguj agenta"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Wyloguj</span>
          </button>
        </div>
      </div>
    </header>
  );
};
