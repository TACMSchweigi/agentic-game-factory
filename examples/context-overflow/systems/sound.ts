import { MAX_VOLUME } from "../domain/settings";
import { settings } from "./settings";

// Sound as code: short chiptune blips scheduled on one AudioContext, no audio files.
export const audio = new AudioContext();
const master = audio.createGain();
master.connect(audio.destination);
const effects = audio.createGain();
effects.connect(master);
/** What the music plays into. */
export const musicOut = audio.createGain();
musicOut.connect(master);

/** Sets the volumes the settings hold. */
export function applyVolumes() {
  effects.gain.value = settings.sound / MAX_VOLUME;
  musicOut.gain.value = settings.music / MAX_VOLUME;
}
applyVolumes();

// Mute survives a reload; storage can be blocked (private mode, sandboxed iframe), so it starts unmuted then.
const MUTE_KEY = "context-overflow-muted";
let muted = (() => {
  try {
    return localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
})();
master.gain.value = muted ? 0 : 1;

// Phaser handles keys inside its game loop, which autoplay rules may not count as a gesture, so the context is
// resumed in real input events until it runs.
const GESTURES = ["pointerdown", "pointerup", "touchend", "click", "keydown"];
const unlock = () => void audio.resume();
const listen = () => {
  for (const gesture of GESTURES)
    if (audio.state === "running") removeEventListener(gesture, unlock);
    else addEventListener(gesture, unlock);
};
audio.onstatechange = listen;
listen();
// The game stands still in a hidden tab, so its sound does too.
document.addEventListener(
  "visibilitychange",
  () => void (document.hidden ? audio.suspend() : audio.resume()),
);

type Voice = { type: OscillatorType; volume: number };
const SQUARE: Voice = { type: "square", volume: 0.03 };
const TRIANGLE: Voice = { type: "triangle", volume: 0.05 };
const SAW: Voice = { type: "sawtooth", volume: 0.03 };

// Each sound is new Web Audio nodes, since a source node starts only once: the one allocation the frame allows,
// kept rare by GAP.
function tone(frequency: number, start: number, seconds: number, slide: number, voice: Voice) {
  const at = audio.currentTime + start;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = voice.type;
  osc.frequency.setValueAtTime(frequency, at);
  osc.frequency.exponentialRampToValueAtTime(frequency * slide, at + seconds);
  gain.gain.setValueAtTime(voice.volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
  osc.connect(gain).connect(effects);
  osc.start(at);
  osc.stop(at + seconds);
}

export function whiteNoise(seconds: number, rate = audio.sampleRate) {
  const buffer = new AudioBuffer({ length: rate * seconds, sampleRate: rate });
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

const WHOOSH_S = 0.45;
let noise: AudioBuffer | undefined;
function whoosh(volume = 0.25) {
  const at = audio.currentTime;
  noise ??= whiteNoise(WHOOSH_S);
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  source.buffer = noise;
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(3000, at);
  filter.frequency.exponentialRampToValueAtTime(300, at + WHOOSH_S);
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + WHOOSH_S);
  source.connect(filter).connect(gain).connect(effects);
  source.start(at);
  source.stop(at + WHOOSH_S);
}

// Hundreds of hits and pickups can land in one second: each such sound plays at most once per GAP seconds.
const GAP = 0.05;
function throttled(play: () => void) {
  let last = -GAP;
  return () => {
    if (audio.currentTime - last < GAP) return;
    last = audio.currentTime;
    play();
  };
}

const ARPEGGIO = [523, 659, 784, 1047];

export const sfx = {
  hit: throttled(() => tone(1400, 0, 0.03, 0.6, SQUARE)),
  pickup: throttled(() => tone(880, 0, 0.06, 1.5, TRIANGLE)),
  levelUp: () => {
    for (let i = 0; i < ARPEGGIO.length; i++) tone(ARPEGGIO[i], i * 0.07, 0.12, 1, TRIANGLE);
  },
  compact: () => whoosh(),
  hurt: () => tone(300, 0, 0.25, 0.4, SAW),
  caught: () => {
    tone(1320, 0, 0.06, 0.9, SQUARE);
    tone(740, 0.05, 0.18, 0.8, TRIANGLE);
  },
  shieldBack: () => tone(990, 0, 0.12, 1.4, TRIANGLE),
  denied: () => tone(260, 0, 0.14, 0.6, SQUARE),
  slot: () => tone(660, 0, 0.08, 1.2, SQUARE),
  buildFailed: () => {
    tone(220, 0, 0.18, 0.9, SAW);
    tone(165, 0.18, 0.35, 0.7, SAW);
  },
  split: throttled(() => tone(330, 0, 0.16, 2, SQUARE)),
  dash: throttled(() => tone(140, 0, 0.3, 2.5, SAW)),
  dazed: () => {
    for (let i = 0; i < 3; i++) tone(700 - i * 160, i * 0.12, 0.12, 0.7, TRIANGLE);
  },
  dump: () => {
    whoosh(0.4);
    tone(110, 0, 0.5, 0.3, SAW);
    tone(90, 0.04, 0.45, 0.4, SQUARE);
  },
  gc: () => tone(220, 0, 0.6, 0.25, SAW),
};

export const isMuted = () => muted;

/** M mutes and unmutes every sound. */
export function toggleMute() {
  muted = !muted;
  master.gain.value = muted ? 0 : 1;
  try {
    localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
  } catch {
    // storage blocked: the mute lasts until the page reloads
  }
}
