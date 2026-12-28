import { useEffect, useState } from "react";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const PRESETS = [60, 90, 120];

function clock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Counts up from the last completed set. The target is a guide: rest longer whenever needed. */
export function RestTimer({ startedAt, onStop }: { startedAt: number | null; onStop: () => void }) {
  const t = useT();
  const [target, setTarget] = useState(90);
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (startedAt === null) return;
    const tick = () => setNow(Date.now());
    tick();
    const handle = setInterval(tick, 250);
    return () => clearInterval(handle);
  }, [startedAt]);

  if (startedAt === null) return null;
  const elapsed = Math.max(0, (now - startedAt) / 1000);
  const reached = elapsed >= target;

  return (
    <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 px-3 md:bottom-4" role="timer" aria-label={t("Rest timer")}>
      <div className="mx-auto max-w-xl overflow-hidden rounded-xl border bg-popover shadow-lg">
        <div className="h-1 bg-muted">
          <div className="h-full bg-primary transition-[width] duration-300" style={{ width: `${Math.min(100, (elapsed / target) * 100)}%` }} />
        </div>
        <div className="flex items-center gap-3 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs text-muted-foreground">{reached ? t("Rest target reached — go when ready") : t("Rest")}</p>
            <p className={cn("font-display text-2xl font-bold tabular-nums", reached && "text-primary")}>
              {clock(elapsed)} <span className="text-sm font-medium text-muted-foreground">/ {clock(target)}</span>
            </p>
          </div>
          <div className="flex shrink-0 gap-1" role="group" aria-label={t("Rest target")}>
            {PRESETS.map((seconds) => (
              <Button key={seconds} type="button" size="sm" variant={target === seconds ? "secondary" : "ghost"} className="px-2 tabular-nums" onClick={() => setTarget(seconds)}>
                {seconds}s
              </Button>
            ))}
          </div>
          <Button type="button" size="icon" variant="ghost" aria-label={t("Stop rest timer")} className="shrink-0" onClick={onStop}>
            <X />
          </Button>
        </div>
      </div>
    </div>
  );
}
