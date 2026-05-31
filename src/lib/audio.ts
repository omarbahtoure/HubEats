/**
 * Sons synthétisés via Web Audio API ,  zéro fichier MP3 externe.
 * 5 profils sélectionnables par l'admin. Persistance via localStorage.
 *
 * L'AudioContext est créé après le premier geste utilisateur (politique navigateur).
 */

let audioCtx: AudioContext | null = null;

function ensureCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (audioCtx) return audioCtx;
  try {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    audioCtx = new Ctor();
    return audioCtx;
  } catch {
    return null;
  }
}

/** Helper : oscillator avec enveloppe ADSR simplifiée. */
function tone(opts: {
  ctx: AudioContext;
  startAt: number;
  freq: number;
  duration: number;
  volume?: number;
  type?: OscillatorType;
  attack?: number;
  release?: number;
}) {
  const {
    ctx,
    startAt,
    freq,
    duration,
    volume = 0.08,
    type = 'sine',
    attack = 0.01,
    release,
  } = opts;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, startAt);
  gain.gain.linearRampToValueAtTime(volume, startAt + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration + (release ?? 0));
  osc.connect(gain).connect(ctx.destination);
  osc.start(startAt);
  osc.stop(startAt + duration + (release ?? 0) + 0.05);
}

// =====================================================================
// 5 PROFILS DE SONS
// =====================================================================

function playChime(): void {
  const ctx = ensureCtx();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();
  const now = ctx.currentTime;
  tone({ ctx, startAt: now, freq: 659.25, duration: 0.12 }); // E5
  tone({ ctx, startAt: now + 0.13, freq: 880, duration: 0.18 }); // A5
}

function playDing(): void {
  const ctx = ensureCtx();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();
  const now = ctx.currentTime;
  // Un coup unique haut, déclinant, type tintement clair
  tone({ ctx, startAt: now, freq: 1318.5, duration: 0.4, volume: 0.07, type: 'triangle' });
}

function playBell(): void {
  const ctx = ensureCtx();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();
  const now = ctx.currentTime;
  // Cloche : fondamentale + harmoniques métalliques
  tone({ ctx, startAt: now, freq: 587.33, duration: 0.6, volume: 0.06, type: 'sine', release: 0.2 });
  tone({ ctx, startAt: now, freq: 1175, duration: 0.5, volume: 0.03, type: 'sine', release: 0.2 });
  tone({ ctx, startAt: now, freq: 1760, duration: 0.4, volume: 0.02, type: 'triangle', release: 0.2 });
}

function playNotif(): void {
  const ctx = ensureCtx();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();
  const now = ctx.currentTime;
  // Style notification iOS court : G5 puis E5
  tone({ ctx, startAt: now, freq: 783.99, duration: 0.1, type: 'sine' });
  tone({ ctx, startAt: now + 0.11, freq: 659.25, duration: 0.13, type: 'sine' });
}

function playDrum(): void {
  const ctx = ensureCtx();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();
  const now = ctx.currentTime;
  // Kick (basse) + bip
  const kickOsc = ctx.createOscillator();
  const kickGain = ctx.createGain();
  kickOsc.type = 'sine';
  kickOsc.frequency.setValueAtTime(150, now);
  kickOsc.frequency.exponentialRampToValueAtTime(40, now + 0.12);
  kickGain.gain.setValueAtTime(0.18, now);
  kickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
  kickOsc.connect(kickGain).connect(ctx.destination);
  kickOsc.start(now);
  kickOsc.stop(now + 0.16);

  tone({ ctx, startAt: now + 0.16, freq: 1046.5, duration: 0.1, volume: 0.06, type: 'square' });
}

// =====================================================================
// REGISTRY
// =====================================================================

export type SoundProfile = 'chime' | 'ding' | 'bell' | 'notif' | 'drum';

export const SOUND_PROFILES: { value: SoundProfile; label: string; description: string }[] = [
  { value: 'chime', label: 'Chime', description: 'Deux tons doux (par défaut)' },
  { value: 'ding', label: 'Ding', description: 'Tintement clair, court' },
  { value: 'bell', label: 'Cloche', description: 'Cloche métallique, résonante' },
  { value: 'notif', label: 'Notification', description: 'Style iOS, discret' },
  { value: 'drum', label: 'Drum', description: 'Kick + bip, percussif' },
];

const PLAYERS: Record<SoundProfile, () => void> = {
  chime: playChime,
  ding: playDing,
  bell: playBell,
  notif: playNotif,
  drum: playDrum,
};

/**
 * Joue le profil sonore demandé. No-op si AudioContext indispo.
 * Compatible rétro-compat : `playOrderChime()` joue le profil enregistré.
 */
export function playSound(profile: SoundProfile = 'chime'): void {
  const fn = PLAYERS[profile] ?? PLAYERS.chime;
  fn();
}

/** Alias historique ,  joue le profil actuellement choisi par l'utilisateur. */
export function playOrderChime(profile: SoundProfile = 'chime'): void {
  playSound(profile);
}
