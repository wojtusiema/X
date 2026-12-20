import React from 'react';
import { X } from 'lucide-react';
import { ToastNotice } from '../types';

interface ToastStackProps {
  notices: ToastNotice[];
  onDismiss: (id: string) => void;
}

export const ToastStack: React.FC<ToastStackProps> = ({ notices, onDismiss }) => {
  if (notices.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      aria-live="polite"
    >
      {notices.map((notice) => {
        const toneStyles = {
          success: 'border-[#39ff14]/80 text-[#39ff14]',
          info: 'border-[#22c55e]/70 text-[#22c55e]',
          warning: 'border-[#d99b26]/80 text-[#d99b26]',
          error: 'border-[#c94a3a]/80 text-[#f3a89e]',
        }[notice.tone];

        return (
          <div
            key={notice.id}
            className={`pointer-events-auto bg-[#101510]/96 border ${toneStyles} px-4 py-3 flex items-start justify-between gap-3 transition-all duration-200`}
          >
            <div className="min-w-0">
              <p className="font-mono text-xs font-semibold text-[#e8f5e8]">{notice.title}</p>
              {notice.detail && (
                <p className="mt-1 text-xs text-[#9eb49e] leading-snug">{notice.detail}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => onDismiss(notice.id)}
              aria-label="Zamknij komunikat"
              className="text-[#7f967f] hover:text-[#e8f5e8] transition-colors p-0.5 shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
