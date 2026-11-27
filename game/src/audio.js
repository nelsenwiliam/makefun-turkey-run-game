// Procedural sound: every effect is synthesised with WebAudio, so the game
// ships no audio files and makes no network request. Created lazily on the
// first user gesture (browsers block audio before one).
let ctx = null;
let muted = false;

function audio() {
  if (ctx === null) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

export function unlockAudio() {
  audio();
}

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

// A short tone that slides from one frequency to another.
function tone(freqFrom, freqTo, duration, type, gainValue, delay = 0) {
  if (muted) return;
  const ac = audio();
  if (!ac) return;
  const start = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, start);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqTo), start + duration);
  gain.gain.setValueAtTime(gainValue, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(ac.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export const sfx = {
  jump() {
    tone(280, 620, 0.16, 'sine', 0.16);
  },
  slide() {
    tone(500, 180, 0.18, 'triangle', 0.1);
  },
  corn() {
    tone(660, 660, 0.07, 'square', 0.07);
    tone(990, 990, 0.09, 'square', 0.07, 0.07);
  },
  pie() {
    tone(523, 523, 0.08, 'triangle', 0.12);
    tone(659, 659, 0.08, 'triangle', 0.12, 0.08);
    tone(784, 784, 0.14, 'triangle', 0.12, 0.16);
  },
  feather() {
    tone(880, 1760, 0.3, 'sine', 0.12);
  },
  hit() {
    tone(220, 55, 0.28, 'sawtooth', 0.22);
  },
  gobble() {
    // Three quick low clucks: the turkey's signature.
    tone(180, 120, 0.09, 'square', 0.12);
    tone(200, 130, 0.09, 'square', 0.12, 0.11);
    tone(170, 110, 0.12, 'square', 0.12, 0.22);
  },
  caught() {
    tone(392, 392, 0.16, 'sawtooth', 0.14);
    tone(311, 311, 0.16, 'sawtooth', 0.14, 0.16);
    tone(233, 110, 0.5, 'sawtooth', 0.16, 0.32);
  },
  escaped() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((n, i) => tone(n, n, 0.18, 'triangle', 0.13, i * 0.13));
  },
};
