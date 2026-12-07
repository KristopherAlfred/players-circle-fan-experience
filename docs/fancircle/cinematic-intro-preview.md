# FanCircle cinematic intro — review draft

Preview: `/brand-intro-preview`. Existing four-second FanCircle and PlayersCircle entry intros are unchanged. No backend, authentication, migration, data, or publishing changes.

Seven phases total 9.3 seconds: Earth rise (1.5), traveling global connections (1.5), stadium entry (1.5), cheering crowd (1), accelerating official C (1.8), pin/logo lock (1), liquid welcome (1).

The planet and stadium are actual Three.js scenes, not reference-image slides. Earth uses Three.js example Earth surface/city-light textures stored through Lovable Assets. The uploaded images guide composition only. The official logo and extracted official red symbol remain the source artwork.

Play, pause, replay, timeline seeking, mute, skip, and Enter FanCircle are available. Playback starts only from Play; sound starts only after Unmute. All scene and sound envelopes use one elapsed-time clock. The preview holds at completion; entry is explicitly user-controlled for review.

## Qualifications
- The stadium crowd is stylized instanced 3D silhouettes, not photoreal footage; this is a motion review draft, not the final entertainment-brand opening.
- Sound is a synthesized filtered crowd-like texture, not an actual recorded crowd roar.
- Welcome uses a moving liquid clipping edge, not a full fluid simulation.
- Reduced motion shows the untouched official logo. Low-core devices use reduced geometry/render resolution; WebGL failure uses a procedural 2D moving fallback.
- Browser checks cover desktop 877×780 and mobile 390×844, seeking all key scenes, pause/replay/mute/skip, entry to /feed, and reduced motion. Hardware-specific smoothness on real phones still requires review.
- Eight focused timeline/existing-intro tests pass.

No automatic rollout before approval.