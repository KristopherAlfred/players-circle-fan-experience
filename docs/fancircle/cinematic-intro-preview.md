# FanCircle final video splash — mobile review

Preview: `/brand-intro-preview`. The final user-supplied Krea MP4 replaces the generated scene on this preview page only. Default FanCircle entry and PlayersCircle intros are not replaced until owner approval. No backend, authentication, migration, application data or publishing changes.

## Original media
- Project pointer: `src/assets/cinematic-intro/fancircle-final-intro.mp4.asset.json`.
- Original H.264/AAC MP4, 720×1280, 9.056 seconds, 9,894,170 bytes; no transcoding, cropping, overlays, additional text, audio changes or generated animation.
- Source and served asset SHA-256 both equal `9afa41c6e9b231dc6b3521c092d82a1e711a5e8e177cc17f43e5ddedcf78ff22`.

## Behavior
- Full-screen pure black, centered original video with `object-fit: contain`, muted inline autoplay and `preload="auto"`.
- Only added control is subtle Skip Intro; playback ending or skip goes directly to `/feed` without the old FanCircle animation.
- Session-only guard is claimed on first playback attempt. Re-entering the preview, refreshing it or switching tabs does not replay it. A fresh browser session can view it again. When browser session storage is unavailable, an in-memory guard protects same-page navigation.
- Reduced-motion preference bypasses playback. Load errors and autoplay rejection bypass immediately; initial loading is bounded to six seconds, stalled progress to five seconds.
- The generated preview components remain unused; the final route imports only the actual video splash.

## Verification
- Chromium mobile at exactly 372×760: original 720×1280 video decodes and plays muted/inline, aspect ratio preserved, automatic feed entry works, Discover navigation does not replay.
- Fresh contexts verified Skip Intro, reduced motion and an aborted MP4 request each enter the feed; no page errors observed.
- Eight video-behavior tests plus five existing brand/routing tests pass. Real iPhone Safari performance remains for owner review.

Activation for all FanCircle users is intentionally withheld pending mobile-preview approval.