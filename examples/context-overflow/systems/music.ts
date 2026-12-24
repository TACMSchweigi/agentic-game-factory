// Background music as code: a 32-bar loop in A minor at 130 BPM, rendered once off the main thread into a buffer that
// repeats without a gap, so a frame schedules no notes.
import { audio, musicOut, whiteNoise } from "./sound";

const STEP = 60 / 130 / 4; // a sixteenth
const BAR = 16;
const RATE = 24_000; // half the usual rate halves the render, and no instrument needs more than 12 kHz

type Section = {
  /** Each bar's root, semitones from A2. */
  roots: number[];
  /** A bar of bass in eighths, semitones above the root; null rests. */
  bass: (number | null)[];
  kick: boolean;
  /** Eighths from one hi-hat to the next, from the first offbeat; 0 for none. */
  hats: number;
  /** The lead climbs through the root's fifth and octave in sixteenths. */
  arpeggio?: boolean;
};
const DRIVE = [0, 0, 12, 0, 0, 12, 0, 7];
const GALLOP = [0, 12, 0, 0, 12, 0, 10, 12];
const SPARSE = [0, null, null, 7, null, null, 12, null];
const SECTIONS: Section[] = [
  { roots: [0, 0, -4, -2], bass: DRIVE, kick: true, hats: 2 },
  { roots: [0, 0, -4, -5], bass: DRIVE, kick: true, hats: 2 },
  { roots: [5, 5, 0, 0], bass: GALLOP, kick: true, hats: 2 },
  { roots: [-4, -2, -5, -5], bass: DRIVE, kick: true, hats: 2 },
  { roots: [0, -4, 5, -5], bass: SPARSE, kick: false, hats: 0 },
  { roots: [0, -4, -2, -5], bass: SPARSE, kick: false, hats: 2, arpeggio: true },
  { roots: [-4, -2, 0, 0], bass: GALLOP, kick: true, hats: 2 },
  { roots: [-4, -2, -5, -5], bass: DRIVE, kick: true, hats: 1 },
];
const ARPEGGIO = [0, 7, 12, 7];
// The lead: bar, sixteenth in it, semitones from A4, length in sixteenths. It rests in the first section.
// prettier-ignore
const LEAD = [
  [4, 0, 0, 3], [4, 3, 3, 3], [4, 6, 7, 8], [5, 8, 5, 4], [5, 12, 3, 4],
  [6, 0, 3, 3], [6, 3, 0, 3], [6, 6, -4, 8], [7, 8, -1, 8],
  [8, 0, 5, 3], [8, 3, 8, 3], [8, 6, 12, 8], [9, 8, 10, 4], [9, 12, 8, 4],
  [10, 0, 7, 6], [10, 6, 3, 8], [11, 8, 2, 4], [11, 12, 3, 4],
  [12, 0, 0, 3], [12, 3, 3, 3], [12, 6, 8, 8], [13, 0, 2, 3], [13, 3, 5, 3], [13, 6, 10, 8],
  [14, 0, 11, 6], [14, 6, 7, 6], [14, 12, 2, 4], [15, 0, -1, 12],
  [16, 0, 12, 14], [17, 0, 8, 14], [18, 0, 5, 8], [18, 8, 8, 8], [19, 0, 7, 14],
  [24, 0, 12, 4], [24, 4, 15, 4], [24, 8, 12, 8], [25, 0, 14, 4], [25, 4, 10, 4], [25, 8, 7, 8],
  [26, 0, 12, 2], [26, 4, 12, 2], [26, 6, 10, 2], [26, 8, 7, 8], [27, 4, 3, 4], [27, 8, 5, 4], [27, 12, 7, 4],
  [28, 0, 8, 6], [28, 6, 12, 10], [29, 0, 10, 6], [29, 6, 14, 10], [30, 0, 11, 8], [30, 8, 7, 8], [31, 0, 2, 12],
];

const pitch = (base: number, semitones: number) => base * 2 ** (semitones / 12);

/** An envelope that is silent but for its notes, each struck at `volume` and fading out. */
function instrument(source: AudioScheduledSourceNode, volume: number, out: AudioNode) {
  const envelope = new GainNode(out.context, { gain: 0 });
  source.connect(envelope).connect(out);
  source.start();
  return (at: number, seconds: number) => {
    envelope.gain.setValueAtTime(volume, at);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + seconds);
    envelope.gain.setValueAtTime(0, at + seconds);
  };
}

/** One oscillator or noise source per instrument: a node per note, as in `tone`, took over a second to render. */
function render() {
  const bars = SECTIONS.flatMap(({ roots, ...section }) => roots.map((root) => ({ ...section, root })));
  const offline = new OfflineAudioContext(1, Math.round(bars.length * BAR * STEP * RATE), RATE);
  const out = offline.destination;
  const dark = new BiquadFilterNode(offline, { type: "lowpass", frequency: 700 });
  const bright = new BiquadFilterNode(offline, { type: "highpass", frequency: 6000 });
  dark.connect(out);
  bright.connect(out);

  const bass = new OscillatorNode(offline, { type: "sawtooth" });
  const lead = new OscillatorNode(offline, { type: "square" });
  const kick = new OscillatorNode(offline, { type: "triangle" });
  const playBass = instrument(bass, 0.014, dark);
  const playLead = instrument(lead, 0.007, out);
  const playKick = instrument(kick, 0.02, out);
  const playHat = instrument(
    new AudioBufferSourceNode(offline, { buffer: whiteNoise(1, RATE), loop: true }),
    0.005,
    bright,
  );

  const strikeLead = (at: number, semitones: number, sixteenths: number) => {
    lead.frequency.setValueAtTime(pitch(440, semitones), at);
    playLead(at, sixteenths * STEP * 0.98);
  };

  bars.forEach(({ root, bass: pattern, kick: kicks, hats, arpeggio }, bar) => {
    const start = bar * BAR * STEP;
    pattern.forEach((semitones, eighth) => {
      const at = start + eighth * 2 * STEP;
      if (semitones !== null) {
        bass.frequency.setValueAtTime(pitch(110, root + semitones), at);
        playBass(at, STEP * 1.8);
      }
      if (kicks && eighth % 2 === 0) {
        kick.frequency.setValueAtTime(150, at);
        kick.frequency.exponentialRampToValueAtTime(45, at + 0.12);
        playKick(at, 0.12);
      }
      if (hats && (eighth + 1) % hats === 0) playHat(at, 0.04);
    });
    if (arpeggio)
      for (let i = 0; i < BAR; i++) strikeLead(start + i * STEP, root + ARPEGGIO[i % ARPEGGIO.length], 1);
  });
  for (const [bar, step, semitones, sixteenths] of LEAD)
    strikeLead((bar * BAR + step) * STEP, semitones, sixteenths);
  return offline.startRendering();
}

let loop: AudioBuffer | undefined;
void render().then((buffer) => (loop = buffer));

let source: AudioBufferSourceNode | undefined;
// The position in the loop while halted; while playing, that position minus the clock.
let offset = 0;

export const music = {
  /** Plays the loop from where it halted, or halts it. Called every frame, it acts only on a change. */
  play(on: boolean) {
    if (!loop || on === !!source) return;
    // Chrome logs a warning for a source started before the first key press lets the context run.
    if (on && audio.state !== "running") return;
    if (source) {
      source.stop();
      source = undefined;
      offset = (offset + audio.currentTime) % loop.duration;
    } else {
      source = new AudioBufferSourceNode(audio, { buffer: loop, loop: true });
      source.connect(musicOut);
      source.start(0, offset);
      offset -= audio.currentTime;
    }
  },
  /** The next play starts from the top. */
  rewind() {
    this.play(false);
    offset = 0;
  },
};
