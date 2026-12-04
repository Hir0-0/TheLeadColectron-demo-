import { useEffect, useState, type FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { Instagram, Layers, Loader2, MapPin, Search } from "lucide-react";
import { CATEGORIES, REGIONS } from "@/lib/leads";
import { fetchCitiesByUf } from "@/lib/ibge";
import { BRAZIL_STATES, type RadiusLevel } from "@/lib/osmSearch";
import { useLeadStore } from "@/store/useLeadStore";

export function SearchBar() {
  const { t } = useTranslation();
  const s = useLeadStore();
  const [cities, setCities] = useState<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    if (s.region === "all") {
      setCities([]);
      return;
    }
    void fetchCitiesByUf(s.region).then((list) => {
      if (!cancelled) setCities(list);
    });
    return () => {
      cancelled = true;
    };
  }, [s.region]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void s.runSearch({ onlyInstagram: false });
  };

  return (
    <section className="panel p-4">
      <form
        onSubmit={handleSubmit}
        className="grid gap-3 md:grid-cols-2 lg:grid-cols-[1.2fr_0.85fr_0.9fr_1fr_0.85fr_auto]"
      >
        <input
          className="field w-full"
          placeholder={t("keywordPh")}
          value={s.keyword}
          onChange={(e) => s.set("keyword", e.target.value)}
          aria-label={t("keyword")}
        />
        <select
          className="field w-full"
          value={s.niche}
          onChange={(e) => s.set("niche", e.target.value)}
          aria-label={t("niche")}
        >
          <option value="all">
            {t("niche")}: {t("all")}
          </option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {t(`cat.${c}`)}
            </option>
          ))}
        </select>
        <select
          className="field w-full"
          value={s.region}
          onChange={(e) => s.set("region", e.target.value)}
          aria-label={t("region")}
        >
          <option value="all">
            {t("region")}: {t("all")}
          </option>
          {REGIONS.map((r) => (
            <option key={r} value={r}>
              {r} — {BRAZIL_STATES[r]?.name ?? r}
            </option>
          ))}
        </select>
        <div>
          <input
            className="field w-full"
            list="ibge-cities-list"
            placeholder={t("cityPh")}
            value={s.city}
            onChange={(e) => s.set("city", e.target.value)}
            aria-label={t("city")}
          />
          <datalist id="ibge-cities-list">
            {cities.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </div>
        <select
          className="field w-full"
          value={s.radiusLevel}
          onChange={(e) => s.set("radiusLevel", e.target.value as RadiusLevel)}
          aria-label={t("radius")}
        >
          <option value="compact">{t("radiusCompact")}</option>
          <option value="city">{t("radiusCity")}</option>
          <option value="metro">{t("radiusMetro")}</option>
        </select>
        <button
          type="submit"
          disabled={s.searching}
          className="btn-gold px-5 py-2 text-sm whitespace-nowrap"
        >
          {s.searching ? (
            <>
              <Loader2 className="mr-1.5 inline h-4 w-4 animate-spin" />
              {t("searching")}
            </>
          ) : (
            <>
              <Search className="mr-1.5 inline h-4 w-4" />
              {t("search")}
            </>
          )}
        </button>
      </form>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3">
        <label className="flex cursor-pointer items-center gap-2 text-xs sm:text-sm text-muted-foreground">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[var(--gold)]"
            checked={s.appendMode}
            onChange={(e) => s.set("appendMode", e.target.checked)}
          />
          <Layers className="h-3.5 w-3.5 text-gold" />
          {t("appendMode")}
        </label>

        <label className="flex cursor-pointer items-center gap-2 text-xs sm:text-sm text-muted-foreground">
          <input
            type="checkbox"
            className="h-4 w-4 accent-[var(--gold)]"
            checked={s.igEnabled}
            onChange={(e) => s.set("igEnabled", e.target.checked)}
          />
          {t("onlyInstagramHint")}
        </label>

        <button
          type="button"
          disabled={!s.igEnabled || s.searching}
          onClick={() => void s.runSearch({ onlyInstagram: true })}
          className="btn-ghost-gold px-3 py-1.5 text-xs"
        >
          <Instagram className="mr-1.5 inline h-3.5 w-3.5" />
          {t("searchInstagram")}
        </button>

        {s.sourceLabel && (
          <span className="ml-auto flex items-center gap-1.5 text-xs text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 text-gold" />
            <span>
              {t("source")}: <strong className="font-medium text-foreground">{s.sourceLabel}</strong>
            </span>
          </span>
        )}
      </div>
    </section>
  );
}
