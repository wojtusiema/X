import React, { useState, useRef, useEffect } from 'react';
import { X, Upload, Image as ImageIcon, AlertCircle, Plus, ShieldAlert, Grid3x3 } from 'lucide-react';
import { playAccessDenied, playKeyTick } from '../lib/audio';
import {
  DEFAULT_CUSTOM_TAG_BASE_XP,
  ENABLE_POST_XP_CAP,
  getBaseXpForAppearance,
  getTagBaseXp,
  MAX_XP_PER_POST,
  PRESET_ACTIVITY_TAGS,
} from '../lib/constants';
import { formatMatrixCode } from '../config/matrixConfig';
import { SpecimenMatrixModal } from './SpecimenMatrixModal';

interface AddSpecimenModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    title: string;
    sightingDate: string;
    location: string;
    report: string;
    imageUrl: string;
    appearanceScore: number;
    tags: string[];
    specialSlotActive: boolean;
    specialSlotIndex: number | null;
  }) => Promise<void>;
}

const SCORE_VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Nie udało się odczytać pliku dowodowego.'));
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Nieprawidłowy format pliku.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Plik nie jest poprawnym obrazem.'));
      img.onload = () => {
        const MAX_DIM = 1280;
        let { width, height } = img;
        if (width > MAX_DIM || height > MAX_DIM) {
          if (width >= height) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          } else {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export const AddSpecimenModal: React.FC<AddSpecimenModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
}) => {
  const [title, setTitle] = useState('');
  const [sightingDate, setSightingDate] = useState(getTodayIso());
  const [location, setLocation] = useState('');
  const [report, setReport] = useState('');
  const [appearanceScore, setAppearanceScore] = useState<number>(3);
  const [selectedTags, setSelectedTags] = useState<string[]>(['krótka gadka', 'zdjęcie']);
  const [specialSlotActive, setSpecialSlotActive] = useState<boolean>(false);
  const [specialSlotIndex, setSpecialSlotIndex] = useState<number | null>(null);
  const [isMatrixOpen, setIsMatrixOpen] = useState<boolean>(false);
  const [customTag, setCustomTag] = useState('');
  const [imageUrl, setImageUrl] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const titleInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen || isMatrixOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    const focusTimer = setTimeout(() => {
      titleInputRef.current?.focus();
    }, 60);
    return () => {
      window.removeEventListener('keydown', handleKey);
      clearTimeout(focusTimer);
    };
  }, [isOpen, isMatrixOpen, onClose]);

  if (!isOpen) return null;

  const baseAppearanceXp = getBaseXpForAppearance(appearanceScore);
  const tagsBaseXpSum = selectedTags.reduce((sum, t) => sum + getTagBaseXp(t), 0);
  const totalBasePreview = baseAppearanceXp + tagsBaseXpSum;
  const customOnlyTags = selectedTags.filter((t) => !PRESET_ACTIVITY_TAGS.includes(t));

  const resetForm = () => {
    setTitle('');
    setSightingDate(getTodayIso());
    setLocation('');
    setReport('');
    setAppearanceScore(3);
    setSelectedTags(['krótka gadka', 'zdjęcie']);
    setSpecialSlotActive(false);
    setSpecialSlotIndex(null);
    setCustomTag('');
    setImageUrl('');
    setFileName('');
    setErrorMsg(null);
  };

  const toggleTag = (tag: string) => {
    playKeyTick();
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const handleAddCustomTag = () => {
    const clean = customTag.trim();
    if (!clean) return;
    if (clean.toLowerCase() === 'ruchanie') {
      playKeyTick();
      setSpecialSlotActive(true);
      setCustomTag('');
      setErrorMsg(null);
      return;
    }
    if (clean.length > 36) {
      playAccessDenied();
      setErrorMsg('Nazwa własnego tagu może mieć maksymalnie 36 znaków.');
      return;
    }
    if (!selectedTags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      playKeyTick();
      setSelectedTags((prev) => [...prev, clean]);
    }
    setCustomTag('');
    setErrorMsg(null);
  };

  const handleFile = async (file: File | null | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      playAccessDenied();
      setErrorMsg('Dozwolone są wyłącznie pliki graficzne (JPG, PNG, WebP).');
      return;
    }
    try {
      setErrorMsg(null);
      const compressed = await compressImageToDataUrl(file);
      setImageUrl(compressed);
      setFileName(file.name);
      playKeyTick();
    } catch (err) {
      playAccessDenied();
      setErrorMsg(err instanceof Error ? err.message : 'Błąd przetwarzania zdjęcia.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!imageUrl) {
      playAccessDenied();
      setErrorMsg('Brak materiału dowodowego. Wgraj zdjęcie okazu.');
      return;
    }
    if (title.trim().length < 3) {
      playAccessDenied();
      setErrorMsg('Podaj nazwę kryptydy (minimum 3 znaki).');
      return;
    }
    if (!sightingDate) {
      playAccessDenied();
      setErrorMsg('Określ datę znaleziska.');
      return;
    }
    if (location.trim().length < 3) {
      playAccessDenied();
      setErrorMsg('Podaj miejsce znaleziska, żebyśmy wiedzieli gdzie nie chodzić nocą.');
      return;
    }
    if (report.trim().length < 10) {
      playAccessDenied();
      setErrorMsg('Raport zdarzenia jest za krótki (minimum 10 znaków).');
      return;
    }
    if (selectedTags.length === 0 && !specialSlotActive) {
      playAccessDenied();
      setErrorMsg('Przypnij przynajmniej jeden tag czynności lub aktywuj slot specjalny.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        sightingDate,
        location: location.trim(),
        report: report.trim(),
        imageUrl,
        appearanceScore,
        tags: selectedTags,
        specialSlotActive,
        specialSlotIndex: specialSlotActive ? specialSlotIndex : null,
      });
      resetForm();
      onClose();
    } catch (err) {
      playAccessDenied();
      setErrorMsg(err instanceof Error ? err.message : 'Nie udało się zapisać akt.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-[2px]"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-specimen-title"
        onClick={(e) => {
          if (e.target === e.currentTarget && !isSubmitting) onClose();
        }}
      >
        <div className="w-full max-w-2xl max-h-[92vh] overflow-y-auto bg-[#121612] border border-[#324532]">
          <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-5 py-4 bg-[#121612] border-b border-[#263326]">
            <div>
              <h2
                id="add-specimen-title"
                className="font-mono text-base sm:text-lg font-bold text-[#e8f5e8]"
              >
                Dodaj okaz do katalogu
              </h2>
              <p className="font-mono text-xs text-[#7f967f] mt-0.5 tabular-nums">
                XP = wygląd + suma tagów (z głosami 0.5x–1.5x)
                {ENABLE_POST_XP_CAP ? ` · limit ${MAX_XP_PER_POST} XP` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Zamknij formularz"
              className="p-2 text-[#8ba38b] hover:text-[#e8f5e8] hover:bg-[#1a221a] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5" noValidate>
            {/* Image upload & live preview */}
            <div>
              <label className="block font-mono text-xs text-[#b8ccb8] mb-2">
                Zdjęcie dowodowe (podgląd na żywo)
              </label>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  handleFile(e.dataTransfer.files?.[0]);
                }}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`border border-dashed transition-colors cursor-pointer overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39ff14] ${
                  isDragging
                    ? 'border-[#39ff14] bg-[#39ff14]/5'
                    : imageUrl
                      ? 'border-[#374a37] bg-[#0a0c0a]'
                      : 'border-[#324232] bg-[#0d110d] hover:border-[#39ff14]/70'
                }`}
              >
                {imageUrl ? (
                  <div className="relative">
                    <img
                      src={imageUrl}
                      alt="Podgląd dodawanej kryptydy"
                      className="w-full max-h-[280px] object-contain bg-[#080a08] mx-auto block"
                    />
                    <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 bg-[#0f140f] border-t border-[#263326]">
                      <span className="font-mono text-xs text-[#a5bca5] truncate flex items-center gap-2">
                        <ImageIcon className="w-3.5 h-3.5 shrink-0 text-[#39ff14]" />
                        {fileName || 'Załadowano materiał'}
                      </span>
                      <span className="font-mono text-xs text-[#39ff14] shrink-0">
                        Zmień zdjęcie
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="py-8 px-4 flex flex-col items-center justify-center text-center gap-2">
                    <Upload className="w-6 h-6 text-[#39ff14]/80" />
                    <p className="font-mono text-sm text-[#d4e2d4]">
                      Kliknij lub przeciągnij zdjęcie tutaj
                    </p>
                    <p className="text-xs text-[#7c937c]">
                      Obsługiwane: JPG, PNG, WebP (automatyczna optymalizacja)
                    </p>
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    handleFile(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
              </div>
            </div>

            {/* Cryptid name */}
            <div>
              <label
                htmlFor="spec-title"
                className="block font-mono text-xs text-[#b8ccb8] mb-1.5"
              >
                Nazwa kryptydy
              </label>
              <input
                ref={titleInputRef}
                id="spec-title"
                type="text"
                maxLength={90}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="np. Północny Pożeracz Pierogów"
                className="w-full px-3.5 py-2.5 bg-[#0a0c0a] border border-[#2a382a] focus:border-[#39ff14] focus:outline-none text-sm text-[#e8f5e8] placeholder:text-[#556655]"
              />
            </div>

            {/* Date and Location */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="spec-date"
                  className="block font-mono text-xs text-[#b8ccb8] mb-1.5"
                >
                  Data znaleziska
                </label>
                <input
                  id="spec-date"
                  type="date"
                  value={sightingDate}
                  onChange={(e) => setSightingDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#0a0c0a] border border-[#2a382a] focus:border-[#39ff14] focus:outline-none font-mono text-sm text-[#e8f5e8]"
                />
              </div>

              <div>
                <label
                  htmlFor="spec-location"
                  className="block font-mono text-xs text-[#b8ccb8] mb-1.5"
                >
                  Miejsce znaleziska
                </label>
                <input
                  id="spec-location"
                  type="text"
                  maxLength={100}
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="np. Parking pod Żabką, sektor B"
                  className="w-full px-3.5 py-2.5 bg-[#0a0c0a] border border-[#2a382a] focus:border-[#39ff14] focus:outline-none text-sm text-[#e8f5e8] placeholder:text-[#556655]"
                />
              </div>
            </div>

            {/* Author-only Appearance Score (1-10) */}
            <div className="pt-4 border-t border-[#202b20] space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <label className="font-mono text-xs font-semibold text-[#d8e3d8]">
                  Ocena wyglądu kryptydy (tylko Ty jako autor)
                </label>
                <span
                  className={`font-mono text-xs font-bold tabular-nums ${
                    baseAppearanceXp > 0 ? 'text-[#39ff14]' : 'text-[#8ba38b]'
                  }`}
                >
                  {baseAppearanceXp > 0
                    ? `Baza: ${baseAppearanceXp} XP`
                    : '0 XP (brak anomalii)'}
                </span>
              </div>

              <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
                {SCORE_VALUES.map((val) => {
                  const isSelected = appearanceScore === val;
                  const isAnomaly = val <= 5;
                  return (
                    <button
                      key={val}
                      type="button"
                      onClick={() => {
                        playKeyTick();
                        setAppearanceScore(val);
                      }}
                      className={`h-10 font-mono text-sm font-semibold tabular-nums border transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#39ff14] ${
                        isSelected
                          ? isAnomaly
                            ? 'bg-[#39ff14] text-[#081008] border-[#39ff14]'
                            : 'bg-[#374a37] text-[#e8f5e8] border-[#607c60]'
                          : isAnomaly
                            ? 'bg-[#0b0e0b] text-[#c7dac7] border-[#283a28] hover:border-[#39ff14]'
                            : 'bg-[#0b0e0b] text-[#7f967f] border-[#222c22] hover:border-[#4b5f4b]'
                      }`}
                    >
                      {val}
                    </button>
                  );
                })}
              </div>

              <p className="font-mono text-[11px] text-[#768c76] tabular-nums">
                1 → 150 XP · 2 → 120 XP · 3 → 90 XP · 4 → 60 XP · 5 → 30 XP · 6–10 → 0 XP
              </p>
            </div>

            {/* Activity Tags Selection with base XP */}
            <div className="pt-4 border-t border-[#202b20] space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <label className="font-mono text-xs font-semibold text-[#d8e3d8]">
                  Tagi czynności (baza XP + głosy agentów)
                </label>
                <span className="font-mono text-[11px] text-[#39ff14] tabular-nums">
                  Suma bazowa: {totalBasePreview} XP ({baseAppearanceXp} + {tagsBaseXpSum})
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {PRESET_ACTIVITY_TAGS.map((tag) => {
                  const active = selectedTags.includes(tag);
                  const baseXp = getTagBaseXp(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      aria-pressed={active}
                      className={`px-3 py-1.5 font-mono text-xs border transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                        active
                          ? 'bg-[#1a2a1a] border-[#39ff14] text-[#39ff14] font-semibold'
                          : 'bg-[#0b0e0b] border-[#283628] text-[#9bb09b] hover:border-[#466146] hover:text-[#e8f5e8]'
                      }`}
                    >
                      {active ? '✓ ' : ''}
                      {tag} <span className="opacity-70">· {baseXp} XP</span>
                    </button>
                  );
                })}
                {customOnlyTags.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    aria-pressed={true}
                    className="px-3 py-1.5 font-mono text-xs border bg-[#211c10] border-[#d99b26] text-[#f5be4f] font-semibold cursor-pointer whitespace-nowrap tabular-nums"
                  >
                    ✓ {tag} · {DEFAULT_CUSTOM_TAG_BASE_XP} XP ×
                  </button>
                ))}
              </div>

              {/* Optional custom tag */}
              <div className="flex items-stretch gap-2">
                <input
                  type="text"
                  maxLength={36}
                  value={customTag}
                  onChange={(e) => setCustomTag(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomTag();
                    }
                  }}
                  placeholder={`Własny tag (domyślnie ${DEFAULT_CUSTOM_TAG_BASE_XP} XP)...`}
                  className="flex-1 min-w-0 px-3 py-2 bg-[#0a0c0a] border border-[#263326] focus:border-[#39ff14] focus:outline-none font-mono text-xs text-[#e8f5e8] placeholder:text-[#556655]"
                />
                <button
                  type="button"
                  onClick={handleAddCustomTag}
                  className="px-3 py-2 border border-[#2c3b2c] bg-[#141a14] hover:border-[#39ff14] hover:text-[#39ff14] text-[#c7d6c7] font-mono text-xs flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Dodaj</span>
                </button>
              </div>

              {/* Isolated Special Slot + 6x5 Matrix selector */}
              <div
                className={`border transition-colors ${
                  specialSlotActive
                    ? 'border-[#c94a3a] bg-[#c94a3a]/12'
                    : 'border-[#2f2321] bg-[#0e0c0c]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    playKeyTick();
                    setSpecialSlotActive((prev) => {
                      const next = !prev;
                      if (!next) setSpecialSlotIndex(null);
                      return next;
                    });
                  }}
                  aria-pressed={specialSlotActive}
                  className="w-full text-left p-3 flex items-start gap-3 cursor-pointer"
                >
                  <ShieldAlert
                    className={`w-4 h-4 shrink-0 mt-0.5 ${
                      specialSlotActive ? 'text-[#e57363]' : 'text-[#7f5954]'
                    }`}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 font-mono text-xs">
                      <span
                        className={`font-bold tracking-wide ${
                          specialSlotActive ? 'text-[#f3a89e]' : 'text-[#b58d87]'
                        }`}
                      >
                        SLOT SPECJALNY (czerwona pieczątka)
                      </span>
                      <span
                        className={`text-[11px] shrink-0 ${
                          specialSlotActive ? 'text-[#e57363]' : 'text-[#6e524e]'
                        }`}
                      >
                        {specialSlotActive ? 'AKTYWNY' : 'WYŁĄCZONY'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#9b7a75] leading-snug">
                      Osobna pieczątka i tabela 6×5 (pozycje 01–30). Osobny licznik w profilu i
                      oddzielne pole bonusowe w rankingu.
                    </p>
                  </div>
                </button>

                {specialSlotActive && (
                  <div className="px-3 pb-3 pt-2 border-t border-[#4b2a26] flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs text-[#e8c6c1] tabular-nums">
                      Pozycja z tabeli:{' '}
                      <strong className="text-[#ff9c90]">
                        {formatMatrixCode(specialSlotIndex)}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        playKeyTick();
                        setIsMatrixOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#c94a3a] bg-[#211311] hover:bg-[#c94a3a]/25 text-[#f3a89e] font-mono text-xs transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Grid3x3 className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {specialSlotIndex ? 'Zmień numer (01–30)' : 'Wybierz numer (01–30)'}
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Incident report */}
            <div className="pt-4 border-t border-[#202b20]">
              <label
                htmlFor="spec-report"
                className="block font-mono text-xs text-[#b8ccb8] mb-1.5"
              >
                Raport zdarzenia
              </label>
              <textarea
                id="spec-report"
                rows={4}
                maxLength={900}
                value={report}
                onChange={(e) => setReport(e.target.value)}
                placeholder="Opisz okoliczności obserwacji, zachowanie okazu i ewentualne straty moralne świadków..."
                className="w-full px-3.5 py-2.5 bg-[#0a0c0a] border border-[#2a382a] focus:border-[#39ff14] focus:outline-none text-sm text-[#e8f5e8] placeholder:text-[#556655] leading-relaxed resize-y"
              />
              <div className="mt-1 text-right font-mono text-[11px] text-[#6d826d] tabular-nums">
                {report.length} / 900
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3 border border-[#c94a3a]/70 bg-[#c94a3a]/10 text-[#f3a89e] text-xs"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#c94a3a]" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="pt-2 flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-3 border-t border-[#202b20]">
              <button
                type="button"
                onClick={onClose}
                disabled={isSubmitting}
                className="py-2.5 px-5 border border-[#2c3b2c] hover:border-[#496149] text-[#b4c7b4] font-mono text-xs transition-colors cursor-pointer disabled:opacity-50"
              >
                Anuluj
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="py-2.5 px-6 bg-[#39ff14] hover:bg-[#53ff33] text-[#081008] font-mono text-xs font-bold tracking-wide transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait"
              >
                {isSubmitting ? 'Archiwizowanie...' : 'Zapisz okaz w aktach'}
              </button>
            </div>
          </form>
        </div>
      </div>

      <SpecimenMatrixModal
        isOpen={isMatrixOpen}
        specimenTitle={title.trim() || 'Nowy okaz'}
        selectedIndex={specialSlotIndex}
        onClose={() => setIsMatrixOpen(false)}
        onSelect={(idx) => setSpecialSlotIndex(idx)}
      />
    </>
  );
};
