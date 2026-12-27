import { useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink, Play } from "lucide-react";
import { toast } from "sonner";

import { RouteError, RouteNotFound, RoutePending } from "@/components/route-states";
import { Checkbox } from "@/components/ui/checkbox";
import { reviewsQuery, saveSettings, setReviewed, settingsQuery } from "@/lib/diary-queries";
import {
  EXERCISES,
  TUTORIALS,
  exerciseName,
  youtubeEmbedUrl,
  youtubeThumbUrl,
  youtubeWatchUrl,
  type Tutorial,
} from "@/lib/program";

export const Route = createFileRoute("/_authenticated/exercises")({
  head: () => ({
    meta: [
      { title: "Exercises — Kettlebell Foundations" },
      { name: "description", content: "Technique videos, beginner cues and common mistakes for each kettlebell exercise." },
      { property: "og:title", content: "Exercises — Kettlebell Foundations" },
      { property: "og:description", content: "Technique videos, beginner cues and common mistakes for each kettlebell exercise." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(reviewsQuery),
      context.queryClient.ensureQueryData(settingsQuery),
    ]);
  },
  pendingComponent: RoutePending,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: ExercisesPage,
});

function ExercisesPage() {
  const queryClient = useQueryClient();
  const { data: reviewed } = useSuspenseQuery(reviewsQuery);
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const [saving, setSaving] = useState<string | null>(null);

  async function toggleReviewed(key: string, checked: boolean) {
    setSaving(key);
    try {
      await setReviewed(key, checked);
      queryClient.setQueryData(reviewsQuery.queryKey, (list) =>
        checked ? [...new Set([...(list ?? []), key])] : (list ?? []).filter((k) => k !== key),
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save. Try again.");
    } finally {
      setSaving(null);
    }
  }

  async function toggleSwingReady(checked: boolean) {
    setSaving("swing-ready");
    try {
      const next = { ...settings, swingReady: checked };
      await saveSettings(next);
      queryClient.setQueryData(settingsQuery.queryKey, next);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't save. Try again.");
    } finally {
      setSaving(null);
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold sm:text-3xl">Exercises</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {reviewed.filter((k) => TUTORIALS.some((t) => t.key === k)).length} of {TUTORIALS.length} technique videos marked as reviewed
        </p>
      </header>

      <p className="rounded-xl border bg-card p-5 text-sm text-muted-foreground">
        Stop any movement that causes pain and use the bodyweight or light band alternative listed for it.
        This beginner routine has no heavy overhead presses, no forced end ranges and no fast swings.
        The notes here are general exercise guidance, not a medical diagnosis.
      </p>

      <div className="grid gap-6 lg:grid-cols-2">
        {TUTORIALS.map((tutorial) => (
          <TutorialCard
            key={tutorial.key}
            tutorial={tutorial}
            reviewed={reviewed.includes(tutorial.key)}
            saving={saving}
            swingReady={settings.swingReady}
            onReviewed={toggleReviewed}
            onSwingReady={toggleSwingReady}
          />
        ))}
      </div>
    </div>
  );
}

function TutorialCard({
  tutorial,
  reviewed,
  saving,
  swingReady,
  onReviewed,
  onSwingReady,
}: {
  tutorial: Tutorial;
  reviewed: boolean;
  saving: string | null;
  swingReady: boolean;
  onReviewed: (key: string, checked: boolean) => void;
  onSwingReady: (checked: boolean) => void;
}) {
  const [playing, setPlaying] = useState(false);
  const def = EXERCISES[tutorial.key];
  const name = tutorial.key === "swing" ? "Two-hand swing" : exerciseName(tutorial.key);
  const reviewId = `reviewed-${tutorial.key}`;

  return (
    <article className="flex flex-col overflow-hidden rounded-xl border bg-card">
      <div className="relative aspect-video bg-muted">
        {playing ? (
          <iframe
            src={youtubeEmbedUrl(tutorial.videoId)}
            title={`${name} tutorial by ${tutorial.channel}`}
            className="absolute inset-0 size-full"
            allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        ) : (
          <button type="button" onClick={() => setPlaying(true)} className="group absolute inset-0 size-full" aria-label={`Play ${name} tutorial by ${tutorial.channel}`}>
            <img src={youtubeThumbUrl(tutorial.videoId)} alt="" loading="lazy" className="size-full object-cover opacity-80 transition-opacity group-hover:opacity-100" />
            <span className="absolute inset-0 flex items-center justify-center">
              <span className="flex size-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg">
                <Play className="size-6 translate-x-0.5" />
              </span>
            </span>
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-4 p-5">
        <div>
          <h2 className="text-lg font-bold">{name}</h2>
          <p className="text-sm text-muted-foreground">
            {def?.region}
            {tutorial.optional ? " · optional, not part of the baseline" : ""}
          </p>
          <p className="mt-2 text-sm">
            <a href={youtubeWatchUrl(tutorial.videoId)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline underline-offset-4">
              {tutorial.channel}: {tutorial.videoTitle} <ExternalLink className="size-3.5 shrink-0" />
            </a>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            The video plays through YouTube's privacy-enhanced player. If it doesn't load, use the link to open it on YouTube.
          </p>
        </div>

        {tutorial.optional && (
          <div className="rounded-lg border border-warning/40 bg-warning/10 p-4 text-sm">
            <p>
              Technique first. The swing is not in Workout A or B. Only practise it once your deadlift hinge is
              reliable and a qualified person has watched your swing. Keep it slow and controlled; no fast swings.
            </p>
            <div className="mt-3 flex items-start gap-3">
              <Checkbox id="swing-ready" className="mt-0.5 size-5" checked={swingReady} disabled={saving === "swing-ready"} onCheckedChange={(value) => onSwingReady(value === true)} />
              <label htmlFor="swing-ready" className="cursor-pointer">
                I have a reliable hip hinge and my swing technique has been supervised. Let me add optional swing practice to a workout.
              </label>
            </div>
          </div>
        )}

        <div>
          <h3 className="text-sm font-semibold">Beginner cues</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {tutorial.cues.map((cue) => (
              <li key={cue}>{cue}</li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold">Common mistakes</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {tutorial.mistakes.map((mistake) => (
              <li key={mistake}>{mistake}</li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold">Starting weight (a suggestion, not a target)</h3>
          <p className="mt-2 text-sm text-muted-foreground">{tutorial.startWeight}</p>
        </div>

        {def && def.alternatives.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold">If it hurts or feels too much</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              {def.alternatives.map((key) => exerciseName(key)).join(" · ")}
            </p>
          </div>
        )}

        <div className="mt-auto flex items-center gap-3 border-t pt-4">
          <Checkbox id={reviewId} className="size-5" checked={reviewed} disabled={saving === tutorial.key} onCheckedChange={(value) => onReviewed(tutorial.key, value === true)} />
          <label htmlFor={reviewId} className="cursor-pointer text-sm font-medium">
            I've watched and reviewed this technique video
          </label>
        </div>
      </div>
    </article>
  );
}
