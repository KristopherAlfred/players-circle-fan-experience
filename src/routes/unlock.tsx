import { createFileRoute } from '@tanstack/react-router';
import { useServerFn } from '@tanstack/react-start';
import { useEffect, useState, type FormEvent } from 'react';
import { warmIntroVideo } from '@/lib/fancircle/introVideoPlayer';
import introVideoAsset from '@/assets/cinematic-intro/fancircle-final-intro.mp4.asset.json';
import { ArrowRight, Eye, EyeOff, LockKeyhole, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { unlockSite } from '@/lib/site-gate.functions';
import { fanCircleHead } from '@/lib/fancircle/metadata';
import logo from '@/assets/fancircle/fancircle-logo-white.png.asset.json';

export const Route = createFileRoute('/unlock')({
  head: () => fanCircleHead('Private access', 'Enter the shared password to visit FanCircle by PlayersTV.'),
  component: UnlockPage,
});

function UnlockPage() {
  const unlock = useServerFn(unlockSite);
  // Visitors type the password here, which gives the intro a head start on slow phone connections.
  useEffect(() => { warmIntroVideo(introVideoAsset.url); }, []);
  const [visible, setVisible] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const password = String(new FormData(event.currentTarget).get('password') ?? '');
    setPending(true);
    setError('');
    try {
      const result = await unlock({ data: { password } });
      if (result.ok) { window.location.assign('/'); return; }
      setError('Incorrect password. Please try again.');
    } catch {
      setError('Unable to enter right now. Please try again.');
    }
    setPending(false);
  }
  return <main className="fc-site-gate">
    <section className="fc-site-gate-content">
      <img src={logo.url} alt="FanCircle" className="fc-site-gate-logo" />
      <p className="fc-site-gate-byline">BY PLAYERSTV</p>
      <div className="fc-site-gate-lock"><LockKeyhole size={22} /></div>
      <h1>You're invited.</h1>
      <p className="fc-site-gate-caption">Enter your password to step inside.</p>
      <form onSubmit={submit}>
        <label htmlFor="site-password">Password</label>
        <div className="fc-site-gate-field">
          <Input id="site-password" name="password" type={visible ? 'text' : 'password'} autoComplete="current-password" maxLength={512} required disabled={pending} aria-describedby={error ? 'gate-error' : undefined} onChange={() => setError('')} />
          <Button type="button" variant="ghost" size="icon" aria-label={visible ? 'Hide password' : 'Show password'} title={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible(value => !value)}>{visible ? <EyeOff /> : <Eye />}</Button>
        </div>
        <div className="fc-site-gate-error" aria-live="polite"><span id="gate-error">{error}</span></div>
        <Button type="submit" className="fc-site-gate-enter" disabled={pending}>{pending ? <><LoaderCircle className="animate-spin" />Entering…</> : <>Enter FanCircle<ArrowRight /></>}</Button>
      </form>
      <p className="fc-site-gate-footer">THE FANS. THE GAME. THE CONNECTION.</p>
    </section>
  </main>;
}