import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, Check, CloudOff, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ExerciseVideo } from "@/components/exercise-video";
import { RestTimer } from "@/components/rest-timer";
import { WarmupCard } from "@/components/warmup-card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  buildExerciseEntry,
  formatDate,
  isDateStr,
  lastCompletedSets,
  sessionTotals,
  suggestedSets,
  type ExerciseEntry,
  type Session,
  type SessionStatus,
  type SetEntry,
} from "@/lib/diary";
import {
  deleteSession,
  saveSession,
  saveSettings,
  sessionsQuery,
  settingsQuery,
  upsertInList,
  type Settings,
} from "@/lib/diary-queries";
import { useT } from "@/lib/i18n";
import {
  EQUIPMENT,
  EXERCISES,
  VIDEOS,
  WORKOUTS,
  exerciseName,
  targetLabel,
  unitLabel,
  weightLabel,
} from "@/lib/program";
import { cn } from "@/lib/utils";

type FormState = {
  date: string;
  duration: string;
  notes: string;
  warmupDone: string[];
  exercises: ExerciseEntry[];
};
type SaveState = "saved" | "dirty" | "saving" | "error";

function fromSession(session: Session): FormState {
  return {
    date: session.date,
    duration: session.durationMinutes === null ? "" : String(session.durationMinutes),
    notes: session.notes,
    warmupDone: session.warmupDone,
    exercises: session.exercises,
  };
}

function parseDuration(text: string): number | null {
  if (text.trim() === "") return null;
  const n = Math.round(Number(text));
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.min(n, 1440);
}

function SaveStatus({ state, isDraft, onRetry }: { state: SaveState; isDraft: boolean; onRetry: () => void }) {
  const t = useT();
  if (state === "saving") {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground" role="status">
        <Loader2 className="size-4 animate-spin" /> {t("Saving…")}
      </span>
    );
  }
  if (state === "error") {
    return (
      <span className="inline-flex items-center gap-2 text-sm text-destructive" role="alert">
        <CloudOff className="size-4" /> {t("Not saved")}
        <Button type="button" size="sm" variant="outline" onClick={onRetry}>
          {t("Retry")}
        </Button>
      </span>
    );
  }
  if (state === "dirty") {
    return (
      <span className="text-sm text-warning" role="status">
        {isDraft ? t("Unsaved changes…") : t("Unsaved changes")}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground" role="status">
      <Check className="size-4 text-primary" /> {t("Saved to cloud")}
    </span>
  );
}

export function SessionEditor({
  session,
  sessions,
  settings,
  onDeleted,
}: {
  session: Session;
  sessions: Session[];
  settings: Settings;
  onDeleted?: () => void;
}) {
  const t = useT();
  const queryClient = useQueryClient();
  const isDraft = session.status === "draft";
  const [form, setForm] = useState<FormState>(() => fromSession(session));
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [restStart, setRestStart] = useState<number | null>(null);
  const [finishOpen, setFinishOpen] = useState(false);
  const [finishDuration, setFinishDuration] = useState("");
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [customTarget, setCustomTarget] = useState<{ exercise: number; set: number } | null>(null);
  const [customValue, setCustomValue] = useState("");
  const [busy, setBusy] = useState(false);

  const formRef = useRef(form);
  const saveStateRef = useRef(saveState);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  useEffect(() => {
    formRef.current = form;
    saveStateRef.current = saveState;
  });

  const persist = useCallback(
    (status: SessionStatus, override?: FormState): Promise<Session> => {
      const snapshot = override ?? formRef.current;
      const run = async () => {
        setSaveState("saving");
        try {
          const saved = await saveSession(session.id, {
            date: isDateStr(snapshot.date) ? snapshot.date : session.date,
            status,
            durationMinutes: parseDuration(snapshot.duration),
            notes: snapshot.notes.slice(0, 4000),
            warmupDone: snapshot.warmupDone,
            exercises: snapshot.exercises,
          });
          queryClient.setQueryData(sessionsQuery.queryKey, (list) => upsertInList(list, saved));
          setSaveState(override || formRef.current === snapshot ? "saved" : "dirty");
          return saved;
        } catch (error) {
          setSaveState("error");
          throw error;
        }
      };
      const next = queue.current.then(run, run);
      queue.current = next.catch(() => undefined);
      return next;
    },
    [queryClient, session.id, session.date, isDraft],
  );

  // Drafts save themselves shortly after each change.
  useEffect(() => {
    if (!isDraft || saveState !== "dirty") return;
    const handle = setTimeout(() => {
      persist("draft").catch(() => undefined);
    }, 800);
    return () => clearTimeout(handle);
  }, [form, saveState, isDraft, persist]);

  // Leaving the screen mid-edit still saves the draft.
  useEffect(() => {
    return () => {
      if (isDraft && saveStateRef.current === "dirty") persist("draft").catch(() => undefined);
    };
  }, [isDraft, persist]);

  function update(fn: (current: FormState) => FormState) {
    setForm(fn);
    setSaveState("dirty");
  }
  function updateExercise(index: number, fn: (exercise: ExerciseEntry) => ExerciseEntry) {
    update((f) => ({ ...f, exercises: f.exercises.map((e, i) => (i === index ? fn(e) : e)) }));
  }
  function updateSet(exercise: number, setIndex: number, patch: Partial<SetEntry>) {
    updateExercise(exercise, (e) => ({
      ...e,
      sets: e.sets.map((s, i) => (i === setIndex ? { ...s, ...patch } : s)),
    }));
  }

  const history = sessions.filter((s) => s.id !== session.id);
  const totals = sessionTotals(form.exercises);
  const weights = [...new Set([...EQUIPMENT.map((e) => e.weight), ...settings.customWeights])].sort((a, b) => a - b);

  function toggleCompleted(exercise: number, setIndex: number, checked: boolean) {
    const set = form.exercises[exercise]?.sets[setIndex];
    if (!set) return;
    if (checked && (set.value === null || set.value <= 0)) {
      toast.error(t("Enter what you actually did before marking the set completed."));
      return;
    }
    updateSet(exercise, setIndex, { completed: checked });
    if (checked) setRestStart(Date.now());
  }

  function addSet(exercise: number) {
    updateExercise(exercise, (e) => {
      const last = e.sets[e.sets.length - 1];
      const fallback = suggestedSets(history, e.key, 1)[0];
      const next: SetEntry = last
        ? { weight: last.weight, value: last.value, completed: false }
        : (fallback ?? { weight: 0, value: null, completed: false });
      return { ...e, sets: [...e.sets, next] };
    });
  }

  function replaceExercise(index: number, key: string) {
    updateExercise(index, (e) => ({
      ...buildExerciseEntry(history, key, e.plannedKey, Math.max(1, e.sets.length)),
    }));
  }

  async function addCustomWeight() {
    const weight = Math.round(Number(customValue) * 2) / 2;
    if (!Number.isFinite(weight) || weight <= 0 || weight > 200) {
      toast.error(t("Enter a weight between 0.5 and 200 kg."));
      return;
    }
    const target = customTarget;
    if (!target) return;
    try {
      if (!weights.includes(weight)) {
        const next = { ...settings, customWeights: [...settings.customWeights, weight].sort((a, b) => a - b) };
        await saveSettings(next);
        queryClient.setQueryData(settingsQuery.queryKey, next);
      }
      updateSet(target.exercise, target.set, { weight });
      setCustomTarget(null);
      setCustomValue("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("Couldn't save the custom weight."));
    }
  }

  function openFinish() {
    let duration = form.duration;
    if (duration.trim() === "" && isDraft) {
      const minutes = Math.round((Date.now() - new Date(session.createdAt).getTime()) / 60000);
      if (minutes >= 1 && minutes <= 240) duration = String(minutes);
    }
    setFinishDuration(duration);
    setFinishOpen(true);
  }

  async function finish() {
    setBusy(true);
    const final = { ...form, duration: finishDuration };
    setForm(final);
    try {
      await persist("completed", final);
      setFinishOpen(false);
      setRestStart(null);
      toast.success(t("Workout saved. Completed sets: {n}.", { n: totals.completedSets }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("Couldn't save the workout. Try again."));
    } finally {
      setBusy(false);
    }
  }

  async function saveChanges() {
    setBusy(true);
    try {
      await persist("completed");
      toast.success(t("Changes saved."));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("Couldn't save your changes. Try again."));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await queue.current;
      await deleteSession(session.id);
      saveStateRef.current = "saved";
      setSaveState("saved");
      queryClient.setQueryData(sessionsQuery.queryKey, (list) => (list ?? []).filter((s) => s.id !== session.id));
      setDeleteOpen(false);
      toast.success(isDraft ? t("Draft discarded.") : t("Workout deleted."));
      onDeleted?.();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("Couldn't delete. Try again."));
    } finally {
      setBusy(false);
    }
  }

  const canAddSwing = settings.swingReady && !form.exercises.some((e) => e.key === "swing");

  return (
    <div className="space-y-5">
      <header className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-sm text-muted-foreground">{isDraft ? t("In progress") : t("Saved workout · {date}", { date: formatDate(session.date) })}</p>
            <h1 className="text-2xl font-bold sm:text-3xl">{t(WORKOUTS[session.workoutType].name)}</h1>
          </div>
          <SaveStatus state={saveState} isDraft={isDraft} onRetry={() => void persist(session.status).catch(() => undefined)} />
        </div>

        <div className="rounded-xl border bg-card p-5">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-sm font-medium">{t("Sets completed")}</p>
            <p className="font-display text-xl font-bold tabular-nums">
              {totals.completedSets} <span className="text-sm font-medium text-muted-foreground">{t("of {n}", { n: totals.plannedSets })}</span>
            </p>
          </div>
          <Progress className="mt-3 h-2" value={totals.plannedSets === 0 ? 0 : (totals.completedSets / totals.plannedSets) * 100} />
          <div className="mt-5 grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="session-date">{t("Date")}</Label>
              <Input id="session-date" type="date" className="h-11" value={form.date} onChange={(e) => update((f) => ({ ...f, date: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="session-duration">{t("Duration (min)")}</Label>
              <Input id="session-duration" type="number" inputMode="numeric" min={0} max={1440} placeholder="—" className="h-11" value={form.duration} onChange={(e) => update((f) => ({ ...f, duration: e.target.value }))} />
            </div>
          </div>
        </div>
      </header>

      <WarmupCard
        done={form.warmupDone}
        onToggle={(id, checked) =>
          update((f) => ({
            ...f,
            warmupDone: checked ? [...new Set([...f.warmupDone, id])] : f.warmupDone.filter((x) => x !== id),
          }))
        }
      />

      <p className="text-sm text-muted-foreground">
        {t("Rest 60–120 seconds between sets, or longer if you need it. Starting values are what you completed last time; change them to what you actually do today.")}
      </p>

      {form.exercises.map((exercise, index) => {
        const def = EXERCISES[exercise.key];
        const planned = EXERCISES[exercise.plannedKey];
        const options = planned ? [planned.key, ...planned.alternatives] : [exercise.key];
        const previous = lastCompletedSets(history, exercise.key);
        const isExtra = exercise.plannedKey === "swing";
        return (
          <section key={`${exercise.plannedKey}-${index}`} className={cn("rounded-xl border bg-card p-5", exercise.skipped && "opacity-70")} aria-label={exerciseName(exercise.key)}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-lg font-bold">{exerciseName(exercise.key)}</h2>
                {def && (
                  <p className="text-sm text-muted-foreground">
                    {t("Plan: {target}", { target: targetLabel(def) })}
                    {exercise.key !== exercise.plannedKey && ` · ${t("replaces {name}", { name: exerciseName(exercise.plannedKey) })}`}
                  </p>
                )}
                {previous && !exercise.skipped && (
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t("Last time ({date}):", { date: formatDate(previous.date, "d MMM") })}{" "}
                    {previous.sets.map((s) => `${weightLabel(s.weight)} × ${s.value ?? 0}`).join(", ")}
                  </p>
                )}
              </div>
              <Button type="button" size="sm" variant={exercise.skipped ? "secondary" : "ghost"} className="shrink-0" onClick={() => updateExercise(index, (e) => ({ ...e, skipped: !e.skipped }))}>
                {exercise.skipped ? t("Undo skip") : t("Skip")}
              </Button>
            </div>

            {!exercise.skipped && <ExerciseVideo key={exercise.key} exerciseKey={exercise.key} video={VIDEOS[exercise.key]} name={exerciseName(exercise.key)} />}

            {exercise.skipped ? (
              <p className="mt-3 text-sm text-muted-foreground">{t("Skipped. Nothing from this exercise is counted.")}</p>
            ) : (
              <>
                <div className="mt-4 grid grid-cols-[1.75rem_minmax(0,1fr)_4.5rem_2.75rem_2.25rem] items-center gap-x-2 gap-y-2">
                  <span className="text-xs text-muted-foreground">{t("Set")}</span>
                  <span className="text-xs text-muted-foreground">{t("Weight")}</span>
                  <span className="text-xs text-muted-foreground">{unitLabel(def, true)}</span>
                  <span className="text-center text-xs text-muted-foreground">{t("Done")}</span>
                  <span />
                  {exercise.sets.map((set, setIndex) => {
                    const label = t("{name} set {n}", { name: exerciseName(exercise.key), n: setIndex + 1 });
                    const choices = weights.includes(set.weight) || set.weight === 0 ? weights : [...weights, set.weight].sort((a, b) => a - b);
                    return (
                      <div key={setIndex} className="contents">
                        <span className="font-display text-base font-bold tabular-nums">{setIndex + 1}</span>
                        <Select
                          value={String(set.weight)}
                          onValueChange={(value) => {
                            if (value === "custom") {
                              setCustomValue("");
                              setCustomTarget({ exercise: index, set: setIndex });
                            } else {
                              updateSet(index, setIndex, { weight: Number(value) });
                            }
                          }}
                        >
                          <SelectTrigger className="h-11" aria-label={t("{label} weight", { label })}>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="0">{t("Bodyweight")}</SelectItem>
                            {choices.map((w) => (
                              <SelectItem key={w} value={String(w)}>
                                {w} kg
                              </SelectItem>
                            ))}
                            <SelectItem value="custom">{t("Custom weight…")}</SelectItem>
                          </SelectContent>
                        </Select>
                        <Input
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={999}
                          className="h-11 px-2 text-center tabular-nums"
                          aria-label={def?.unit === "seconds" ? t("{label} seconds", { label }) : t("{label} reps", { label })}
                          value={set.value ?? ""}
                          onChange={(e) => {
                            const raw = e.target.value;
                            const n = Math.round(Number(raw));
                            const value = raw === "" || !Number.isFinite(n) ? null : Math.min(999, Math.max(0, n));
                            updateSet(index, setIndex, value === null || value === 0 ? { value, completed: false } : { value });
                          }}
                        />
                        <div className="flex justify-center">
                          <Checkbox className="size-7" aria-label={t("{label} completed", { label })} checked={set.completed} onCheckedChange={(value) => toggleCompleted(index, setIndex, value === true)} />
                        </div>
                        <Button type="button" variant="ghost" size="icon" aria-label={t("Remove {label}", { label })} disabled={exercise.sets.length <= 1} onClick={() => updateExercise(index, (e) => ({ ...e, sets: e.sets.filter((_, i) => i !== setIndex) }))}>
                          <Trash2 />
                        </Button>
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <Button type="button" variant="outline" size="sm" className="h-9" onClick={() => addSet(index)} disabled={exercise.sets.length >= 10}>
                    <Plus /> {t("Add set")}
                  </Button>
                  {!isExtra && options.length > 1 && (
                    <Select value={exercise.key} onValueChange={(key) => replaceExercise(index, key)}>
                      <SelectTrigger className="h-9 w-auto min-w-0 max-w-full gap-2" aria-label={t("Replace {name}", { name: exerciseName(exercise.plannedKey) })}>
                        <span className="shrink-0 text-muted-foreground">{t("Replace:")}</span>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {options.map((key) => (
                          <SelectItem key={key} value={key}>
                            {exerciseName(key)}
                            {key === exercise.plannedKey ? ` ${t("(planned)")}` : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  {isExtra && (
                    <Button type="button" variant="ghost" size="sm" className="h-9" onClick={() => update((f) => ({ ...f, exercises: f.exercises.filter((_, i) => i !== index) }))}>
                      {t("Remove swing practice")}
                    </Button>
                  )}
                </div>
              </>
            )}
          </section>
        );
      })}

      {canAddSwing && (
        <Button type="button" variant="outline" onClick={() => update((f) => ({ ...f, exercises: [...f.exercises, buildExerciseEntry(history, "swing")] }))}>
          <Plus /> {t("Add optional swing practice")}
        </Button>
      )}

      <section className="rounded-xl border bg-card p-5">
        <Label htmlFor="session-notes" className="text-base font-semibold">
          {t("Notes")}
        </Label>
        <Textarea id="session-notes" className="mt-3 min-h-24" maxLength={4000} placeholder={t("How it felt, anything to adjust next time")} value={form.notes} onChange={(e) => update((f) => ({ ...f, notes: e.target.value }))} />
      </section>

      <p className="flex items-start gap-2 text-sm text-muted-foreground">
        <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />
        {t("Stop any movement that hurts and switch to a bodyweight or light band alternative. Technique help is in")}{" "}
        <Link to="/exercises" className="text-foreground underline underline-offset-4">
          {t("Exercises")}
        </Link>
        .
      </p>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        {isDraft ? (
          <Button type="button" className="h-12 px-8 text-base sm:order-2 sm:ml-auto" onClick={openFinish}>
            {t("Finish workout")}
          </Button>
        ) : (
          <Button type="button" className="h-12 px-8 text-base sm:order-2 sm:ml-auto" disabled={busy || saveState === "saved"} onClick={() => void saveChanges()}>
            {saveState === "saved" ? t("No changes to save") : t("Save changes")}
          </Button>
        )}
        <Button type="button" variant="ghost" className="h-12 text-destructive hover:text-destructive" onClick={() => setDeleteOpen(true)}>
          <Trash2 /> {isDraft ? t("Discard draft") : t("Delete workout")}
        </Button>
      </div>

      <RestTimer startedAt={restStart} onStop={() => setRestStart(null)} />

      <Dialog open={finishOpen} onOpenChange={setFinishOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("Finish this workout?")}</DialogTitle>
            <DialogDescription>
              {totals.completedSets === 0
                ? t("No sets are marked completed yet. Mark at least one set you actually did, or discard the draft.")
                : t("Sets marked completed: {done} of {planned}. Only completed sets count; partial workouts are fine.", { done: totals.completedSets, planned: totals.plannedSets })}
            </DialogDescription>
          </DialogHeader>
          {totals.completedSets > 0 && (
            <div className="space-y-2">
              <Label htmlFor="finish-duration">{t("Duration (minutes)")}</Label>
              <Input id="finish-duration" type="number" inputMode="numeric" min={0} max={1440} className="h-11" value={finishDuration} onChange={(e) => setFinishDuration(e.target.value)} />
              <p className="text-xs text-muted-foreground">{t("Pre-filled from when you started. Correct it or leave it empty.")}</p>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setFinishOpen(false)}>
              {t("Keep going")}
            </Button>
            <Button type="button" disabled={busy || totals.completedSets === 0} onClick={() => void finish()}>
              {busy ? t("Saving…") : t("Save workout")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={customTarget !== null} onOpenChange={(open) => !open && setCustomTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("Custom weight")}</DialogTitle>
            <DialogDescription>{t("It's saved to your weight list for next time.")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="custom-weight">{t("Weight in kg")}</Label>
            <Input id="custom-weight" type="number" inputMode="decimal" step={0.5} min={0.5} max={200} className="h-11" value={customValue} onChange={(e) => setCustomValue(e.target.value)} />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={() => setCustomTarget(null)}>
              {t("Cancel")}
            </Button>
            <Button type="button" onClick={() => void addCustomWeight()}>
              {t("Use this weight")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{isDraft ? t("Discard this draft?") : t("Delete this workout?")}</AlertDialogTitle>
            <AlertDialogDescription>
              {isDraft
                ? t("Everything logged in this unfinished workout will be removed. This can't be undone.")
                : t("The workout from {date} and all its sets will be removed from your history. This can't be undone.", { date: formatDate(session.date) })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("Cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={busy}
              onClick={(event) => {
                event.preventDefault();
                void remove();
              }}
            >
              {isDraft ? t("Discard draft") : t("Delete workout")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
