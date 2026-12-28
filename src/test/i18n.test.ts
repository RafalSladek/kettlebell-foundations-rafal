import { describe, expect, it } from "vitest";

import { translate } from "@/lib/i18n";
import { EXERCISES, LIBRARY, ROADMAP, TUTORIALS, WARMUP_STEPS, WORKOUTS } from "@/lib/program";
import { MESSAGES } from "@/lib/translations";

const known = new Set(Object.keys(MESSAGES));
const placeholders = (text: string) => [...new Set(text.match(/\{\w+\}/g) ?? [])].sort();

const sources = import.meta.glob<string>(["/src/**/*.{ts,tsx}", "!/src/test/**"], {
  query: "?raw",
  import: "default",
  eager: true,
});

/** String literals in the text argument of every translation call, including both ternary branches. */
function translatedLiterals(code: string): string[] {
  const found: string[] = [];
  const call = /(?<![\w.])(?:t|translateNow)\(|translate\(getLang\(\), /g;
  for (const match of code.matchAll(call)) {
    let depth = 0;
    let compared = false;
    for (let i = match.index + match[0].length; i < code.length; i += 1) {
      const char = code[i] ?? "";
      if (char === '"') {
        let end = i + 1;
        while (code[end] !== '"') end += code[end] === "\\" ? 2 : 1;
        if (!compared) found.push(JSON.parse(code.slice(i, end + 1)) as string);
        compared = false;
        i = end;
      } else if ("([{".includes(char)) depth += 1;
      else if (")]}".includes(char)) {
        if (depth === 0) break;
        depth -= 1;
      } else if (char === "," && depth === 0) break;
      else if (code.startsWith("===", i)) compared = true;
    }
  }
  return found;
}

describe("translations", () => {
  it("exist for every literal the screens translate", () => {
    const literals = Object.values(sources).flatMap(translatedLiterals);
    expect(literals.length).toBeGreaterThan(200);
    expect(literals.filter((text) => !known.has(text))).toEqual([]);
  });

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
