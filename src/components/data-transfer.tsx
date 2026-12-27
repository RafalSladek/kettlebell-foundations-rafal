import { useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Download, Upload } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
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
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  MAX_IMPORT_BYTES,
  buildExport,
  parseImport,
  sessionFingerprint,
  todayStr,
  type ImportSession,
} from "@/lib/diary";
import { deleteSessions, insertImported, reviewsQuery, sessionsQuery, settingsQuery } from "@/lib/diary-queries";

type Pending = { fileName: string; fresh: ImportSession[]; all: ImportSession[]; duplicates: number; skippedDrafts: number };

export function DataTransfer() {
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<Pending | null>(null);
  const [mode, setMode] = useState<"add" | "replace">("add");
  const [confirmText, setConfirmText] = useState("");
  const [busy, setBusy] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  async function exportData() {
    setBusy(true);
    try {
      const [sessions, reviews, settings] = await Promise.all([
        queryClient.fetchQuery(sessionsQuery),
        queryClient.fetchQuery(reviewsQuery),
        queryClient.fetchQuery(settingsQuery),
      ]);
      const blob = new Blob([JSON.stringify(buildExport(sessions, reviews, settings.customWeights), null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `kettlebell-foundations-${todayStr()}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success(`Exported ${sessions.length} ${sessions.length === 1 ? "workout" : "workouts"}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Export failed. Nothing was downloaded.");
    } finally {
      setBusy(false);
    }
  }

  async function onFile(file: File | undefined) {
    if (fileInput.current) fileInput.current.value = "";
    if (!file) return;
    setFileError(null);
    if (file.size > MAX_IMPORT_BYTES) {
      setFileError("The file is too large (5 MB maximum).");
      return;
    }
    try {
      const result = parseImport(await file.text());
      if (!result.ok) {
        setFileError(result.error);
        return;
      }
      const existing = await queryClient.fetchQuery(sessionsQuery);
      const known = new Set(existing.map(sessionFingerprint));
      const seen = new Set<string>();
      const fresh: ImportSession[] = [];
      const all: ImportSession[] = [];
      for (const session of result.sessions) {
        const print = sessionFingerprint(session);
        if (seen.has(print)) continue;
        seen.add(print);
        all.push(session);
        if (!known.has(print)) fresh.push(session);
      }
      setMode("add");
      setConfirmText("");
      setPending({ fileName: file.name, fresh, all, duplicates: all.length - fresh.length, skippedDrafts: result.skippedDrafts });
    } catch (error) {
      setFileError(error instanceof Error ? error.message : "Couldn't read that file.");
    }
  }

  async function confirmImport() {
    if (!pending) return;
    setBusy(true);
    try {
      if (mode === "add") {
        await insertImported(pending.fresh);
        toast.success(`Imported ${pending.fresh.length} ${pending.fresh.length === 1 ? "workout" : "workouts"}.`);
      } else {
        const existing = await queryClient.fetchQuery(sessionsQuery);
        const oldIds = existing.filter((s) => s.status === "completed").map((s) => s.id);
        // New rows go in first, so a failed import never leaves the diary empty.
        await insertImported(pending.all);
        await deleteSessions(oldIds);
        toast.success(`Replaced your history with ${pending.all.length} imported ${pending.all.length === 1 ? "workout" : "workouts"}.`);
      }
      setPending(null);
    } catch (error) {
      toast.error(error instanceof Error ? `Import stopped: ${error.message}` : "Import failed.");
    } finally {
      await queryClient.invalidateQueries({ queryKey: sessionsQuery.queryKey });
      setBusy(false);
    }
  }

  const count = pending ? (mode === "add" ? pending.fresh.length : pending.all.length) : 0;
  const canConfirm = pending !== null && count > 0 && (mode === "add" || confirmText.trim().toUpperCase() === "REPLACE");

  return (
    <section className="rounded-xl border bg-card p-5" aria-labelledby="data-heading">
      <h2 id="data-heading" className="text-lg font-bold">
        Backup
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Your diary is stored in your account. Export a JSON copy, or import one you exported earlier. An import
        is checked first and nothing changes until you confirm.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button type="button" variant="outline" disabled={busy} onClick={() => void exportData()}>
          <Download /> Export JSON
        </Button>
        <Button type="button" variant="outline" disabled={busy} onClick={() => fileInput.current?.click()}>
          <Upload /> Import JSON
        </Button>
        <input ref={fileInput} type="file" accept="application/json,.json" className="sr-only" aria-label="Import file" onChange={(e) => void onFile(e.target.files?.[0])} />
      </div>
      {fileError && (
        <p role="alert" className="mt-3 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {fileError} Nothing was imported.
        </p>
      )}

      <Dialog open={pending !== null} onOpenChange={(open) => !open && !busy && setPending(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Import workouts?</DialogTitle>
            <DialogDescription>
              {pending?.fileName} passed validation: {pending?.all.length ?? 0} completed{" "}
              {pending?.all.length === 1 ? "workout" : "workouts"}, {pending?.duplicates ?? 0} already in your diary
              {pending && pending.skippedDrafts > 0 ? `, ${pending.skippedDrafts} unfinished draft left out` : ""}.
            </DialogDescription>
          </DialogHeader>

          <RadioGroup value={mode} onValueChange={(value) => setMode(value === "replace" ? "replace" : "add")} className="gap-3">
            <div className="flex items-start gap-3">
              <RadioGroupItem value="add" id="import-add" className="mt-1" />
              <Label htmlFor="import-add" className="font-normal leading-snug">
                <span className="block font-medium">Add {pending?.fresh.length ?? 0} new workouts</span>
                <span className="block text-muted-foreground">Keeps everything you have. Exact duplicates are skipped; existing workouts are never changed.</span>
              </Label>
            </div>
            <div className="flex items-start gap-3">
              <RadioGroupItem value="replace" id="import-replace" className="mt-1" />
              <Label htmlFor="import-replace" className="font-normal leading-snug">
                <span className="block font-medium">Replace my saved workouts</span>
                <span className="block text-muted-foreground">Deletes all your completed workouts and keeps only the {pending?.all.length ?? 0} from this file.</span>
              </Label>
            </div>
          </RadioGroup>

          {mode === "replace" && (
            <div className="space-y-2">
              <Label htmlFor="replace-confirm">Type REPLACE to confirm deleting your current history</Label>
              <Input id="replace-confirm" className="h-11" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoComplete="off" />
            </div>
          )}
          {mode === "add" && pending?.fresh.length === 0 && (
            <p className="text-sm text-muted-foreground">Everything in this file is already in your diary.</p>
          )}

          <DialogFooter>
            <Button type="button" variant="ghost" disabled={busy} onClick={() => setPending(null)}>
              Cancel
            </Button>
            <Button type="button" variant={mode === "replace" ? "destructive" : "default"} disabled={busy || !canConfirm} onClick={() => void confirmImport()}>
              {busy ? "Importing…" : mode === "replace" ? "Replace and import" : `Import ${count}`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
