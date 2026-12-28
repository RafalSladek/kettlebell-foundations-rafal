import { useCallback, useSyncExternalStore } from "react";

import { EN_PLURALS, MESSAGES, type MessageKey, type Plural } from "@/lib/translations";

export const LANGS = ["en", "de", "pl"] as const;
export type Lang = (typeof LANGS)[number];
export const LANG_NAMES: Record<Lang, string> = { en: "English", de: "Deutsch", pl: "Polski" };

const STORAGE_KEY = "lang";

type Params = Record<string, string | number>;

function isLang(value: unknown): value is Lang {
  return LANGS.includes(value as Lang);
}

/** The saved choice, else the first browser language the app speaks, else English. */
function initialLang(): Lang {
  if (typeof window === "undefined") return "en";
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (isLang(saved)) return saved;
  } catch {
    // Blocked storage: fall through to the browser language.
  }
  const preferred = window.navigator.languages
    .map((value) => value.slice(0, 2).toLowerCase())
    .find(isLang);
  return preferred ?? "en";
}

let current: Lang = initialLang();
const listeners = new Set<() => void>();

export function getLang(): Lang {
  return current;
}

export function setLang(lang: Lang) {
  current = lang;
  try {
    window.localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // The choice then lasts until the page is closed.
  }
  listeners.forEach((listener) => listener());
}

/**
 * Translates a source (English) string. `{name}` placeholders are filled from params; plural
 * entries pick their form from `params.n`. Unknown strings come back unchanged.
 */
export function translate(lang: Lang, text: string, params: Params = {}): string {
  const key = text as MessageKey;
  const entry: string | Plural | undefined =
    lang === "en" ? EN_PLURALS[key] : MESSAGES[key]?.[lang === "de" ? 0 : 1];
  let out = text;
  if (typeof entry === "string") out = entry;
  else if (entry) {
    const form = new Intl.PluralRules(lang).select(Number(params["n"]));
    out = (entry as Partial<Record<Intl.LDMLPluralRule, string>>)[form] ?? entry.other;
  }
  return out.replace(/\{(\w+)\}/g, (match, name: string) => String(params[name] ?? match));
}

/** For code outside components. Screens use `useT` so they redraw when the language changes. */
export function t(text: MessageKey, params?: Params): string {
  return translate(current, text, params);
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useLang(): Lang {
  return useSyncExternalStore(subscribe, getLang, () => "en" as const);
}

export function useT() {
  const lang = useLang();
  return useCallback(
    // `string & {}` keeps autocomplete for keys while allowing training content held in data.
    (text: MessageKey | (string & {}), params?: Params) => translate(lang, text, params),
    [lang],
  );
}
