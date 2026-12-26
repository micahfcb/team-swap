// Short synthesized sounds. unlock() must run inside a tap handler.
let ctx;

export function unlock() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    ctx ??= new AudioContext();
    if (ctx.state !== 'running') ctx.resume();
  } catch { /* no audio on this device */ }
}

function note(freq, delay = 0, length = 0.12, volume = 0.16) {
  if (!ctx) return;
  const at = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.001, at + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + length);
}

export const sounds = {
  pick: () => note(520, 0, 0.06),
  up: () => { note(523); note(784, 0.09, 0.18); },
  same: () => note(392, 0, 0.12),
  down: () => { note(392); note(294, 0.09, 0.18); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.11, 0.3)),
};
