import React, { useEffect, useState } from 'react';
import { X, ShieldAlert, Check } from 'lucide-react';
import {
  ENABLE_JACKPOT_X100,
  formatMatrixCode,
  MATRIX_CONFIG,
  MATRIX_TILES,
  SPECIAL_JACKPOT_MULTIPLIER,
} from '../config/matrixConfig';
import { playKeyTick } from '../lib/audio';

interface SpecimenMatrixModalProps {
  isOpen: boolean;
  specimenTitle: string;
  selectedIndex: number | null;
  readOnly?: boolean;
  onClose: () => void;
  onSelect: (index: number | null) => void;
}

/**
 * Interaktywny modal macierzy 6x5 (pozycje 01–30) dla Slotu Specjalnego.
 * Domyślnie renderuje czyste kafelki numeryczne (bez szkiców anatomicznych).
 * Jeśli w src/config/matrixConfig.ts ustawisz useCustomSpriteSheet: true,
 * automatycznie potnie wskazany plik sprite sheet (6 kolumn x 5 wierszy).
 */
export const SpecimenMatrixModal: React.FC<SpecimenMatrixModalProps> = ({
  isOpen,
  specimenTitle,
  selectedIndex,
  readOnly = false,
  onClose,
  onSelect,
}) => {
  const [draftIndex, setDraftIndex] = useState<number | null>(selectedIndex);
  const [spriteLoadError, setSpriteLoadError] = useState(false);

  useEffect(() => {
    setDraftIndex(selectedIndex);
  }, [selectedIndex, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const useSprite = MATRIX_CONFIG.useCustomSpriteSheet && !spriteLoadError;
  const activeTile = draftIndex
    ? MATRIX_TILES.find((t) => t.index === draftIndex) ?? null
    : null;

  const handleConfirm = () => {
    playKeyTick();
    onSelect(draftIndex);
    onClose();
  };

  const handleClear = () => {
    playKeyTick();
    setDraftIndex(null);
    if (!readOnly) {
      onSelect(null);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/85 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="matrix-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      {/* Hidden preloader to detect broken custom sprite URL and gracefully fall back */}
      {MATRIX_CONFIG.useCustomSpriteSheet && (
        <img
          src={MATRIX_CONFIG.spriteSheetUrl}
          alt=""
          className="hidden"
          onError={() => setSpriteLoadError(true)}
        />
      )}

      <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-[#121010] border border-[#c94a3a]/80">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-start justify-between gap-4 px-5 py-4 bg-[#161111] border-b border-[#402623]">
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-mono text-[11px] font-bold text-[#e57363] tracking-wider">
              <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
              <span>SLOT SPECJALNY · TABELA 6×5 (01–30)</span>
            </div>
            <h2
              id="matrix-modal-title"
              className="mt-1 font-mono text-base sm:text-lg font-bold text-[#f3e6e4] truncate"
            >
              {specimenTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[#ab8b86]">
              {readOnly
                ? 'Tryb podglądu akt. Tylko autor może zmienić przypisany numer.'
                : 'Wybierz numer pozycji z macierzy 01–30, który pojawi się jako pieczątka przy poście.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Zamknij tabelę slotu specjalnego"
            className="p-2 text-[#b89792] hover:text-[#f3e6e4] hover:bg-[#241817] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* 6x5 Interactive Matrix */}
          <div
            className="grid grid-cols-3 sm:grid-cols-6 gap-2"
            role="listbox"
            aria-label="Macierz pozycji od 01 do 30"
          >
            {MATRIX_TILES.map((tile) => {
              const isSelected = draftIndex === tile.index;
              const colIdx = (tile.index - 1) % MATRIX_CONFIG.columns;
              const rowIdx = Math.floor((tile.index - 1) / MATRIX_CONFIG.columns);
              const bgPosX =
                MATRIX_CONFIG.columns > 1
                  ? `${(colIdx / (MATRIX_CONFIG.columns - 1)) * 100}%`
                  : '0%';
              const bgPosY =
                MATRIX_CONFIG.rows > 1
                  ? `${(rowIdx / (MATRIX_CONFIG.rows - 1)) * 100}%`
                  : '0%';

              return (
                <button
                  key={tile.index}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => {
                    playKeyTick();
                    setDraftIndex(tile.index);
                  }}
                  className={`relative aspect-square border p-2 flex flex-col justify-between text-left transition-all duration-150 overflow-hidden cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e57363] ${
                    isSelected
                      ? 'border-[#e57363] bg-[#2a1614] text-[#fff0ee]'
                      : 'border-[#332321] bg-[#0c0a0a] text-[#c7a9a5] hover:border-[#a34c42] hover:bg-[#161110]'
                  }`}
                >
                  {useSprite ? (
                    <div
                      className="absolute inset-0 opacity-85"
                      style={{
                        backgroundImage: `url(${MATRIX_CONFIG.spriteSheetUrl})`,
                        backgroundSize: `${MATRIX_CONFIG.columns * 100}% ${MATRIX_CONFIG.rows * 100}%`,
                        backgroundPosition: `${bgPosX} ${bgPosY}`,
                      }}
                      aria-hidden="true"
                    />
                  ) : (
                    <div
                      className="pointer-events-none absolute inset-1 border border-dashed border-[#3a2623]/70"
                      aria-hidden="true"
                    />
                  )}

                  <div className="relative z-10 flex items-start justify-between gap-1">
                    <span
                      className={`font-mono text-sm font-bold tabular-nums ${
                        isSelected ? 'text-[#ff9c90]' : 'text-[#e3c7c3]'
                      }`}
                    >
                      {tile.code}
                    </span>
                    <span className="font-mono text-[10px] text-[#8d6d68]">
                      {tile.sector}
                    </span>
                  </div>

                  <div className="relative z-10 flex items-end justify-between gap-1">
                    <span className="font-mono text-[10px] text-[#9e7d78] truncate">
                      {tile.label}
                    </span>
                    {isSelected && (
                      <Check className="w-3.5 h-3.5 shrink-0 text-[#ff9c90]" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Preview Frame & Technical Config Status */}
          <div className="p-4 bg-[#0b0909] border border-[#352422] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <div className="font-mono text-xs text-[#e57363]">
                {activeTile
                  ? `Wybrana pozycja: ${formatMatrixCode(activeTile.index)} · Sektor ${activeTile.sector}`
                  : 'Nie wybrano jeszcze numeru z tabeli 01–30.'}
              </div>
              <p className="text-xs text-[#9c7d78] leading-relaxed">
                {MATRIX_CONFIG.useCustomSpriteSheet
                  ? spriteLoadError
                    ? `Nie znaleziono pliku ${MATRIX_CONFIG.spriteSheetUrl} — wyświetlono czyste kafelki numeryczne.`
                    : `Aktywny zewnętrzny arkusz: ${MATRIX_CONFIG.spriteSheetUrl}.`
                  : 'Tryb bezpieczny: czyste kafelki numeryczne (sprite możesz podpiąć w src/config/matrixConfig.ts).'}
              </p>
            </div>

            <div className="shrink-0 font-mono text-[11px] text-[#8b6b66] border border-[#352422] px-3 py-1.5 tabular-nums whitespace-nowrap">
              {ENABLE_JACKPOT_X100
                ? `Jackpot: aktywny (${SPECIAL_JACKPOT_MULTIPLIER}x)`
                : 'Jackpot x100: wyłączony'}
            </div>
          </div>

          {/* Actions */}
          <div className="pt-2 border-t border-[#2d1e1c] flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
            <div>
              {!readOnly && selectedIndex !== null && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="py-2 px-3.5 border border-[#3b2724] hover:border-[#c94a3a] text-[#b38b85] hover:text-[#f3a89e] font-mono text-xs transition-colors cursor-pointer"
                >
                  Usuń numer z pieczątki
                </button>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="py-2 px-4 border border-[#3a2826] hover:border-[#6e4742] text-[#c7a9a5] font-mono text-xs transition-colors cursor-pointer"
              >
                {readOnly ? 'Zamknij' : 'Anuluj'}
              </button>
              {!readOnly && (
                <button
                  type="button"
                  disabled={draftIndex === null}
                  onClick={handleConfirm}
                  className="py-2 px-5 bg-[#c94a3a] hover:bg-[#dc5746] disabled:bg-[#2a1c1a] disabled:text-[#6e524e] text-[#fff6f5] font-mono text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
                >
                  {draftIndex !== null
                    ? `Zatwierdź pozycję ${formatMatrixCode(draftIndex)}`
                    : 'Wybierz numer'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
