const KEY = 'ft_sound';

const TONES = {
  default: { wave: 'sine', notes: [[1318.5, 0], [1760, 0.11]], decay: 0.9 },
  budget: { wave: 'triangle', notes: [[880, 0], [659.3, 0.16]], decay: 0.7 },
  recurring: { wave: 'sine', notes: [[1046.5, 0], [1318.5, 0.1], [1568, 0.2]], decay: 0.8 },
  goal: { wave: 'sine', notes: [[1046.5, 0], [1318.5, 0.08], [1568, 0.16], [2093, 0.24], [2637, 0.36]], decay: 1.2 },
  reminder: { wave: 'sine', notes: [[987.8, 0], [1318.5, 0.14]], decay: 0.9 },
  recap: { wave: 'sine', notes: [[783.99, 0], [1046.5, 0.12], [1318.5, 0.24]], decay: 1 },
};

let ctx = null;

function context() {
  if (ctx) return ctx;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  ctx = new Ctx();
  return ctx;
}

function unlock() {
  const c = context();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

if (typeof window !== 'undefined') {
  const once = () => {
    unlock();
    window.removeEventListener('pointerdown', once);
    window.removeEventListener('keydown', once);
  };
  window.addEventListener('pointerdown', once);
  window.addEventListener('keydown', once);
}

export function soundEnabled() {
  return localStorage.getItem(KEY) !== '0';
}

export function setSoundEnabled(on) {
  localStorage.setItem(KEY, on ? '1' : '0');
}

function bell(c, out, freq, start, wave, decay) {
  const partials = [[1, 1], [2.01, 0.28], [3.02, 0.08]];
  partials.forEach(([ratio, level]) => {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = ratio === 1 ? wave : 'sine';
    osc.frequency.value = freq * ratio;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(level, start + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + decay / ratio);
    osc.connect(gain).connect(out);
    osc.start(start);
    osc.stop(start + decay + 0.05);
  });
}

export function playSound(kind = 'default', { force = false } = {}) {
  if (!force && !soundEnabled()) return;
  const c = context();
  if (!c) return;
  if (c.state === 'suspended') c.resume().catch(() => {});
  const tone = TONES[kind] || TONES.default;
  const out = c.createGain();
  out.gain.value = 0.22;
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 6000;
  out.connect(filter).connect(c.destination);
  const now = c.currentTime + 0.02;
  tone.notes.forEach(([freq, at]) => bell(c, out, freq, now + at, tone.wave, tone.decay));
}
