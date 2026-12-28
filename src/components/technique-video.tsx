import { useState } from "react";
import { ExternalLink, Play } from "lucide-react";

import { useT } from "@/lib/i18n";
import { youtubeEmbedUrl, youtubeThumbUrl, youtubeWatchUrl, type Video } from "@/lib/program";

/** Thumbnail until tapped, so YouTube's player only loads when someone wants to watch. */
export function TechniqueVideo({ video, name }: { video: Video; name: string }) {
  const [playing, setPlaying] = useState(false);
  const t = useT();
  return (
    <div className="relative aspect-video bg-muted">
      {playing ? (
        <iframe
          src={youtubeEmbedUrl(video)}
          title={t("{name} video by {channel}", { name, channel: video.channel })}
          className="absolute inset-0 size-full"
          allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          className="group absolute inset-0 size-full"
          aria-label={t("Play {name} video by {channel}", { name, channel: video.channel })}
        >
          <img
            src={video.still ?? youtubeThumbUrl(video.videoId)}
            alt=""
            loading="lazy"
            className="size-full object-cover opacity-80 transition-opacity group-hover:opacity-100"
          />
          <span className="absolute inset-0 flex items-center justify-center">
            <span className="flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg">
              <Play className="size-6 translate-x-0.5" />
            </span>
          </span>
        </button>
      )}
    </div>
  );
}

export function VideoLink({ video }: { video: Video }) {
  const t = useT();
  return (
    <a
      href={youtubeWatchUrl(video)}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 underline underline-offset-4"
    >
      {video.channel}: {video.title} {video.spoken === "de" && t("(German)")} <ExternalLink className="size-3.5 shrink-0" />
    </a>
  );
}
