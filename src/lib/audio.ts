// Native Web Audio API synthesizer for subtle CRT terminal feedback (no external audio files)

const MUTE_KEY = 'kryptydozoologia_sound_muted';

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {
      // Autoplay policies may block until first user gesture
    });
  }
  return audioCtx;
}

export function isSoundMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setSoundMuted(muted: boolean): void {
  try {
    localStorage.setItem(MUTE_KEY, muted ? 'true' : 'false');
  } catch {
    // Ignore storage quota issues
  }
}

function playTone(
  frequency: number,
  duration: number,
  type: OscillatorType,
  gainPeak: number,
  delay = 0,
  endFrequency?: number
): void {
  if (isSoundMuted()) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const startTime = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, startTime);
  if (endFrequency !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), startTime + duration);
  }

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

export function playKeyTick(): void {
  playTone(620, 0.035, 'square', 0.025);
}

export function playAccessGranted(): void {
  playTone(440, 0.08, 'sine', 0.055, 0);
  playTone(587.33, 0.09, 'sine', 0.055, 0.07);
  playTone(880, 0.16, 'sine', 0.06, 0.14);
}

export function playAccessDenied(): void {
  playTone(170, 0.14, 'square', 0.045, 0, 130);
  playTone(135, 0.2, 'square', 0.045, 0.16, 105);
}

export function playStampClick(): void {
  playTone(260, 0.045, 'square', 0.04, 0, 95);
  playTone(520, 0.06, 'sine', 0.035, 0.035);
}

export function playSpecimenAdded(): void {
  playTone(392, 0.09, 'triangle', 0.06, 0);
  playTone(523.25, 0.09, 'triangle', 0.06, 0.08);
  playTone(659.25, 0.18, 'sine', 0.065, 0.16);
}

export function playCommentPosted(): void {
  playTone(520, 0.055, 'sine', 0.04, 0);
  playTone(720, 0.07, 'sine', 0.035, 0.05);
}
