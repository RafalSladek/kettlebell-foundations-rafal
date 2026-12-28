// Cloud reads and writes for the diary. Runs in the browser as the signed-in user; the database
// fills in the owner from the session and row-level security scopes every call to that owner.
import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import { t } from "@/lib/i18n";
import type { Json, Tables } from "@/integrations/supabase/types";

import { exercisesSchema, type ExerciseEntry, type ImportSession, type Session, type SessionStatus } from "./diary";
import type { WorkoutType } from "./program";

type SessionRow = Tables<"workout_sessions">;

function rowToSession(row: SessionRow): Session {
  const exercises = exercisesSchema.safeParse(row.exercises);
  return {
    id: row.id,
    workoutType: row.workout_type === "B" ? "B" : "A",
    date: row.session_date,
    status: row.status === "completed" ? "completed" : "draft",
    durationMinutes: row.duration_minutes,
    notes: row.notes,
    warmupDone: row.warmup_done,
    exercises: exercises.success ? exercises.data : [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

const PAGE = 500;

async function fetchAllSessions(): Promise<Session[]> {
  const rows: SessionRow[] = [];
  for (;;) {
    const { data, error } = await supabase
      .from("workout_sessions")
      .select("*")
      .order("session_date", { ascending: false })
      .order("created_at", { ascending: false })
      .order("id")
      .range(rows.length, rows.length + PAGE - 1);
    if (error) throw new Error(error.message);
    if (data.length === 0) break;
    rows.push(...data);
  }
  return rows.map(rowToSession);
}

export const sessionsQuery = queryOptions({
  queryKey: ["sessions"] as const,
  queryFn: fetchAllSessions,
  staleTime: 15_000,
});

export type Settings = { customWeights: number[]; swingReady: boolean };

export const settingsQuery = queryOptions({
  queryKey: ["settings"] as const,
  queryFn: async (): Promise<Settings> => {
    const { data, error } = await supabase
      .from("user_settings")
      .select("custom_weights, swing_ready")
      .maybeSingle();
    if (error) throw new Error(error.message);
    return {
      customWeights: (data?.custom_weights ?? []).map(Number).filter((n) => Number.isFinite(n)),
      swingReady: data?.swing_ready ?? false,
    };
  },
  staleTime: 15_000,
});

export const reviewsQuery = queryOptions({
  queryKey: ["reviews"] as const,
  queryFn: async (): Promise<string[]> => {
    const { data, error } = await supabase.from("exercise_reviews").select("exercise_key");
    if (error) throw new Error(error.message);
    return data.map((r) => r.exercise_key);
  },
  staleTime: 15_000,
});

export async function saveSettings(settings: Settings): Promise<Settings> {
  const { error } = await supabase
    .from("user_settings")
    .upsert(
      { custom_weights: settings.customWeights, swing_ready: settings.swingReady },
      { onConflict: "user_id" },
    );
  if (error) throw new Error(error.message);
  return settings;
}

export async function setReviewed(exerciseKey: string, reviewed: boolean): Promise<void> {
  if (reviewed) {
    const { error } = await supabase
      .from("exercise_reviews")
      .upsert({ exercise_key: exerciseKey }, { onConflict: "user_id,exercise_key" });
    if (error) throw new Error(error.message);
  } else {
    const { error } = await supabase.from("exercise_reviews").delete().eq("exercise_key", exerciseKey);
    if (error) throw new Error(error.message);
  }
}

export async function createDraft(input: {
  workoutType: WorkoutType;
  date: string;
  exercises: ExerciseEntry[];
}): Promise<Session> {
  const { data, error } = await supabase
    .from("workout_sessions")
    .insert({
      workout_type: input.workoutType,
      session_date: input.date,
      status: "draft",
      exercises: input.exercises as unknown as NonNullable<Json>,
    })
    .select()
    .single();
  if (error) {
    if (error.code === "23505") {
      throw new Error(t("A workout is already in progress, possibly on another device. Reload to continue it."));
    }
    throw new Error(error.message);
  }
  return rowToSession(data);
}

export type SessionPatch = {
  date: string;
  status: SessionStatus;
  durationMinutes: number | null;
  notes: string;
  warmupDone: string[];
  exercises: ExerciseEntry[];
};

export async function saveSession(id: string, patch: SessionPatch): Promise<Session> {
  const { data, error } = await supabase
    .from("workout_sessions")
    .update({
      session_date: patch.date,
      status: patch.status,
      duration_minutes: patch.durationMinutes,
      notes: patch.notes,
      warmup_done: patch.warmupDone,
      exercises: patch.exercises as unknown as NonNullable<Json>,
    })
    .eq("id", id)
    .select()
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error(t("This workout no longer exists. It may have been deleted on another device."));
  return rowToSession(data);
}

export async function deleteSession(id: string): Promise<void> {
  const { error } = await supabase.from("workout_sessions").delete().eq("id", id);
  if (error) throw new Error(error.message);
}

/** Inserts imported sessions as new rows owned by the signed-in user. */
export async function insertImported(sessions: ImportSession[]): Promise<void> {
  for (let i = 0; i < sessions.length; i += 100) {
    const batch = sessions.slice(i, i + 100).map((s) => ({
      workout_type: s.workoutType,
      session_date: s.date,
      status: "completed",
      duration_minutes: s.durationMinutes,
      notes: s.notes,
      warmup_done: s.warmupDone,
      exercises: s.exercises as unknown as NonNullable<Json>,
    }));
    const { error } = await supabase.from("workout_sessions").insert(batch);
    if (error) throw new Error(error.message);
  }
}

export async function deleteSessions(ids: string[]): Promise<void> {
  for (let i = 0; i < ids.length; i += 100) {
    const { error } = await supabase.from("workout_sessions").delete().in("id", ids.slice(i, i + 100));
    if (error) throw new Error(error.message);
  }
}

export function upsertInList(list: Session[] | undefined, session: Session): Session[] {
  const rest = (list ?? []).filter((s) => s.id !== session.id);
  return [session, ...rest].sort((a, b) =>
    a.date !== b.date ? (a.date < b.date ? 1 : -1) : a.createdAt < b.createdAt ? 1 : -1,
  );
}
