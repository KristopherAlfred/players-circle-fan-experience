import { lazy, Suspense } from 'react';
import { ClientOnly, createFileRoute } from '@tanstack/react-router';
import { fanCircleHead } from '@/lib/fancircle/metadata';
const CinematicIntroPreview = lazy(() => import('@/components/fancircle/cinematic/CinematicIntroPreview'));
export const Route = createFileRoute('/brand-intro-preview')({
  head: () => fanCircleHead('Cinematic Intro Preview', 'Preview the continuous FanCircle Earth-to-stadium cinematic opening and official logo reveal.'),
  component: () => <ClientOnly fallback={<div className="cine-loading" />}><Suspense fallback={<div className="cine-loading" />}><CinematicIntroPreview /></Suspense></ClientOnly>,
});
