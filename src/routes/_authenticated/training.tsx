import { useState } from "react";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";

import { RouteError, RouteNotFound, RoutePending } from "@/components/route-states";
import { SessionEditor } from "@/components/session-editor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  buildDraftExercises,
  computeStats,
  countedSessions,
  formatDate,
  isDateStr,
  nextWorkoutType,
  sessionTotals,
  todayStr,
} from "@/lib/diary";
import { createDraft, sessionsQuery, settingsQuery, upsertInList } from "@/lib/diary-queries";
import { t as translateNow, useT } from "@/lib/i18n";
import { EQUIPMENT, EXERCISES, INITIAL_SETS, WEEKLY_GOAL, WORKOUTS, targetLabel, type WorkoutType } from "@/lib/program";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/training")({
  head: () => ({
    meta: [
      { title: `${translateNow("Training")} — Kettlebell Foundations` },
      { name: "description", content: "Log today's kettlebell workout set by set." },
      { property: "og:title", content: "Training — Kettlebell Foundations" },
      { property: "og:description", content: "Log today's kettlebell workout set by set." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(sessionsQuery),
      context.queryClient.ensureQueryData(settingsQuery),
    ]);
  },
  pendingComponent: RoutePending,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: TrainingPage,
});

function TrainingPage() {
  const t = useT();
  const queryClient = useQueryClient();
  const { data: sessions } = useSuspenseQuery(sessionsQuery);
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const draft = sessions.find((s) => s.status === "draft");
  const suggested = nextWorkoutType(sessions);
  const [choice, setChoice] = useState<WorkoutType | null>(null);
  const [date, setDate] = useState(() => todayStr());
  const [starting, setStarting] = useState(false);
  const type = choice ?? suggested;

  if (draft) {
    return <SessionEditor key={draft.id} session={draft} sessions={sessions} settings={settings} />;
  }

  const stats = computeStats(sessions);
  const last = countedSessions(sessions)[0];

  async function start() {
    if (!isDateStr(date)) {
      toast.error(t("Pick a valid date."));
      return;
    }
    setStarting(true);
    try {
      const created = await createDraft({ workoutType: type, date, exercises: buildDraftExercises(type, sessions) });
      queryClient.setQueryData(sessionsQuery.queryKey, (list) => upsertInList(list, created));
      setChoice(null);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("Couldn't start the workout. Try again."));
      void queryClient.invalidateQueries({ queryKey: sessionsQuery.queryKey });
    } finally {
      setStarting(false);
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold sm:text-3xl">{t("Training")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {t("{done} of {goal} sessions this week", { done: stats.weekSessions, goal: WEEKLY_GOAL })}
          {" · "}
          {last ? t("last: {workout}, {date}", { workout: t(WORKOUTS[last.workoutType].name), date: formatDate(last.date, "EEE d MMM") }) : t("no workouts logged yet")}
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <section className="rounded-xl border bg-card p-5 sm:p-6" aria-labelledby="next-heading">
          <h2 id="next-heading" className="text-lg font-bold">
            {t("Next workout")}
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3" role="radiogroup" aria-label={t("Workout")}>
            {(["A", "B"] as const).map((option) => (
              <button
                key={option}
                type="button"
                role="radio"
                aria-checked={type === option}
                onClick={() => setChoice(option)}
                className={cn(
                  "rounded-lg border p-4 text-left transition-colors",
                  type === option ? "border-primary bg-primary/10" : "hover:bg-accent",
                )}
              >
                <span className="block font-display text-lg font-bold">{t(WORKOUTS[option].name)}</span>
                <span className="block text-sm text-muted-foreground">{option === suggested ? t("Suggested next") : t("Alternate")}</span>
              </button>
            ))}
          </div>

          <ul className="mt-5 divide-y">
            {WORKOUTS[type].exercises.map((key) => {
              const def = EXERCISES[key];
              if (!def) return null;
              return (
                <li key={key} className="flex items-baseline justify-between gap-4 py-3">
                  <span className="min-w-0 text-sm font-medium">{t(def.name)}</span>
                  <span className="shrink-0 text-sm tabular-nums text-muted-foreground">
                    {INITIAL_SETS} × {targetLabel(def)}
                  </span>
                </li>
              );
            })}
          </ul>

          <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-end">
            <div className="space-y-2 sm:w-48">
              <Label htmlFor="start-date">{t("Date")}</Label>
              <Input id="start-date" type="date" className="h-11" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <Button className="h-12 px-8 text-base sm:ml-auto" disabled={starting} onClick={() => void start()}>
              {starting ? t("Starting…") : t("Start {workout}", { workout: t(WORKOUTS[type].name) })}
            </Button>
          </div>
        </section>

        <div className="space-y-6">
          <section className="rounded-xl border bg-card p-5" aria-labelledby="plan-heading">
            <h2 id="plan-heading" className="text-lg font-bold">
              {t("How it works")}
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>{t("Alternate Workout A and B, about {goal} sessions a week.", { goal: WEEKLY_GOAL })}</li>
              <li>{t("{sets} sets per exercise to begin with; rest 60–120 seconds or longer.", { sets: INITIAL_SETS })}</li>
              <li>{t("Each workout opens with an 8-minute warm-up checklist.")}</li>
              <li>{t("Starting values repeat what you last completed. Loads never go up on their own.")}</li>
              <li>{t("Only sets you tick as completed are counted.")}</li>
            </ul>
          </section>

          <section className="rounded-xl border bg-card p-5" aria-labelledby="equipment-heading">
            <h2 id="equipment-heading" className="text-lg font-bold">
              {t("Equipment")}
            </h2>
            <ul className="mt-3 space-y-1.5 text-sm">
              {EQUIPMENT.map((item) => (
                <li key={item.weight}>{item.label}</li>
              ))}
              {settings.customWeights.map((weight) => (
                <li key={weight}>{t("{weight} kg · custom", { weight })}</li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-muted-foreground">
              {t("Add another weight from any set's weight menu while logging.")}
            </p>
          </section>

          {last && (
            <section className="rounded-xl border bg-card p-5" aria-labelledby="last-heading">
              <h2 id="last-heading" className="text-lg font-bold">
                {t("Last workout")}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {t("{workout} on {date}", { workout: t(WORKOUTS[last.workoutType].name), date: formatDate(last.date) })} · {t("{n} completed sets", { n: sessionTotals(last.exercises).completedSets })}
              </p>
              <Button asChild variant="outline" size="sm" className="mt-3">
                <Link to="/session/$id" params={{ id: last.id }}>
                  {t("View or edit")}
                </Link>
              </Button>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
