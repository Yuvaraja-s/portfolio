import { useSyncExternalStore } from "react";
import { world } from "./world";
import { cutoffFor, humFor } from "./audioDepth";

/**
 * All sound on the site: the theme track (public/audio/theme.mp3, looped
 * without a gap), a synth pad as its fallback, small sound effects generated
 * in the browser, and the guide's voice (speech synthesis). Nothing
 * plays until the visitor turns sound on, which also satisfies the
 * browser's "needs a user gesture" rule for audio.
 */

/**
 * enabled: music + effects (chosen at the boot screen / navbar toggle)
 * voice:   the guide's narration during the tour, on by default and
 *          separate from music, so the guide always explains unless muted
 */
type AudioState = { enabled: boolean; speaking: boolean; voice: boolean };

const STORAGE_KEY = "ys-sound";
const VOICE_KEY = "ys-voice";
const storedVoice = (() => {
  try {
    return localStorage.getItem(VOICE_KEY) !== "off";
  } catch {
    return true;
  }
})();
let state: AudioState = { enabled: false, speaking: false, voice: storedVoice };
const listeners = new Set<() => void>();
const emit = (patch: Partial<AudioState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let musicBus: GainNode | null = null;
let sfxBus: GainNode | null = null;
let padFilter: BiquadFilterNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let musicTimer = 0;
let warpRaf = 0;
let songBus: GainNode | null = null;
let songBuffer: Promise<AudioBuffer | null> | null = null;
let songSource: AudioBufferSourceNode | null = null;
let musicOn = false;
/** Underwater: everything through master is low-passed by depth, with a low hum at depth. */
let depthFilter: BiquadFilterNode | null = null;
let humGain: GainNode | null = null;
/** The latest depth (0..1), kept even before there is an AudioContext, so sound starts at the right depth. */
let depthNow = 0;

const MUSIC_LEVEL = 0.22;
const DUCKED = 0.08;
/** The theme track is mastered loud: sit it well under the voice and effects. */
const SONG_LEVEL = 0.32;
const SONG_DUCKED = 0.1;
const SONG_URL = `${import.meta.env.BASE_URL}audio/theme.mp3`;

/** A minor-key loop, low and slow: Am – F – C – G (root + fifth + tenth). */
const CHORDS = [
  [110.0, 164.81, 261.63],
  [87.31, 130.81, 220.0],
  [130.81, 196.0, 329.63],
  [98.0, 146.83, 246.94],
];
const CHORD_SECONDS = 8;

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0;
  depthFilter = ctx.createBiquadFilter();
  depthFilter.type = "lowpass";
  depthFilter.Q.value = 0.7;
  depthFilter.frequency.value = cutoffFor(depthNow);
  master.connect(depthFilter).connect(ctx.destination);

  // A 42 Hz pressure hum, silent in the shallows.
  const hum = ctx.createOscillator();
  hum.type = "sine";
  hum.frequency.value = 42;
  humGain = ctx.createGain();
  humGain.gain.value = humFor(depthNow);
  hum.connect(humGain).connect(master);
  hum.start();

  musicBus = ctx.createGain();
  musicBus.gain.value = MUSIC_LEVEL;
  padFilter = ctx.createBiquadFilter();
  padFilter.type = "lowpass";
  padFilter.frequency.value = 700;
  padFilter.Q.value = 2;
  musicBus.connect(padFilter).connect(master);

  songBus = ctx.createGain();
  songBus.gain.value = SONG_LEVEL;
  songBus.connect(master);

  sfxBus = ctx.createGain();
  sfxBus.gain.value = 0.5;
  sfxBus.connect(master);

  noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = noiseBuffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return ctx;
}

/** One chord: detuned saws swelling in and out, so the pad never sits still. */
function playChord(index: number) {
  if (!ctx || !musicBus) return;
  const now = ctx.currentTime;
  const dur = CHORD_SECONDS + 3;
  for (const freq of CHORDS[index % CHORDS.length]) {
    for (const detune of [-7, 6]) {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.value = freq;
      osc.detune.value = detune;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(0.05, now + 2.5);
      g.gain.setValueAtTime(0.05, now + dur - 3);
      g.gain.linearRampToValueAtTime(0, now + dur);
      osc.connect(g).connect(musicBus);
      osc.start(now);
      osc.stop(now + dur + 0.1);
    }
  }
  // A soft high bell on the chord's top note.
  const bell = ctx.createOscillator();
  bell.type = "sine";
  bell.frequency.value = CHORDS[index % CHORDS.length][2] * 2;
  const bg = ctx.createGain();
  bg.gain.setValueAtTime(0, now + 1);
  bg.gain.linearRampToValueAtTime(0.03, now + 1.05);
  bg.gain.exponentialRampToValueAtTime(0.0001, now + 5);
  bell.connect(bg).connect(musicBus);
  bell.start(now + 1);
  bell.stop(now + 5.2);
}

/** Fetch and decode the theme track once; null if it can't be played. */
function loadSong(c: AudioContext) {
  songBuffer ??= fetch(SONG_URL)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status)))))
    .then((data) => new Promise<AudioBuffer>((ok, fail) => c.decodeAudioData(data, ok, fail)))
    .catch(() => null);
  return songBuffer;
}

/** The theme track, looped sample-accurately (an <audio loop> leaves a gap). */
function startMusic() {
  musicOn = true;
  const c = ctx;
  if (!c || !songBus) return startPad();
  void loadSong(c).then((buffer) => {
    if (!musicOn) return;
    if (!buffer) return startPad();
    const src = c.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    // Skip the MP3 encoder's padding at both ends so the loop is seamless.
    src.loopStart = 0.03;
    src.loopEnd = buffer.duration - 0.03;
    src.connect(songBus!);
    src.start(c.currentTime + 0.05, 0.03);
    songSource = src;
  });
}

function startPad() {
  let i = 0;
  playChord(i++);
  musicTimer = window.setInterval(() => playChord(i++), CHORD_SECONDS * 1000);
  // The pad opens up while the camera flies between sections.
  const tick = () => {
    warpRaf = requestAnimationFrame(tick);
    if (padFilter && ctx) padFilter.frequency.setTargetAtTime(600 + world.warp * 1800, ctx.currentTime, 0.2);
  };
  tick();
}

function stopMusic() {
  musicOn = false;
  window.clearInterval(musicTimer);
  cancelAnimationFrame(warpRaf);
  if (songSource && ctx) {
    // Let the master fade (0.2 s) finish before cutting the track.
    songSource.stop(ctx.currentTime + 0.8);
    songSource = null;
  }
}

function noise(duration: number, from: number, to: number, level: number, q = 1.2) {
  if (!ctx || !sfxBus || !noiseBuffer || !state.enabled) return;
  const now = ctx.currentTime;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer;
  const f = ctx.createBiquadFilter();
  f.type = "bandpass";
  f.Q.value = q;
  f.frequency.setValueAtTime(from, now);
  f.frequency.exponentialRampToValueAtTime(to, now + duration);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(level, now + duration * 0.4);
  g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  src.connect(f).connect(g).connect(sfxBus);
  src.start(now);
  src.stop(now + duration + 0.05);
}

function tone(freq: number, duration: number, level: number, type: OscillatorType = "sine", delay = 0) {
  if (!ctx || !sfxBus || !state.enabled) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.value = freq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(level, now + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(g).connect(sfxBus);
  osc.start(now);
  osc.stop(now + duration + 0.05);
}

/* ---------------------------- narration ---------------------------- */

let voice: SpeechSynthesisVoice | null = null;
let current: SpeechSynthesisUtterance | null = null;
const PREFERRED = [/Google UK English Male/i, /Microsoft (Guy|Ryan|Andrew|Brian).*Natural/i, /Daniel/i, /en-IN/i, /Google US English/i];

function pickVoice() {
  if (!("speechSynthesis" in window)) return;
  const voices = speechSynthesis.getVoices().filter((v) => v.lang.startsWith("en"));
  if (!voices.length) return;
  for (const re of PREFERRED) {
    const v = voices.find((x) => re.test(x.name) || re.test(x.lang));
    if (v) {
      voice = v;
      return;
    }
  }
  voice = voices[0];
}

// Voices load asynchronously (Chrome): pick one as soon as they arrive.
if (typeof window !== "undefined" && "speechSynthesis" in window) {
  pickVoice();
  speechSynthesis.addEventListener?.("voiceschanged", pickVoice);
}

function duck(on: boolean) {
  if (musicBus && ctx) musicBus.gain.setTargetAtTime(on ? DUCKED : MUSIC_LEVEL, ctx.currentTime, 0.3);
  if (songBus && ctx) songBus.gain.setTargetAtTime(on ? SONG_DUCKED : SONG_LEVEL, ctx.currentTime, 0.3);
}

export const audio = {
  /** Depth of the dive, 0 (surface) … 1 (seabed): muffles the sound and brings in the hum. */
  setDepth(norm: number) {
    depthNow = norm;
    if (!ctx || !depthFilter || !humGain) return;
    depthFilter.frequency.setTargetAtTime(cutoffFor(norm), ctx.currentTime, 0.15);
    humGain.gain.setTargetAtTime(humFor(norm), ctx.currentTime, 0.15);
  },

  get: () => state,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  /** Was sound on last visit? (Still needs a click to actually start.) */
  remembered: () => {
    try {
      return localStorage.getItem(STORAGE_KEY) === "on";
    } catch {
      return false;
    }
  },

  /** Must be called from a click or key handler. */
  enable() {
    const c = ensureContext();
    void c.resume();
    if (state.enabled) return;
    emit({ enabled: true });
    master?.gain.setTargetAtTime(0.9, c.currentTime, 0.6);
    startMusic();
    pickVoice();
    if ("speechSynthesis" in window) speechSynthesis.onvoiceschanged = pickVoice;
    try {
      localStorage.setItem(STORAGE_KEY, "on");
    } catch {
      /* private mode */
    }
  },

  disable() {
    if (!state.enabled) return;
    if (ctx && master) master.gain.setTargetAtTime(0, ctx.currentTime, 0.2);
    stopMusic();
    emit({ enabled: false });
    try {
      localStorage.setItem(STORAGE_KEY, "off");
    } catch {
      /* private mode */
    }
  },

  toggle() {
    if (state.enabled) audio.disable();
    else audio.enable();
  },

  /* sound effects */
  whoosh: () => noise(1.4, 300, 3200, 0.35, 0.8),
  touch: () => {
    tone(880, 0.6, 0.12);
    tone(1318.5, 0.9, 0.08, "sine", 0.07);
  },
  tick: () => tone(2400, 0.04, 0.04, "square"),
  blip: () => tone(600 + Math.random() * 500, 0.05, 0.03, "square"),
  boot: () => {
    tone(220, 0.25, 0.1, "triangle");
    tone(440, 0.3, 0.1, "triangle", 0.12);
    tone(880, 0.6, 0.1, "triangle", 0.24);
    noise(1.2, 200, 4000, 0.3, 0.6);
  },

  /**
   * Reads a line aloud in the guide's voice; resolves when it finishes.
   * Never holds the tour up: iOS Safari often drops a line queued right after
   * cancel() and sometimes never fires "end", so a line that has not started
   * within 1.5s counts as skipped, and a started one has a length-based cap.
   */
  speak(text: string): Promise<void> {
    return new Promise((resolve) => {
      if (!state.voice || !("speechSynthesis" in window)) return resolve();
      const busy = speechSynthesis.speaking || speechSynthesis.pending;
      if (busy) speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      current = u; // keep a reference: Safari drops events of collected utterances
      if (voice) u.voice = voice;
      u.rate = 1.02;
      u.pitch = 0.95;
      let done = false;
      const words = text.split(/\s+/).length;
      const finish = () => {
        if (done) return;
        done = true;
        window.clearTimeout(guard);
        duck(false);
        emit({ speaking: false });
        if (current === u) current = null;
        resolve();
      };
      let guard = window.setTimeout(finish, 1500);
      u.onstart = () => {
        if (done) return;
        window.clearTimeout(guard);
        guard = window.setTimeout(finish, 2000 + words * 480);
        duck(true);
        emit({ speaking: true });
      };
      u.onend = finish;
      u.onerror = finish;
      // Speaking in the same tick as cancel() is what iOS drops: wait a beat.
      if (busy) window.setTimeout(() => !done && speechSynthesis.speak(u), 80);
      else speechSynthesis.speak(u);
    });
  },

  /** Narration on/off (remembered). Turning it off stops the current line. */
  setVoice(on: boolean) {
    if (!on) audio.stopSpeaking();
    emit({ voice: on });
    try {
      localStorage.setItem(VOICE_KEY, on ? "on" : "off");
    } catch {
      /* private mode */
    }
    if (on) audio.unlockVoice();
  },

  /**
   * Call from a click (e.g. starting the tour): mobile browsers only allow
   * speech after speech has been started inside a user gesture.
   */
  unlockVoice() {
    if (!state.voice || !("speechSynthesis" in window)) return;
    pickVoice();
    const u = new SpeechSynthesisUtterance(" ");
    u.volume = 0;
    speechSynthesis.speak(u);
  },

  stopSpeaking() {
    if ("speechSynthesis" in window) speechSynthesis.cancel();
    duck(false);
    if (state.speaking) emit({ speaking: false });
  },
};

export function useAudio(): AudioState {
  return useSyncExternalStore(audio.subscribe, audio.get, audio.get);
}
