import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { Specimen } from '../types';
import { formatPolishDate } from '../lib/constants';

interface LightboxModalProps {
  specimen: Specimen | null;
  onClose: () => void;
}

export const LightboxModal: React.FC<LightboxModalProps> = ({ specimen, onClose }) => {
  useEffect(() => {
    if (!specimen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [specimen, onClose]);

  if (!specimen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/92 flex flex-col p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Podgląd akt: ${specimen.title}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-5xl mx-auto flex items-center justify-between gap-4 pb-4 border-b border-[#263326]">
        <div className="min-w-0">
          <div className="font-mono text-xs text-[#8ba38b] flex items-center gap-2 flex-wrap">
            <span className="text-[#39ff14]">{specimen.caseNumber}</span>
            <span aria-hidden="true">·</span>
            <span>{specimen.authorCodename}</span>
            <span aria-hidden="true">·</span>
            <span>{formatPolishDate(specimen.sightingDate)}</span>
          </div>
          <h2 className="font-mono text-base sm:text-lg font-bold text-[#e8f5e8] truncate mt-0.5">
            {specimen.title}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Zamknij podgląd zdjęcia"
          className="p-2 border border-[#2c3b2c] hover:border-[#39ff14] text-[#d4e2d4] hover:text-[#39ff14] transition-colors shrink-0 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div
        className="flex-1 min-h-0 flex items-center justify-center py-4"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <img
          src={specimen.imageUrl}
          alt={specimen.title}
          referrerPolicy="no-referrer"
          className="max-w-full max-h-full object-contain border border-[#263326] bg-[#060806]"
        />
      </div>

      <div className="w-full max-w-5xl mx-auto pt-3 border-t border-[#263326] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#9ab09a]">
        <span className="truncate">{specimen.location}</span>
        <span className="font-mono text-[#6f856f] shrink-0">ESC lub × aby zamknąć</span>
      </div>
    </div>
  );
};
