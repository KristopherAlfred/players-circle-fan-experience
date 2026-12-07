import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { fanCircleHead } from '@/lib/fancircle/metadata';
import { VideoIntroSplash } from '@/components/fancircle/cinematic/VideoIntroSplash';

function FinalIntroPreview() {
  const navigate = useNavigate();
  return <VideoIntroSplash onComplete={() => { void navigate({ to: '/feed', replace: true }); }} />;
}

export const Route = createFileRoute('/brand-intro-preview')({
  head: () => fanCircleHead('Official Intro Preview', 'Preview the final official FanCircle cinematic video opening.'),
  component: FinalIntroPreview,
});
