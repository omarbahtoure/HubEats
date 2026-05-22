/**
 * Audio léger pour signaler une nouvelle commande.
 * Pas de fichier .mp3 : synthétisé via Web Audio API (deux tons E5 → A5).
 * L'AudioContext doit être créé après une interaction utilisateur (politique navigateur).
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

/** Bip discret deux tons. No-op si AudioContext indispo. */
export function playOrderChime(volume = 0.08): void {
  const ctx = ensureCtx();
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();

  const now = ctx.currentTime;
  const tones = [
    { freq: 659.25, start: 0, duration: 0.12 }, // E5
    { freq: 880, start: 0.13, duration: 0.18 }, // A5
  ];

  for (const { freq, start, duration } of tones) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, now + start);
    gain.gain.linearRampToValueAtTime(volume, now + start + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now + start);
    osc.stop(now + start + duration + 0.05);
  }
}
