import YouTube, { type YouTubeEvent } from "react-youtube";
import { useEffect, useRef } from "react";
export function MyronEpisodePlayer({
  videoId,
  start,
  onProgress,
}: {
  videoId: string;
  start: number;
  onProgress: (seconds: number) => void;
}) {
  const player = useRef<YouTubeEvent["target"] | null>(null);
  const playing = useRef(false);
  const callback = useRef(onProgress);
  callback.current = onProgress;
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (playing.current && player.current)
        callback.current(Math.floor(player.current.getCurrentTime()));
    }, 10000);
    return () => window.clearInterval(timer);
  }, []);
  return (
    <YouTube
      videoId={videoId}
      opts={{
        width: "100%",
        height: "100%",
        playerVars: { autoplay: 1, start: Math.max(0, Math.floor(start)), playsinline: 1 },
      }}
      iframeClassName="mr-youtube-frame"
      className="mr-youtube"
      onReady={(e) => {
        player.current = e.target;
      }}
      onStateChange={(e) => {
        playing.current = e.data === 1;
        if ((e.data === 0 || e.data === 2) && player.current)
          callback.current(Math.floor(player.current.getCurrentTime()));
      }}
      onError={() => {
        playing.current = false;
      }}
    />
  );
}
