import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Play, Pause, RotateCcw, Volume2, VolumeX, SkipForward, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import fanLogo from '@/assets/fancircle/fancircle-logo.png.asset.json';
import fanSymbol from '@/assets/brand-intro/fancircle-red-symbol.png.asset.json';
import { INTRO_DURATION, progress, smooth, introBeat } from '@/lib/fancircle/cinematicTimeline';
import { createCinematicScene } from './CinematicScene';

const beats = ['The world awakens', 'Fans connect globally', 'Into the stadium', 'The crowd roars', 'The C accelerates', 'The symbol locks in', 'Welcome', 'Preview complete'];

export default function CinematicIntroPreview() {
  const host = useRef<HTMLDivElement>(null), overlay = useRef<HTMLCanvasElement>(null);
  const clock = useRef({ time: 0, playing: false });
  const audio = useRef<{ context: AudioContext; gain: GainNode } | null>(null);
  const [time, setTime] = useState(0), [playing, setPlaying] = useState(false), [muted, setMuted] = useState(true);
  const [ready, setReady] = useState(false), [fallback, setFallback] = useState(false), [reduced, setReduced] = useState(false);
  const muteRef = useRef(true);
  useEffect(() => {
    const el = host.current, canvas = overlay.current;
    if (!el || !canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches; setReduced(reduce);
    const low = reduce || (navigator.hardwareConcurrency || 4) <= 4;
    let scene: ReturnType<typeof createCinematicScene> | null = null;
    try { scene = createCinematicScene(el, low); } catch { setFallback(true); }
    const logo = new Image(), symbol = new Image(); logo.src = fanLogo.url; symbol.src = fanSymbol.url;
    Promise.all([logo.decode(), symbol.decode()]).then(() => setReady(true)).catch(() => setFallback(true));
    const css = getComputedStyle(el); const red = css.getPropertyValue('--cine-energy').trim(), light = css.getPropertyValue('--cine-light').trim(), dark = css.getPropertyValue('--cine-black').trim();
    let frame = 0, last = performance.now(), reported = 0;
    const drawSymbol = (x: number, y: number, size: number, pin: number, alpha = 1) => {
      ctx.save(); ctx.globalAlpha = alpha; ctx.beginPath(); ctx.rect(x - size / 2, y - size / 2, size, size * (1 + (390 / 243 - 1) * pin)); ctx.clip(); ctx.drawImage(symbol, x - size / 2, y - size / 2, size, size * 390 / 243); ctx.restore();
    };
    const draw = (now: number) => {
      const c = clock.current; const delta = (now - last) / 1000; last = now;
      if (c.playing) { c.time = Math.min(INTRO_DURATION, c.time + delta); if (c.time === INTRO_DURATION) { c.playing = false; setPlaying(false); } }
      const t = c.time;
      if (now - reported > 80) { setTime(t); reported = now; }
      const w = el.clientWidth, h = el.clientHeight;
      if (canvas.width !== Math.round(w * 1.5) || canvas.height !== Math.round(h * 1.5)) { canvas.width = Math.round(w * 1.5); canvas.height = Math.round(h * 1.5); }
      ctx.setTransform(1.5, 0, 0, 1.5, 0, 0); ctx.clearRect(0, 0, w, h);
      if (reduce) { ctx.fillStyle = dark; ctx.fillRect(0, 0, w, h); if (logo.complete && logo.naturalWidth) ctx.drawImage(logo, w * .1, h * .43, w * .8, w * .8 * 503 / 1920); }
      else {
        scene?.draw(t);
        if (!scene && t < 5.5) {
          ctx.fillStyle = dark; ctx.fillRect(0, 0, w, h);
          if (t < 3.5) { const r = Math.min(w * .35, h * .4); ctx.save(); ctx.translate(w / 2, h * .55); ctx.fillStyle = css.getPropertyValue('--cine-atmosphere'); ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = light; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.ellipse(Math.sin(t * .15 + i) * r, 0, Math.abs(Math.cos(t * .15 + i)) * r * .3, r * .95, 0, 0, Math.PI * 2); ctx.stroke(); } ctx.strokeStyle = red; for (let i = 0; i < 6; i++) { const p = progress(t, 1.5 + i * .16, 2.2 + i * .16); ctx.beginPath(); ctx.ellipse(0, i * 12 - 30, r * .9, r * .4, i * .5, 0, p * Math.PI); ctx.stroke(); } ctx.restore(); }
          else { for (let i = 0; i < 100; i++) { const x = (i % 20) / 20 * w, y = h * .45 + Math.floor(i / 20) * h * .08; ctx.strokeStyle = i % 3 ? light : red; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.moveTo(x, y + 7); ctx.lineTo(x, y + 20); ctx.moveTo(x, y + 10); ctx.lineTo(x - 8, y - Math.sin(t * 8 + i) * 12); ctx.moveTo(x, y + 10); ctx.lineTo(x + 8, y - Math.cos(t * 8 + i) * 12); ctx.stroke(); } }
        }
        // Light bridges connect the physical camera dive and crowd convergence.
        const flash = Math.max(0, 1 - Math.abs(t - 3.5) / .18);
        if (flash > 0) { ctx.globalAlpha = flash * .85; ctx.fillStyle = light; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; }
        const blackout = t < .5 ? 1 - smooth(t / .5) : t > 5.05 ? smooth(progress(t, 5.05, 5.5)) : 0;
        if (blackout > 0) { ctx.fillStyle = dark; ctx.globalAlpha = blackout; ctx.fillRect(0, 0, w, h); ctx.globalAlpha = 1; }
        if (t > 5.2 && t < 5.6) { const p = progress(t, 5.2, 5.6); ctx.fillStyle = red; ctx.shadowColor = red; ctx.shadowBlur = 30; ctx.beginPath(); ctx.arc(w / 2, h / 2, 2 + (1 - p) * 30, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0; }
        if (t >= 5.5 && t < 7.65 && symbol.complete && symbol.naturalWidth) {
          const p = progress(t, 5.5, 7.3); const angle = p * p * Math.PI * 48;
          const radius = Math.min(w * .24, h * .23) * smooth(progress(p, 0, .23)) * (1 - smooth(progress(p, .82, 1)));
          const size = (18 + smooth(progress(p, 0, .4)) * Math.min(w * .09, 68)) * (1 - .3 * smooth(progress(p, .8, 1)));
          const length = Math.floor(8 + p * 65);
          for (let i = length; i >= 0; i--) { const a = angle - i * (.018 + p * .035); const alpha = (i === 0 ? 1 : .13 * (1 - i / length)) * (1 - smooth(progress(p, .7, .82))); ctx.shadowColor = red; ctx.shadowBlur = i === 0 ? 12 : 7; drawSymbol(w / 2 + Math.cos(a) * radius, h / 2 + Math.sin(a) * radius, size, 0, alpha); }
          ctx.shadowBlur = 0;
          const lock = smooth(progress(p, .63, .79)) * (1 - smooth(progress(p, .89, 1)));
          if (lock) { ctx.save(); ctx.globalAlpha = lock; ctx.shadowColor = red; ctx.shadowBlur = 26; ctx.strokeStyle = red; ctx.lineWidth = size * .28; ctx.beginPath(); ctx.arc(w / 2, h / 2, radius, 0, Math.PI * 2); ctx.stroke(); ctx.strokeStyle = light; ctx.lineWidth = 2; ctx.globalAlpha = lock * .8; ctx.stroke(); ctx.restore(); }
        }
        if (t >= 7.3 && logo.complete && logo.naturalWidth && symbol.complete) {
          const lw = Math.min(w * .8, 760), lh = lw * 503 / 1920, x = (w - lw) / 2, y = h * .44 - lh / 2;
          const land = smooth(progress(t, 7.3, 7.95));
          const sx = x + lw * (804 + 243 / 2) / 1920, sy = y + lw * (58 + 243 / 2) / 1920;
          if (t < 8.05) { ctx.save(); ctx.globalAlpha = land; ctx.beginPath(); ctx.rect(x, y, lw * 804 / 1920, lh); ctx.rect(x + lw * 1047 / 1920, y, lw * (1920 - 1047) / 1920, lh); ctx.clip(); ctx.drawImage(logo, x, y, lw, lh); ctx.restore(); drawSymbol(w / 2 + (sx - w / 2) * land, h / 2 + (sy - h / 2) * land - Math.sin(land * Math.PI) * 30, lw * 243 / 1920, smooth(progress(t, 7.55, 7.95))); }
          else ctx.drawImage(logo, x, y, lw, lh);
          const impact = progress(t, 7.95, 8.4); if (impact > 0 && impact < 1) { ctx.save(); ctx.globalAlpha = (1 - impact) * .5; ctx.strokeStyle = red; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(sx, sy, 20 + impact * 100, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
          if (t >= 8.3) {
            const welcome = smooth(progress(t, 8.3, 9.15)), tw = Math.min(w * .58, 450), tx = (w - tw) / 2, ty = y + lh + 42;
            ctx.font = `400 ${Math.min(w * .035, 26)}px "Work Sans", sans-serif`; ctx.textAlign = 'center';
            ctx.save(); ctx.beginPath(); const edge = tx + tw * welcome;
            ctx.moveTo(tx - 15, ty - 35); ctx.lineTo(edge, ty - 35); for (let j = 0; j <= 12; j++) ctx.lineTo(edge + Math.sin(j * .6 + t * 8) * 4 * (1 - welcome), ty - 35 + j * 5); ctx.lineTo(tx - 15, ty + 25); ctx.closePath(); ctx.clip(); ctx.fillStyle = light; ctx.fillText('W E L C O M E', w / 2, ty); ctx.restore();
            if (welcome < 1) { ctx.strokeStyle = red; ctx.shadowColor = red; ctx.shadowBlur = 15; ctx.lineWidth = 1.5; ctx.beginPath(); for (let i = 0; i <= 100; i++) { const px = tx + tw * i / 100, py = ty + 14 + Math.sin(i / 15 + t * 3) * 7; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); } ctx.stroke(); ctx.shadowBlur = 0; }
          }
        }
      }
      if (audio.current) { const level = !muteRef.current && c.playing ? smooth(progress(t, 3.2, 4.6)) * (1 - smooth(progress(t, 5.1, 8.1))) * .18 : 0; audio.current.gain.gain.setTargetAtTime(level, audio.current.context.currentTime, .07); }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); scene?.dispose(); void audio.current?.context.close(); audio.current = null; };
  }, []);
  const play = (restart = false) => { if (restart || clock.current.time >= INTRO_DURATION) clock.current.time = 0; clock.current.playing = true; setPlaying(true); };
  const toggleSound = async () => {
    if (!audio.current) {
      try { const context = new AudioContext(), gain = context.createGain(), filter = context.createBiquadFilter(); const buffer = context.createBuffer(1, context.sampleRate * 4, context.sampleRate), data = buffer.getChannelData(0); for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (.6 + .4 * Math.sin(i / context.sampleRate * 21)); const source = context.createBufferSource(); source.buffer = buffer; source.loop = true; filter.type = 'bandpass'; filter.frequency.value = 850; filter.Q.value = .4; gain.gain.value = 0; source.connect(filter).connect(gain).connect(context.destination); source.start(); audio.current = { context, gain }; } catch { return; }
    }
    await audio.current.context.resume(); muteRef.current = !muteRef.current; setMuted(muteRef.current);
  };
  const skip = () => { clock.current.time = INTRO_DURATION; clock.current.playing = false; setTime(INTRO_DURATION); setPlaying(false); };
  return <main className="cine-preview">
    <div ref={host} className="cine-scene" aria-label="FanCircle cinematic animation"><canvas ref={overlay} className="cine-overlay" /></div>
    <header className="cine-header"><Button asChild variant="ghost" size="icon" title="Back to FanCircle"><Link to="/feed"><ArrowLeft /></Link></Button><span>FANCIRCLE <span className="cine-label">CINEMATIC PREVIEW</span></span></header>
    <footer className="cine-footer">
      <div className="cine-caption"><span>{beats[introBeat(time)]}</span><span>{fallback ? 'Lightweight preview' : reduced ? 'Reduced motion' : '3D motion preview'} · {time.toFixed(1)} / {INTRO_DURATION.toFixed(1)}s</span></div>
      <input aria-label="Preview timeline" className="cine-scrubber" type="range" min="0" max={INTRO_DURATION} step="0.01" value={time} onChange={e => { clock.current.time = Number(e.target.value); setTime(Number(e.target.value)); }} />
      <div className="cine-controls"><Button variant="ghost" size="icon" disabled={!ready} title={playing ? 'Pause' : 'Play'} aria-label={playing ? 'Pause' : 'Play'} onClick={() => { if (playing) { clock.current.playing = false; setPlaying(false); } else play(); }}>{playing ? <Pause /> : <Play />}</Button><Button variant="ghost" size="icon" disabled={!ready} title="Replay" aria-label="Replay" onClick={() => play(true)}><RotateCcw /></Button><Button variant="ghost" size="icon" title={muted ? 'Unmute' : 'Mute'} aria-label={muted ? 'Unmute' : 'Mute'} onClick={() => void toggleSound()}>{muted ? <VolumeX /> : <Volume2 />}</Button><Button variant="ghost" size="icon" title="Skip" aria-label="Skip" onClick={skip}><SkipForward /></Button>{time >= INTRO_DURATION && <Button asChild className="cine-enter"><Link to="/feed">Enter FanCircle</Link></Button>}</div>
      <p className="cine-note">Sound preview uses a synthesized crowd texture. Original launch intros are unchanged.</p>
    </footer>
  </main>;
}
