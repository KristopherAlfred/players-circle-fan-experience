# FanCircle final video splash — automatic opening

The landing at `/` appears first without consuming the intro session. Clicking Enter FanCircle opens `/feed` with the final user-supplied Krea MP4 playing once per session before revealing the feed. Direct entry to the feed also plays it in a fresh session. `/brand-intro-preview` remains an optional direct entry to the same video. Player Circle's intro remains independent. No backend, authentication, migration, application data or publishing changes.

## Original media
- Project pointer: `src/assets/cinematic-intro/fancircle-final-intro.mp4.asset.json`.
- Original H.264/AAC MP4, 720×1280, 9.056 seconds, 9,894,170 bytes; no transcoding, cropping, overlays, additional text, audio changes or generated animation.
- Source and served asset SHA-256 both equal `9afa41c6e9b231dc6b3521c092d82a1e711a5e8e177cc17f43e5ddedcf78ff22`.

## Behavior
- Full-screen pure black, centered original video with `object-fit: contain`, muted inline autoplay and `preload="auto"`.
- Only added control is subtle Skip Intro; playback ending or skip reveals the already-loaded FanCircle page. The optional direct preview enters `/feed`.
- Session-only guard is claimed when playback starts or is skipped/bypassed, not during a navigation remount before playback. Re-entering the preview, refreshing it or switching tabs does not replay it. A fresh browser session can view it again. When browser session storage is unavailable, an in-memory guard protects same-page navigation.
- Reduced-motion preference bypasses playback. Load errors and autoplay rejection bypass immediately; initial loading is bounded to six seconds, stalled progress to five seconds.
- FanCircle's generated opening and globe preview are removed from its opening flow; obsolete Three.js scene/timeline components and the globe button were deleted.

## Verification
- Chromium mobile at exactly 372×760: original 720×1280 video decodes and plays muted/inline, aspect ratio preserved, automatic feed entry works, Discover navigation does not replay.
- Fresh contexts verified Skip Intro, reduced motion and an aborted MP4 request each enter the feed; no page errors observed.
- Automatic opening verified at both `/` and `/feed` in fresh 372×760 sessions: supplied video plays at original dimensions with contain sizing; completion, tab navigation and refresh do not replay. Reduced motion and aborted-video paths expose the normal app; no page errors observed.
- Ten video/opening tests plus five existing brand/routing tests pass. Real iPhone Safari performance remains for owner review.

Automatic opening is enabled in source following the owner's explicit request. The app was not published.