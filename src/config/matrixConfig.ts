/**
 * Centralna konfiguracja interaktywnej macierzy 6x5 (pozycje 01–30) dla Slotu Specjalnego
 * oraz przełącznik mnożnika jackpotu x100 w rankingu XP.
 */

export interface MatrixTileMeta {
  index: number;
  code: string;
  label: string;
  sector: string;
}

export const MATRIX_CONFIG = {
  /** Zmień na true, jeśli chcesz użyć własnego pliku sprite sheet 6x5 */
  useCustomSpriteSheet: false,
  /** Ścieżka do zewnętrznego sprite sheetu (siatka 6 kolumn x 5 wierszy) */
  spriteSheetUrl: '/assets/matrix-30.jpg',
  tileCount: 30,
  columns: 6,
  rows: 5,
} as const;

/**
 * PRZEŁĄCZNIK JACKPOTU x100:
 * Domyślnie false, aby pasek poziomu i ranking nie eksplodowały w podglądzie.
 * Zmień ENABLE_JACKPOT_X100 na true, aby doliczać jackpotBonusXp (baza * (SPECIAL_JACKPOT_MULTIPLIER - 1))
 * do rankingu za każdy aktywny slot specjalny.
 */
export const ENABLE_JACKPOT_X100 = false;
export const SPECIAL_JACKPOT_MULTIPLIER = 100;

/**
 * Czyste etykiety taktyczne dla kafelków 01–30 (bez szkiców anatomicznych).
 */
export const MATRIX_TILES: MatrixTileMeta[] = Array.from(
  { length: MATRIX_CONFIG.tileCount },
  (_, i) => {
    const num = i + 1;
    const code = String(num).padStart(2, '0');
    const rowLetter = String.fromCharCode(65 + Math.floor(i / MATRIX_CONFIG.columns));
    const colNum = (i % MATRIX_CONFIG.columns) + 1;
    return {
      index: num,
      code,
      label: `Wariant #${code}`,
      sector: `${rowLetter}${colNum}`,
    };
  }
);

export function formatMatrixCode(index: number | null | undefined): string {
  if (!index || index < 1 || index > MATRIX_CONFIG.tileCount) return '—';
  return `#${String(index).padStart(2, '0')}`;
}
