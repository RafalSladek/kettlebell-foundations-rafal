import { useEffect, useState } from "react";
import { ExternalLink, Pause, Play } from "lucide-react";

import { ExerciseVideo } from "@/components/exercise-video";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useT } from "@/lib/i18n";
import { NHS_WARMUP_SOURCE, NHS_WARMUP_VIDEO, WARMUP_STEPS } from "@/lib/program";

function clock(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function WarmupCard({
  done,
  onToggle,
}: {
  done: string[];
  onToggle: (id: string, checked: boolean) => void;
}) {
  const t = useT();
  const [timer, setTimer] = useState<{ id: string; endsAt: number } | null>(null);
  const [now, setNow] = useState(0);
  const [finished, setFinished] = useState<string | null>(null);

  useEffect(() => {
    if (!timer) return;
    const tick = () => {
      const current = Date.now();
      setNow(current);
      if (current >= timer.endsAt) {
        setFinished(timer.id);
        setTimer(null);
      }
    };
    tick();
    const handle = setInterval(tick, 250);
    return () => clearInterval(handle);
  }, [timer]);

  const completed = WARMUP_STEPS.filter((s) => done.includes(s.id)).length;

  return (
    <section className="rounded-xl border bg-card p-5" aria-labelledby="warmup-heading">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="warmup-heading" className="text-lg font-bold">
          {t("Warm-up")}
        </h2>
        <p className="text-sm tabular-nums text-muted-foreground">
          {t("{done} of {total} done · about 8 min", { done: completed, total: WARMUP_STEPS.length })}
        </p>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">
        {t("Tick what you actually did. The timers are optional and you can start the workout whenever you're ready.")}
      </p>

      <ul className="mt-4 divide-y">
        {WARMUP_STEPS.map((step) => {
          const running = timer?.id === step.id;
          const remaining = running ? (timer.endsAt - now) / 1000 : step.seconds;
          const checkboxId = `warmup-${step.id}`;
          return (
            <li key={step.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3 py-3">
              <Checkbox
                id={checkboxId}
                className="mt-0.5 size-5"
                checked={done.includes(step.id)}
                onCheckedChange={(value) => onToggle(step.id, value === true)}
              />
              <label htmlFor={checkboxId} className="min-w-0 cursor-pointer">
                <span className="block text-sm font-medium">{t(step.title)}</span>
                <span className="block text-sm text-muted-foreground">{t(step.detail)}</span>
                {finished === step.id && !running && (
                  <span className="mt-1 block text-sm text-primary">{t("Time's up. Tick it if you did it.")}</span>
                )}
              </label>
              <Button
                type="button"
                variant={running ? "secondary" : "outline"}
                size="sm"
                className="h-9 w-20 shrink-0 tabular-nums"
                aria-label={running ? t("Stop timer for {name}", { name: t(step.title) }) : t("Start {time} timer for {name}", { time: clock(step.seconds), name: t(step.title) })}
                onClick={() => {
                  setFinished(null);
                  setTimer(running ? null : { id: step.id, endsAt: Date.now() + step.seconds * 1000 });
                }}
              >
                {running ? <Pause /> : <Play />}
                {clock(remaining)}
              </Button>
              {step.video && (
                <div className="col-span-2 col-start-2">
                  <ExerciseVideo video={step.video} name={t(step.title)} />
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-4 space-y-2 border-t pt-4 text-sm text-muted-foreground">
        <p>
          {t("Shoulder-friendly: keep arm movements small and below any painful range, and skip anything that hurts. Stop a movement that causes pain and use a bodyweight or light band alternative. This is general exercise guidance, not a medical diagnosis; ask a health professional about persistent pain.")}
        </p>
        <p className="flex flex-wrap gap-x-5 gap-y-1">
          <a href={NHS_WARMUP_VIDEO} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-foreground underline underline-offset-4">
            {t("NHS warm-up video")} <ExternalLink className="size-3.5" />
          </a>
          <a href={NHS_WARMUP_SOURCE} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-foreground underline underline-offset-4">
            {t("NHS: how to warm up")} <ExternalLink className="size-3.5" />
          </a>
        </p>
      </div>
    </section>
  );
}
