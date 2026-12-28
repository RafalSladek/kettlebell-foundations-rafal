// Diary rules: what counts, what is suggested, and what an import file may contain.
import { format, parseISO, startOfWeek, subWeeks, isValid } from "date-fns";
import { de, enUS, pl } from "date-fns/locale";

import { getLang, t } from "@/lib/i18n";
import { z } from "zod";

import {
  EXERCISES,
  INITIAL_SETS,
  WARMUP_IDS,
  WORKOUTS,
  type WorkoutType,
} from "./program";

export const setSchema = z.object({
  weight: z.number().min(0).max(200),
  value: z.number().int().min(0).max(10000).nullable(),
  completed: z.boolean(),
});
const knownExercise = z.string().refine((k) => k in EXERCISES, "Unknown exercise");
export const exerciseEntrySchema = z.object({
  key: knownExercise,
  plannedKey: knownExercise,
  skipped: z.boolean(),
  sets: z.array(setSchema).max(20),
});
export const exercisesSchema = z.array(exerciseEntrySchema).max(30);

export type SetEntry = z.infer<typeof setSchema>;
export type ExerciseEntry = z.infer<typeof exerciseEntrySchema>;
export type SessionStatus = "draft" | "completed";

export type Session = {
  id: string;
  workoutType: WorkoutType;
  date: string; // yyyy-MM-dd
  status: SessionStatus;
  durationMinutes: number | null;
  notes: string;
  warmupDone: string[];
  exercises: ExerciseEntry[];
  createdAt: string;
  updatedAt: string;
};

export function todayStr(now: Date = new Date()): string {
  return format(now, "yyyy-MM-dd");
}

export function isDateStr(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && isValid(parseISO(value));
}

export function formatDate(date: string, pattern = "EEE d MMM yyyy"): string {
  const parsed = parseISO(date);
  const locale = { en: enUS, de, pl }[getLang()];
  return isValid(parsed) ? format(parsed, pattern, { locale }) : date;
}

export function weekStartOf(date: string): string {
  return format(startOfWeek(parseISO(date), { weekStartsOn: 1 }), "yyyy-MM-dd");
}

/** Only completed sets of exercises that were not skipped count. */
export function countedSets(exercise: ExerciseEntry): SetEntry[] {
  if (exercise.skipped) return [];
  return exercise.sets.filter((s) => s.completed && s.value !== null && s.value > 0);
}

export function sessionTotals(exercises: ExerciseEntry[]) {
  let plannedSets = 0;
  let completedSets = 0;
  let reps = 0;
  let seconds = 0;
  for (const exercise of exercises) {
    if (exercise.skipped) continue;
    plannedSets += exercise.sets.length;
    const unit = EXERCISES[exercise.key]?.unit ?? "reps";
    for (const set of countedSets(exercise)) {
      completedSets += 1;
      if (unit === "seconds") seconds += set.value ?? 0;
      else reps += set.value ?? 0;
    }
  }
  return { plannedSets, completedSets, reps, seconds };
}

/** A session counts once it is saved as completed and holds at least one completed set. */
export function countedSessions(sessions: Session[]): Session[] {
  return sessions.filter(
    (s) => s.status === "completed" && sessionTotals(s.exercises).completedSets > 0,
  );
}

function newestFirst(a: Session, b: Session): number {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  return a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0;
}

/** Workouts alternate: the next one is the opposite of the latest completed session. */
export function nextWorkoutType(sessions: Session[]): WorkoutType {
  const latest = [...countedSessions(sessions)].sort(newestFirst)[0];
  if (!latest) return "A";
  return latest.workoutType === "A" ? "B" : "A";
}

/** The completed sets from the most recent completed session that includes this exercise. */
export function lastCompletedSets(
  sessions: Session[],
  exerciseKey: string,
  excludeSessionId?: string,
): { date: string; sets: SetEntry[] } | null {
  const ordered = [...countedSessions(sessions)].sort(newestFirst);
  for (const session of ordered) {
    if (session.id === excludeSessionId) continue;
    const sets = session.exercises
      .filter((e) => e.key === exerciseKey)
      .flatMap((e) => countedSets(e));
    if (sets.length > 0) return { date: session.date, sets };
  }
  return null;
}

/**
 * Starting values for a new set: the load and reps completed last time for the same set number,
 * otherwise the plan's defaults. Never more than what was actually completed before.
 */
export function suggestedSets(sessions: Session[], exerciseKey: string, count: number): SetEntry[] {
  const def = EXERCISES[exerciseKey];
  const previous = lastCompletedSets(sessions, exerciseKey)?.sets ?? [];
  const sets: SetEntry[] = [];
  for (let i = 0; i < count; i += 1) {
    const prior = previous[i] ?? previous[previous.length - 1];
    sets.push({
      weight: prior?.weight ?? def?.defaultWeight ?? 0,
      value: prior?.value ?? def?.defaultValue ?? null,
      completed: false,
    });
  }
  return sets;
}

export function buildExerciseEntry(sessions: Session[], key: string, plannedKey = key, count = INITIAL_SETS): ExerciseEntry {
  return { key, plannedKey, skipped: false, sets: suggestedSets(sessions, key, count) };
}

export function buildDraftExercises(type: WorkoutType, sessions: Session[]): ExerciseEntry[] {
  return WORKOUTS[type].exercises.map((key) => buildExerciseEntry(sessions, key));
}

export function computeStats(sessions: Session[], today: string = todayStr()) {
  const counted = countedSessions(sessions);
  const thisWeek = weekStartOf(today);
  let sets = 0;
  let reps = 0;
  let seconds = 0;
  let minutes = 0;
  let weekSessions = 0;
  for (const session of counted) {
    const totals = sessionTotals(session.exercises);
    sets += totals.completedSets;
    reps += totals.reps;
    seconds += totals.seconds;
    minutes += session.durationMinutes ?? 0;
    if (weekStartOf(session.date) === thisWeek) weekSessions += 1;
  }
  return { sessions: counted.length, sets, reps, seconds, minutes, weekSessions };
}

export function weeklySeries(sessions: Session[], today: string = todayStr(), weeks = 8) {
  const counts = new Map<string, number>();
  for (const session of countedSessions(sessions)) {
    const key = weekStartOf(session.date);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const current = parseISO(weekStartOf(today));
  const series: { weekStart: string; label: string; sessions: number }[] = [];
  for (let i = weeks - 1; i >= 0; i -= 1) {
    const start = format(subWeeks(current, i), "yyyy-MM-dd");
    series.push({ weekStart: start, label: formatDate(start, "d MMM"), sessions: counts.get(start) ?? 0 });
  }
  return series;
}

export type ProgressionPoint = {
  sessionId: string;
  date: string;
  workoutType: WorkoutType;
  bestWeight: number;
  sets: { number: number; weight: number; value: number }[];
};

/** One point per completed session that includes the exercise, oldest first. */
export function exerciseProgression(sessions: Session[], exerciseKey: string): ProgressionPoint[] {
  const points: ProgressionPoint[] = [];
  for (const session of countedSessions(sessions)) {
    const sets: ProgressionPoint["sets"] = [];
    for (const exercise of session.exercises) {
      if (exercise.key !== exerciseKey || exercise.skipped) continue;
      exercise.sets.forEach((set, index) => {
        if (set.completed && set.value !== null && set.value > 0) {
          sets.push({ number: index + 1, weight: set.weight, value: set.value });
        }
      });
    }
    if (sets.length === 0) continue;
    points.push({
      sessionId: session.id,
      date: session.date,
      workoutType: session.workoutType,
      bestWeight: Math.max(...sets.map((s) => s.weight)),
      sets,
    });
  }
  return points.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

// ---------- Export / import ----------

export const EXPORT_APP = "kettlebell-foundations";
export const EXPORT_VERSION = 1;
export const MAX_IMPORT_BYTES = 5 * 1024 * 1024;

const importSessionSchema = z.object({
  workoutType: z.enum(["A", "B"]),
  date: z.string().refine(isDateStr, "Invalid date"),
  status: z.enum(["draft", "completed"]),
  durationMinutes: z.number().int().min(0).max(1440).nullable(),
  notes: z.string().max(4000),
  warmupDone: z.array(z.string().max(40)).max(20),
  exercises: exercisesSchema,
});

const importFileSchema = z.object({
  app: z.literal(EXPORT_APP),
  version: z.literal(EXPORT_VERSION),
  sessions: z.array(importSessionSchema).max(2000),
});

export type ImportSession = z.infer<typeof importSessionSchema>;

export function buildExport(sessions: Session[], reviewed: string[], customWeights: number[]) {
  return {
    app: EXPORT_APP,
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    customWeights,
    reviewedTutorials: reviewed,
    sessions: sessions.map((s) => ({
      workoutType: s.workoutType,
      date: s.date,
      status: s.status,
      durationMinutes: s.durationMinutes,
      notes: s.notes,
      warmupDone: s.warmupDone,
      exercises: s.exercises,
    })),
  };
}

export function sessionFingerprint(s: Pick<Session, "workoutType" | "date" | "durationMinutes" | "notes" | "exercises">): string {
  return JSON.stringify([
    s.date,
    s.workoutType,
    s.durationMinutes,
    s.notes,
    s.exercises.map((e) => [e.key, e.plannedKey, e.skipped, e.sets.map((x) => [x.weight, x.value, x.completed])]),
  ]);
}

export type ImportResult =
  | { ok: true; sessions: ImportSession[]; skippedDrafts: number }
  | { ok: false; error: string };

/** Validates an import file. Only completed sessions are importable; drafts are left out. */
export function parseImport(text: string): ImportResult {
  if (text.length > MAX_IMPORT_BYTES) return { ok: false, error: t("The file is too large (5 MB maximum).") };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, error: t("This file is not valid JSON.") };
  }
  const parsed = importFileSchema.safeParse(raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const where = issue && issue.path.length > 0 ? ` (${issue.path.join(".")})` : "";
    return {
      ok: false,
      error: t("This is not a valid Kettlebell Foundations export{detail}.", {
        detail: `${where}${issue ? `: ${issue.message}` : ""}`,
      }),
    };
  }
  const completed = parsed.data.sessions
    .filter((s) => s.status === "completed")
    .map((s) => ({ ...s, warmupDone: s.warmupDone.filter((id) => WARMUP_IDS.includes(id)) }));
  return { ok: true, sessions: completed, skippedDrafts: parsed.data.sessions.length - completed.length };
}
