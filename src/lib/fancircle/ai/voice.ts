// Talking with the companion: the microphone, the browser's own speech recognition and its spoken replies.
import { live } from "./companion";

type Heard = { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> };
type Recognizer = { lang: string; interimResults: boolean; continuous: boolean; start(): void; stop(): void; abort(): void; onresult: ((e: Heard) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null };
type SpeechWindow = Window & { SpeechRecognition?: new () => Recognizer; webkitSpeechRecognition?: new () => Recognizer };
const maker = () => typeof window === "undefined" ? undefined : (window as SpeechWindow).SpeechRecognition ?? (window as SpeechWindow).webkitSpeechRecognition;


export const VOICE_PROBLEMS: Record<string, string> = {
  unsupported: "This browser can't listen yet. Type to me instead, or open FanCircle in Chrome or Safari.",
  "not-allowed": "I need your microphone to hear you. Allow it in your browser's site settings, then tap the mic again.",
  "service-not-allowed": "Your browser has speech turned off. You can still type to me.",
  "audio-capture": "I can't find a microphone. Plug one in, or type to me.",
  "no-speech": "I didn't hear anything. Tap the mic and try again.",
  network: "Speech needs a connection and yours dropped. Try again, or type to me.",
};
export type Listening = { stop: () => void; cancel: () => void };
export type Hearing = { partial: (text: string) => void; final: (text: string) => void; problem: (message: string) => void; end: () => void; bands: (levels: number[]) => void };
/** Another host's ears and voice, such as a preview's; the browser's own are used otherwise. */
export type VoiceHost = { listen?: (on: Hearing) => Listening | null; speak?: (text: string) => { done: Promise<void>; stop: () => void } };
let host: VoiceHost = {};
export const setVoiceHost = (next: VoiceHost) => { host = next; };
/** Listens for one request. The loudness drives the companion's glass and `onBands` the bars beside the text box. */
export function listen(on: Hearing): Listening | null {
  if (host.listen) return host.listen(on);
  const Make = maker(); if (!Make) { on.problem(VOICE_PROBLEMS["unsupported"]!); return null; }
  const ear = new Make(); ear.lang = navigator.language || "en-US"; ear.interimResults = true; ear.continuous = false;
  let heard = "", over = false, stream: MediaStream | undefined, audio: AudioContext | undefined, frame = 0, failed = false;
  const finish = () => { if (over) return; over = true; cancelAnimationFrame(frame); live.level = 0; on.bands([0, 0, 0, 0, 0]); stream?.getTracks().forEach(t => t.stop()); void audio?.close().catch(() => undefined); on.end(); };
  ear.onresult = e => { heard = Array.from(e.results, r => r[0]?.transcript ?? "").join(" ").trim(); on.partial(heard); };
  ear.onerror = e => { if (e.error === "aborted") return; failed = true; on.problem(VOICE_PROBLEMS[e.error] ?? "I lost you for a second. Tap the mic and try again."); };
  ear.onend = () => { const text = heard; finish(); if (text && !failed) on.final(text); else if (!failed && !cancelled) on.problem(VOICE_PROBLEMS["no-speech"]!); };
  let cancelled = false;
  try { ear.start(); } catch { on.problem(VOICE_PROBLEMS["network"]!); finish(); return null; }
  // The meter is a nicety: if a phone won't share its microphone twice, listening still works without it.
  void navigator.mediaDevices?.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }).then(s => {
    if (over) { s.getTracks().forEach(t => t.stop()); return; }
    stream = s; audio = new AudioContext(); const meter = audio.createAnalyser(); meter.fftSize = 256; meter.smoothingTimeConstant = .72; audio.createMediaStreamSource(s).connect(meter);
    const data = new Uint8Array(meter.frequencyBinCount);
    const read = () => { meter.getByteFrequencyData(data); const band = (a: number, b: number) => { let n = 0; for (let i = a; i < b; i++) n += data[i]!; return n / (b - a) / 255; }; const bands = [band(1, 4), band(4, 9), band(9, 18), band(18, 32), band(32, 56)]; live.level = Math.min(1, Math.max(...bands) * 1.25); on.bands(bands); frame = requestAnimationFrame(read); }; read();
  }).catch(() => undefined);
  return { stop: () => ear.stop(), cancel: () => { cancelled = true; heard = ""; ear.abort(); finish(); } };
}

export const canSpeak = () => typeof window !== "undefined" && (!!host.speak || "speechSynthesis" in window);
let talking = 0, hush: (() => void) | null = null;
const syllables = (word: string) => Math.max(1, word.toLowerCase().match(/[aeiouy]+/g)?.length ?? 1);
const openness = (seconds: number, beats: number) => { const beat = seconds / .17; return beat < beats + .4 ? .28 + .72 * Math.abs(Math.sin(beat * Math.PI)) : null; };
export function quiet() { talking++; live.level = 0; hush?.(); hush = null; if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel(); }
/**
 * Says a reply aloud. Browsers don't let a page hear their built-in voice, so the mouth follows the voice's own word timing:
 * each spoken word opens it for as many beats as the word has syllables.
 */
export function speak(text: string, done: () => void) {
  quiet(); if (!canSpeak() || !text) { done(); return; }
  const mine = talking;
  if (host.speak) {
    // No word timing here, so the mouth keeps the pace of the sentence and rests at its commas and stops.
    const said = host.speak(text), start = performance.now(), words = text.split(/\s+/), at: [number, number][] = []; let clock = .25; for (const w of words) { at.push([clock, syllables(w)]); clock += syllables(w) * .17 + (/[.!?]$/.test(w) ? .42 : /[,;:]$/.test(w) ? .22 : .05); } let over = false; hush = said.stop;
    const lips = () => { if (over || mine !== talking) return; const t = (performance.now() - start) / 1000 % clock, word = [...at].reverse().find(([from]) => t >= from); live.level = word ? openness(t - word[0], word[1]) ?? Math.max(0, live.level - .12) : 0; requestAnimationFrame(lips); }; lips();
    const end = () => { over = true; if (mine === talking) { live.level = 0; hush = null; done(); } }; said.done.then(end, end); return;
  }
  const u = new SpeechSynthesisUtterance(text); u.rate = 1.04; u.pitch = 1.18; u.lang = "en-US";
  let beats = 0, from = performance.now(), spoke = false;
  u.onstart = () => { spoke = true; from = performance.now(); beats = 3; };
  u.onboundary = e => { if (e.name && e.name !== "word") return; const word = text.slice(e.charIndex).match(/^\S+/)?.[0] ?? ""; beats = syllables(word); from = performance.now(); };
  let ended = false; const end = () => { if (ended) return; ended = true; clearTimeout(guard); if (mine === talking) { live.level = 0; done(); } };
  u.onend = end; u.onerror = end;
  const guard = setTimeout(end, 2500 + text.length * 95);
  const lips = () => { if (ended || mine !== talking) return; const mouth = spoke ? openness((performance.now() - from) / 1000, beats) : null; live.level = mouth ?? Math.max(0, live.level - .12); requestAnimationFrame(lips); }; lips();
  window.speechSynthesis.speak(u);
}
