import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { format, parseISO, subWeeks } from "date-fns";
import { ExternalLink } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts";

import { DataTransfer } from "@/components/data-transfer";
import { RouteError, RouteNotFound, RoutePending } from "@/components/route-states";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  computeStats,
  countedSessions,
  countedSets,
  exerciseProgression,
  formatDate,
  sessionTotals,
  todayStr,
  weeklySeries,
} from "@/lib/diary";
import { sessionsQuery } from "@/lib/diary-queries";
import { t as translateNow, useT } from "@/lib/i18n";
import {
  EXERCISES,
  ROADMAP,
  ROADMAP_SOURCES,
  WEEKLY_GOAL,
  WORKOUTS,
  exerciseName,
  unitLabel,
  weightLabel,
} from "@/lib/program";

type Search = { type?: string; range?: string; exercise?: string };

export const Route = createFileRoute("/_authenticated/progress")({
  validateSearch: (search: Record<string, unknown>): Search => {
    const out: Search = {};
    const type = search["type"];
    const range = search["range"];
    const exercise = search["exercise"];
    if (typeof type === "string") out.type = type;
    if (typeof range === "string") out.range = range;
    if (typeof exercise === "string") out.exercise = exercise;
    return out;
  },
  head: () => ({
    meta: [
      { title: `${translateNow("Progress")} — Kettlebell Foundations` },
      { name: "description", content: "Your logged sessions, sets and load progression over time." },
      { property: "og:title", content: "Progress — Kettlebell Foundations" },
      { property: "og:description", content: "Your logged sessions, sets and load progression over time." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(sessionsQuery),
  pendingComponent: RoutePending,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: ProgressPage,
});

const BASELINE = ["deadlift", "goblet-squat", "reverse-lunge", "supported-row", "suitcase-carry"];

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl border bg-card p-4 sm:p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold tabular-nums sm:text-3xl">{value}</p>
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function ProgressPage() {
  const t = useT();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data: sessions } = useSuspenseQuery(sessionsQuery);

  const weekConfig = { sessions: { label: t("Sessions"), color: "var(--chart-1)" } } satisfies ChartConfig;
  const loadConfig = { bestWeight: { label: t("Best load (kg)"), color: "var(--chart-1)" } } satisfies ChartConfig;

  const today = todayStr();
  const stats = computeStats(sessions, today);
  const weeks = weeklySeries(sessions, today, 8);
  const counted = countedSessions(sessions);

  const type = search.type === "A" || search.type === "B" ? search.type : "all";
  const range = search.range === "4w" || search.range === "12w" ? search.range : "all";
  const cutoff = range === "all" ? null : format(subWeeks(parseISO(today), range === "4w" ? 4 : 12), "yyyy-MM-dd");
  const filtered = counted.filter((s) => (type === "all" || s.workoutType === type) && (cutoff === null || s.date >= cutoff));

  const loggedKeys = new Set(counted.flatMap((s) => s.exercises.filter((e) => countedSets(e).length > 0).map((e) => e.key)));
  const exerciseOptions = [...new Set([...BASELINE, ...loggedKeys])];
  const exercise = search.exercise && exerciseOptions.includes(search.exercise) ? search.exercise : "deadlift";
  const exerciseDef = EXERCISES[exercise];
  const progression = exerciseProgression(filtered, exercise);
  const chartData = progression.map((p) => ({ label: formatDate(p.date, "d MMM"), bestWeight: p.bestWeight }));

  const setSearch = (patch: Search) => void navigate({ to: ".", search: (prev) => ({ ...prev, ...patch }), replace: true });

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold sm:text-3xl">{t("Progress")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t("Built only from sets you marked as completed.")}</p>
      </header>

      <section aria-label={t("Totals")} className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <Stat label={t("This week")} value={`${stats.weekSessions} / ${WEEKLY_GOAL}`} hint={t("sessions, goal {goal}", { goal: WEEKLY_GOAL })} />
        <Stat label={t("Total sessions")} value={String(stats.sessions)} />
        <Stat label={t("Completed sets")} value={String(stats.sets)} />
        <Stat label={t("Reps")} value={String(stats.reps)} hint={stats.seconds > 0 ? t("plus {n} s of carries/holds", { n: stats.seconds }) : t("per-side reps as logged")} />
        <Stat label={t("Training time")} value={`${stats.minutes} min`} />
      </section>

      <section className="rounded-xl border bg-card p-5" aria-labelledby="weeks-heading">
        <h2 id="weeks-heading" className="text-lg font-bold">
          {t("Sessions per week")}
        </h2>
        <p className="text-sm text-muted-foreground">{t("Last 8 weeks. The line marks the goal of {goal}.", { goal: WEEKLY_GOAL })}</p>
        {stats.sessions === 0 ? (
          <p className="mt-6 rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            {t("No completed workouts yet. Your weekly chart appears after your first saved workout.")}
          </p>
        ) : (
          <ChartContainer config={weekConfig} className="mt-4 h-56 w-full">
            <BarChart data={weeks} margin={{ left: -20, right: 8, top: 8 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
              <YAxis allowDecimals={false} tickLine={false} axisLine={false} domain={[0, (max: number) => Math.max(3, max)]} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ReferenceLine y={WEEKLY_GOAL} stroke="var(--muted-foreground)" strokeDasharray="4 4" />
              <Bar dataKey="sessions" fill="var(--color-sessions)" radius={4} />
            </BarChart>
          </ChartContainer>
        )}
      </section>

      <section className="rounded-xl border bg-card p-5" aria-labelledby="filters-heading">
        <h2 id="filters-heading" className="text-lg font-bold">
          {t("Filters")}
        </h2>
        <p className="text-sm text-muted-foreground">{t("Apply to exercise progression and history below.")}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Select value={type} onValueChange={(value) => setSearch({ type: value })}>
            <SelectTrigger className="h-11" aria-label={t("Workout filter")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("All workouts")}</SelectItem>
              <SelectItem value="A">{t("Workout A")}</SelectItem>
              <SelectItem value="B">{t("Workout B")}</SelectItem>
            </SelectContent>
          </Select>
          <Select value={range} onValueChange={(value) => setSearch({ range: value })}>
            <SelectTrigger className="h-11" aria-label={t("Period filter")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("All time")}</SelectItem>
              <SelectItem value="4w">{t("Last 4 weeks")}</SelectItem>
              <SelectItem value="12w">{t("Last 12 weeks")}</SelectItem>
            </SelectContent>
          </Select>
          <Select value={exercise} onValueChange={(value) => setSearch({ exercise: value })}>
            <SelectTrigger className="h-11" aria-label={t("Exercise")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {exerciseOptions.map((key) => (
                <SelectItem key={key} value={key}>
                  {exerciseName(key)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </section>

      <section className="rounded-xl border bg-card p-5" aria-labelledby="progression-heading">
        <h2 id="progression-heading" className="text-lg font-bold">
          {exerciseName(exercise)}
        </h2>
        <p className="text-sm text-muted-foreground">
          {exerciseDef && t(exerciseDef.region)} · {t("best completed load per workout, then every completed set.")}
        </p>
        {progression.length === 0 ? (
          <p className="mt-6 rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            {type !== "all" || range !== "all" ? t("No completed sets for this exercise with these filters.") : t("No completed sets for this exercise yet.")}
          </p>
        ) : (
          <>
            <ChartContainer config={loadConfig} className="mt-4 h-56 w-full">
              <LineChart data={chartData} margin={{ left: -20, right: 12, top: 8 }}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
                <YAxis allowDecimals={false} tickLine={false} axisLine={false} domain={[0, (max: number) => Math.max(20, max + 4)]} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Line dataKey="bestWeight" type="linear" stroke="var(--color-bestWeight)" strokeWidth={2} dot={{ r: 4, fill: "var(--color-bestWeight)" }} isAnimationActive={false} />
              </LineChart>
            </ChartContainer>
            <div className="mt-4 overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("Date")}</TableHead>
                    <TableHead>{t("Workout")}</TableHead>
                    <TableHead>{t("Set")}</TableHead>
                    <TableHead>{t("Weight")}</TableHead>
                    <TableHead>{unitLabel(exerciseDef)}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...progression].reverse().flatMap((point) =>
                    point.sets.map((set, index) => (
                      <TableRow key={`${point.sessionId}-${set.number}-${index}`}>
                        <TableCell className="whitespace-nowrap">{index === 0 ? formatDate(point.date, "d MMM yyyy") : ""}</TableCell>
                        <TableCell>{index === 0 ? point.workoutType : ""}</TableCell>
                        <TableCell className="tabular-nums">{set.number}</TableCell>
                        <TableCell className="whitespace-nowrap tabular-nums">{weightLabel(set.weight)}</TableCell>
                        <TableCell className="tabular-nums">{set.value}</TableCell>
                      </TableRow>
                    )),
                  )}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </section>

      <section className="rounded-xl border bg-card p-5" aria-labelledby="history-heading">
        <h2 id="history-heading" className="text-lg font-bold">
          {t("History")}
        </h2>
        <p className="text-sm text-muted-foreground">
          {filtered.length === counted.length
            ? t("{n} workouts", { n: filtered.length })
            : t("Workouts shown: {shown} of {total}", { shown: filtered.length, total: counted.length })}
        </p>
        {filtered.length === 0 ? (
          <div className="mt-6 rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
            {counted.length === 0 ? t("Nothing logged yet. Your saved workouts will be listed here.") : t("No workouts match these filters.")}
            {counted.length === 0 && (
              <div className="mt-4">
                <Button asChild size="sm">
                  <Link to="/training">{t("Go to Training")}</Link>
                </Button>
              </div>
            )}
          </div>
        ) : (
          <Accordion type="multiple" className="mt-2">
            {filtered.map((session) => {
              const totals = sessionTotals(session.exercises);
              return (
                <AccordionItem key={session.id} value={session.id}>
                  <AccordionTrigger className="gap-3 text-left hover:no-underline">
                    <span className="min-w-0 flex-1">
                      <span className="block font-medium">{formatDate(session.date)}</span>
                      <span className="block text-sm font-normal text-muted-foreground">
                        {t(WORKOUTS[session.workoutType].name)} · {t("{n} sets", { n: totals.completedSets })}
                        {session.durationMinutes !== null ? ` · ${session.durationMinutes} min` : ""}
                      </span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="space-y-4">
                    {session.exercises.map((entry, index) => {
                      const def = EXERCISES[entry.key];
                      return (
                        <div key={`${entry.key}-${index}`}>
                          <p className="text-sm font-medium">
                            {exerciseName(entry.key)}
                            {entry.skipped && <span className="font-normal text-muted-foreground"> · {t("skipped")}</span>}
                            {!entry.skipped && entry.key !== entry.plannedKey && (
                              <span className="font-normal text-muted-foreground"> · {t("replaced {name}", { name: exerciseName(entry.plannedKey) })}</span>
                            )}
                          </p>
                          {!entry.skipped && (
                            <ul className="mt-1 space-y-0.5 text-sm text-muted-foreground">
                              {entry.sets.map((set, setIndex) => (
                                <li key={setIndex} className="tabular-nums">
                                  {t("Set {n}", { n: setIndex + 1 })}: {weightLabel(set.weight)} ×{" "}
                                  {set.value === null ? "—" : t(def?.unit === "seconds" ? "{n} s" : "{n} reps", { n: set.value })}
                                  {def?.perSide ? ` ${t("per side")}` : ""} · {set.completed && (set.value ?? 0) > 0 ? t("completed") : t("not completed")}
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                    {session.notes && <p className="whitespace-pre-wrap text-sm">{t("Notes: {notes}", { notes: session.notes })}</p>}
                    <p className="text-xs text-muted-foreground">
                      {t("Warm-up: {done} of {total} steps ticked", { done: session.warmupDone.length, total: 6 })}
                    </p>
                    <Button asChild variant="outline" size="sm">
                      <Link to="/session/$id" params={{ id: session.id }}>
                        {t("Edit or delete")}
                      </Link>
                    </Button>
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        )}
      </section>

      <section className="rounded-xl border bg-card p-5" aria-labelledby="roadmap-heading">
        <h2 id="roadmap-heading" className="text-lg font-bold">
          {t("12-week beginner roadmap")}
        </h2>
        <p className="text-sm text-muted-foreground">{t("Guidance only. Move on when the current stage feels easy, not because the calendar says so.")}</p>
        <ol className="mt-4 grid gap-3 sm:grid-cols-2">
          {ROADMAP.map((stage) => (
            <li key={stage.weeks} className="rounded-lg border p-4">
              <p className="text-sm text-primary">{t(stage.weeks)}</p>
              <p className="mt-0.5 font-semibold">{t(stage.title)}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t(stage.detail)}</p>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-muted-foreground">
          {t("This is a safer custom adaptation for a beginner, not the original programs it draws on:")}
        </p>
        <ul className="mt-2 space-y-1 text-sm">
          {ROADMAP_SOURCES.map((source) => (
            <li key={source.url}>
              <a href={source.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline underline-offset-4">
                {source.label} <ExternalLink className="size-3.5 shrink-0" />
              </a>
            </li>
          ))}
        </ul>
      </section>

      <DataTransfer />
    </div>
  );
}
