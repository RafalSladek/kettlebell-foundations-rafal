import { useState } from "react";
import { Video as VideoIcon } from "lucide-react";

import { TechniqueVideo, VideoLink } from "@/components/technique-video";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { TUTORIALS, type Video } from "@/lib/program";

/** "Watch technique" toggle shown inside a workout: video plus cues, without leaving the screen. */
export function ExerciseVideo({
  video,
  name,
  exerciseKey,
}: {
  video: Video | undefined;
  name: string;
  exerciseKey?: string;
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const tutorial = TUTORIALS.find((t) => t.key === exerciseKey);
  if (!video) return null;

  return (
    <div className="mt-2">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        className="h-9 px-2"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <VideoIcon /> {open ? t("Hide technique") : t("Watch technique")}
      </Button>
      {open && (
        <div className="mt-2 space-y-3 text-sm">
          <TechniqueVideo video={video} name={name} />
          <VideoLink video={video} />
          {tutorial && (
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                { heading: "Beginner cues", items: tutorial.cues },
                { heading: "Common mistakes", items: tutorial.mistakes },
              ].map((list) => (
                <div key={list.heading}>
                  <h3 className="font-semibold">{t(list.heading)}</h3>
                  <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground">
                    {list.items.map((item) => (
                      <li key={item}>{t(item)}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
