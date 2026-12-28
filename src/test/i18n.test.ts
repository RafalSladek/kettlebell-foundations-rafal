import { describe, expect, it } from "vitest";

import { translate } from "@/lib/i18n";
import { EXERCISES, LIBRARY, ROADMAP, TUTORIALS, WARMUP_STEPS, WORKOUTS } from "@/lib/program";
import { MESSAGES } from "@/lib/translations";

const known = new Set(Object.keys(MESSAGES));
const placeholders = (text: string) => [...new Set(text.match(/\{\w+\}/g) ?? [])].sort();

describe("translations", () => {
  it("cover all training content", () => {
    const content = [
      ...Object.values(EXERCISES).flatMap((e) => [e.name, e.region]),
      ...TUTORIALS.flatMap((t) => [...t.cues, ...t.mistakes, t.startWeight]),
      ...WARMUP_STEPS.flatMap((s) => [s.title, s.detail]),
      ...ROADMAP.flatMap((r) => [r.weeks, r.title, r.detail]),
      ...LIBRARY.flatMap((i) => [i.name, ...(i.caution ? [i.caution] : [])]),
      ...Object.values(WORKOUTS).map((w) => w.name),
    ];
    expect(content.filter((text) => !known.has(text))).toEqual([]);
  });

  it("keep the same placeholders as the English text", () => {
    for (const [key, entry] of Object.entries(MESSAGES)) {
      for (const value of entry) {
        const forms = typeof value === "string" ? [value] : Object.values(value);
        for (const form of forms) expect([key, placeholders(form)]).toEqual([key, placeholders(key)]);
      }
    }
  });

  it("pick Polish, German and English plural forms", () => {
    const sets = (n: number) => translate("pl", "{n} sets", { n });
    expect([1, 2, 5, 22].map(sets)).toEqual(["1 seria", "2 serie", "5 serii", "22 serie"]);
    expect(translate("de", "{n} sets", { n: 1 })).toBe("1 Satz");
    expect(translate("en", "{n} sets", { n: 1 })).toBe("1 set");
    expect(translate("en", "{n} sets", { n: 0 })).toBe("0 sets");
  });
});
