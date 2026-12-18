// sound.js — every sound is synthesised with WebAudio: card snaps, counter
// stings, lane-win chimes and the win flourish. No audio files, no network.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type = "sine", gain = 0.16) {
  const ac = audio();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime + at);
  amp.gain.setValueAtTime(gain, ac.currentTime + at);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + at + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(ac.currentTime + at);
  osc.stop(ac.currentTime + at + dur + 0.02);
}

function noiseSnap(at = 0, dur = 0.07, gain = 0.2) {
  const ac = audio();
  if (!ac || muted) return;
  const buffer = ac.createBuffer(1, ac.sampleRate * dur, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = "bandpass"; filter.frequency.value = 2400;
  const amp = ac.createGain(); amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(ac.currentTime + at);
}

export const sfx = {
  deal() { noiseSnap(0, 0.06, 0.12); noiseSnap(0.09, 0.06, 0.1); },
  play() { noiseSnap(0, 0.08, 0.24); tone(196, 0, 0.14, "triangle", 0.14); },
  counter() { tone(880, 0, 0.12, "square", 0.07); tone(1318, 0.08, 0.2, "square", 0.07); noiseSnap(0, 0.1, 0.2); },
  burn() { tone(140, 0, 0.3, "sawtooth", 0.06); noiseSnap(0.02, 0.22, 0.1); },
  heal() { tone(523, 0, 0.18, "sine", 0.12); tone(784, 0.1, 0.24, "sine", 0.12); },
  hurt() { tone(110, 0, 0.28, "sawtooth", 0.12); },
  laneWin() { tone(659, 0, 0.16, "triangle", 0.15); tone(988, 0.1, 0.26, "triangle", 0.15); },
  laneLose() { tone(330, 0, 0.2, "triangle", 0.12); tone(220, 0.12, 0.3, "triangle", 0.12); },
  select() { tone(740, 0, 0.06, "sine", 0.06); },
  win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, i * 0.13, 0.42, "triangle", 0.16)); noiseSnap(0.1, 0.3, 0.08); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.17, 0.4, "triangle", 0.13)); },
};
