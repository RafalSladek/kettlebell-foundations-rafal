import { describe, expect, it } from "vitest";

import {
  buildDraftExercises,
  buildExport,
  computeStats,
  nextWorkoutType,
  parseImport,
  suggestedSets,
  type ExerciseEntry,
  type Session,
} from "@/lib/diary";

function session(partial: Partial<Session> & { exercises: ExerciseEntry[] }): Session {
  return {
    id: partial.id ?? "s1",
    workoutType: partial.workoutType ?? "A",
    date: partial.date ?? "2026-12-21",
    status: partial.status ?? "completed",
    durationMinutes: partial.durationMinutes ?? null,
    notes: "",
    warmupDone: [],
    exercises: partial.exercises,
    createdAt: partial.createdAt ?? "2026-12-21T10:00:00Z",
    updatedAt: "2026-12-21T10:00:00Z",
  };
}

const deadlift = (sets: ExerciseEntry["sets"], skipped = false): ExerciseEntry => ({
  key: "deadlift",
  plannedKey: "deadlift",
  skipped,
  sets,
});

describe("diary rules", () => {
  it("starts with zero stats and Workout A when nothing is logged", () => {
    expect(computeStats([], "2026-12-27")).toEqual({
      sessions: 0, sets: 0, reps: 0, seconds: 0, minutes: 0, weekSessions: 0,
    });
    expect(nextWorkoutType([])).toBe("A");
  });

  it("counts only completed sets of completed sessions", () => {
    const sessions = [
      session({
        id: "done",
        date: "2026-12-22",
        durationMinutes: 20,
        exercises: [
          deadlift([
            { weight: 12, value: 10, completed: true },
            { weight: 12, value: 10, completed: false },
          ]),
          { key: "suitcase-carry", plannedKey: "suitcase-carry", skipped: false, sets: [{ weight: 12, value: 20, completed: true }] },
          { key: "goblet-squat", plannedKey: "goblet-squat", skipped: true, sets: [{ weight: 12, value: 8, completed: true }] },
        ],
      }),
      session({ id: "draft", status: "draft", date: "2026-12-23", exercises: [deadlift([{ weight: 16, value: 10, completed: true }])] }),
      session({ id: "empty", date: "2026-12-24", exercises: [deadlift([{ weight: 12, value: 10, completed: false }])] }),
    ];
    expect(computeStats(sessions, "2026-12-27")).toEqual({
      sessions: 1, sets: 2, reps: 10, seconds: 20, minutes: 20, weekSessions: 1,
    });
  });

  it("alternates A and B after the latest completed session", () => {
    const a = session({ id: "a", workoutType: "A", date: "2026-12-20", exercises: [deadlift([{ weight: 12, value: 10, completed: true }])] });
    const b = session({ id: "b", workoutType: "B", date: "2026-12-23", exercises: [deadlift([{ weight: 12, value: 10, completed: true }])] });
    expect(nextWorkoutType([a])).toBe("B");
    expect(nextWorkoutType([a, b])).toBe("A");
  });

  it("suggests the prior completed load and reps and never increases them", () => {
    const prior = session({
      exercises: [
        deadlift([
          { weight: 16, value: 9, completed: true },
          { weight: 20, value: 12, completed: false },
        ]),
      ],
    });
    expect(suggestedSets([prior], "deadlift", 2)).toEqual([
      { weight: 16, value: 9, completed: false },
      { weight: 16, value: 9, completed: false },
    ]);
    // No history: plan defaults, two sets, nothing marked completed.
    const draft = buildDraftExercises("B", []);
    expect(draft.map((e) => e.key)).toEqual(["deadlift", "reverse-lunge", "supported-row", "suitcase-carry"]);
    expect(draft.every((e) => e.sets.length === 2 && e.sets.every((s) => !s.completed))).toBe(true);
    expect(draft[0]?.sets[0]).toEqual({ weight: 12, value: 10, completed: false });
  });

  it("rejects invalid import files and accepts its own export", () => {
    expect(parseImport("not json").ok).toBe(false);
    expect(parseImport(JSON.stringify({ app: "other", version: 1, sessions: [] })).ok).toBe(false);
    const bad = { app: "kettlebell-foundations", version: 1, sessions: [{ workoutType: "C" }] };
    expect(parseImport(JSON.stringify(bad)).ok).toBe(false);
    const unknownExercise = {
      app: "kettlebell-foundations", version: 1,
      sessions: [{ workoutType: "A", date: "2026-12-21", status: "completed", durationMinutes: null, notes: "", warmupDone: [],
        exercises: [{ key: "overhead-press", plannedKey: "overhead-press", skipped: false, sets: [] }] }],
    };
    expect(parseImport(JSON.stringify(unknownExercise)).ok).toBe(false);

    const good = session({ exercises: [deadlift([{ weight: 12, value: 10, completed: true }])] });
    const draft = session({ id: "d", status: "draft", exercises: [] });
    const result = parseImport(JSON.stringify(buildExport([good, draft], [], [])));
    expect(result.ok && result.sessions.length).toBe(1);
    expect(result.ok && result.skippedDrafts).toBe(1);
  });
});
