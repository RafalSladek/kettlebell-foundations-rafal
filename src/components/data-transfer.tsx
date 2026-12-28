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
import { useT } from "@/lib/i18n";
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
  const t = useT();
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
      toast.success(t("Exported workouts: {n}.", { n: sessions.length }));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t("Export failed. Nothing was downloaded."));
    } finally {
      setBusy(false);
    }
  }

  async function onFile(file: File | undefined) {
    if (fileInput.current) fileInput.current.value = "";
    if (!file) return;
    setFileError(null);
    if (file.size > MAX_IMPORT_BYTES) {
      setFileError(t("The file is too large (5 MB maximum)."));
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
      setFileError(error instanceof Error ? error.message : t("Couldn't read that file."));
    }
  }

  async function confirmImport() {
    if (!pending) return;
    setBusy(true);
    try {
      if (mode === "add") {
        await insertImported(pending.fresh);
        toast.success(t("Imported workouts: {n}.", { n: pending.fresh.length }));
      } else {
        const existing = await queryClient.fetchQuery(sessionsQuery);
        const oldIds = existing.filter((s) => s.status === "completed").map((s) => s.id);
        // New rows go in first, so a failed import never leaves the diary empty.
        await insertImported(pending.all);
        await deleteSessions(oldIds);
        toast.success(t("Replaced your history with imported workouts: {n}.", { n: pending.all.length }));
      }
      setPending(null);
    } catch (error) {
      toast.error(error instanceof Error ? t("Import stopped: {message}", { message: error.message }) : t("Import failed."));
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
        {t("Backup")}
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {t("Your diary is stored in your account. Export a JSON copy, or import one you exported earlier. An import is checked first and nothing changes until you confirm.")}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button type="button" variant="outline" disabled={busy} onClick={() => void exportData()}>
          <Download /> {t("Export JSON")}
        </Button>
        <Button type="button" variant="outline" disabled={busy} onClick={() => fileInput.current?.click()}>
          <Upload /> {t("Import JSON")}
        </Button>
        <input ref={fileInput} type="file" accept="application/json,.json" className="sr-only" aria-label={t("Import file")} onChange={(e) => void onFile(e.target.files?.[0])} />
      </div>
      {fileError && (
        <p role="alert" className="mt-3 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {fileError} {t("Nothing was imported.")}
        </p>
      )}

      <Dialog open={pending !== null} onOpenChange={(open) => !open && !busy && setPending(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("Import workouts?")}</DialogTitle>
            <DialogDescription>
              {t("{file} passed validation.", { file: pending?.fileName ?? "" })}{" "}
              {t("Completed workouts: {total}, already in your diary: {duplicates}.", { total: pending?.all.length ?? 0, duplicates: pending?.duplicates ?? 0 })}
              {pending && pending.skippedDrafts > 0 ? ` ${t("Unfinished drafts left out: {n}.", { n: pending.skippedDrafts })}` : ""}
            </DialogDescription>
          </DialogHeader>

          <RadioGroup value={mode} onValueChange={(value) => setMode(value === "replace" ? "replace" : "add")} className="gap-3">
            <div className="flex items-start gap-3">
              <RadioGroupItem value="add" id="import-add" className="mt-1" />
              <Label htmlFor="import-add" className="font-normal leading-snug">
                <span className="block font-medium">{t("Add new workouts: {n}", { n: pending?.fresh.length ?? 0 })}</span>
                <span className="block text-muted-foreground">{t("Keeps everything you have. Exact duplicates are skipped; existing workouts are never changed.")}</span>
              </Label>
            </div>
            <div className="flex items-start gap-3">
              <RadioGroupItem value="replace" id="import-replace" className="mt-1" />
              <Label htmlFor="import-replace" className="font-normal leading-snug">
                <span className="block font-medium">{t("Replace my saved workouts")}</span>
                <span className="block text-muted-foreground">{t("Deletes all your completed workouts and keeps only the ones from this file: {n}.", { n: pending?.all.length ?? 0 })}</span>
              </Label>
            </div>
          </RadioGroup>

          {mode === "replace" && (
            <div className="space-y-2">
              <Label htmlFor="replace-confirm">{t("Type REPLACE to confirm deleting your current history")}</Label>
              <Input id="replace-confirm" className="h-11" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} autoComplete="off" />
            </div>
          )}
          {mode === "add" && pending?.fresh.length === 0 && (
            <p className="text-sm text-muted-foreground">{t("Everything in this file is already in your diary.")}</p>
          )}

          <DialogFooter>
            <Button type="button" variant="ghost" disabled={busy} onClick={() => setPending(null)}>
              {t("Cancel")}
            </Button>
            <Button type="button" variant={mode === "replace" ? "destructive" : "default"} disabled={busy || !canConfirm} onClick={() => void confirmImport()}>
              {busy ? t("Importing…") : mode === "replace" ? t("Replace and import") : t("Import {n}", { n: count })}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
