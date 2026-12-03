let ctx: AudioContext | null = null;

/** No navegador, o aviso do timer é um bipe curto (Web Audio). */
export function beep(kind: 'tick' | 'go' | 'rest' | 'done') {
  try {
    ctx = ctx ?? new AudioContext();
    const freq = kind === 'go' ? 880 : kind === 'rest' ? 440 : kind === 'done' ? 1046 : 660;
    const dur = kind === 'tick' ? 0.08 : kind === 'done' ? 0.6 : 0.3;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.25, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) navigator.vibrate(kind === 'tick' ? 30 : 200);
  } catch {
    // sem áudio disponível
  }
}
