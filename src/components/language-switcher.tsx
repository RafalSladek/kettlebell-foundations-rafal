import { LANG_NAMES, LANGS, setLang, useLang, useT, type Lang } from "@/lib/i18n";

/** A native select: keyboard and screen-reader support come from the browser. */
export function LanguageSwitcher() {
  const lang = useLang();
  const t = useT();
  return (
    <select
      value={lang}
      onChange={(event) => setLang(event.target.value as Lang)}
      aria-label={t("Language")}
      className="h-9 rounded-md border bg-background px-1.5 text-sm font-medium"
    >
      {LANGS.map((code) => (
        <option key={code} value={code} title={LANG_NAMES[code]}>
          {code.toUpperCase()}
        </option>
      ))}
    </select>
  );
}
