import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { fanCircleHead } from '@/lib/fancircle/metadata';
import { VideoIntroSplash } from '@/components/fancircle/cinematic/VideoIntroSplash';

function FinalIntroPreview() {
  const navigate = useNavigate();
  return <div className="fc-device-stage"><div className="fan-iphone-frame fc-device-frame"><div className="fan-iphone-screen fc-device-screen"><div className="fan-iphone-island fc-device-island" aria-hidden="true" /><VideoIntroSplash onComplete={() => { void navigate({ to: '/feed', replace: true }); }} /><div className="fan-iphone-home-indicator fc-device-indicator" aria-hidden="true" /></div></div></div>;
}

export const Route = createFileRoute('/brand-intro-preview')({
  head: () => fanCircleHead('Official Intro Preview', 'Preview the final official FanCircle cinematic video opening.'),
  component: FinalIntroPreview,
});
