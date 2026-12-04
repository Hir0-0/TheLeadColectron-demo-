import { useTranslation } from "react-i18next";
import { RotateCcw } from "lucide-react";
import { CATEGORIES, LEAD_STATUSES, type LeadStatus } from "@/lib/leads";
import { useLeadStore } from "@/store/useLeadStore";

export function FiltersSidebar({ hasRatings }: { hasRatings: boolean }) {
  const { t } = useTranslation();
  const s = useLeadStore();

  const opportunityToggles = [
    { key: "fNoSite", label: t("noSite") },
    { key: "fNoInstagram", label: t("noInstagram") },
    { key: "fWhatsapp", label: t("hasWhatsapp") },
  ] as const;

  const channelToggles = [
    { key: "fPhone", label: t("hasPhone") },
    { key: "fInstagram", label: t("hasInstagram") },
    { key: "fSite", label: t("hasSite") },
  ] as const;

  return (
    <aside className="panel h-fit p-4 lg:sticky lg:top-24">
      <h2 className="prompt mono mb-4 text-xs font-bold uppercase tracking-[0.14em] text-foreground">
        {t("filters")}
      </h2>

      {/* Dual Lead Score Profile Switcher */}
      <div className="mb-4">
        <label className="mono mb-1.5 block text-[11px] uppercase tracking-wider text-muted-foreground">
          {t("scoreProfileLabel")}
        </label>
        <div className="grid grid-cols-2 overflow-hidden border border-border">
          {(["opportunity", "completeness"] as const).map((profile) => (
            <button
              key={profile}
              type="button"
              onClick={() => s.set("scoreProfile", profile)}
              className={`mono px-2 py-1.5 text-[11px] font-bold uppercase transition-colors ${
                s.scoreProfile === profile
                  ? "bg-gold text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {profile === "opportunity" ? t("profileOpportunity") : t("profileCompleteness")}
            </button>
          ))}
        </div>
      </div>

      {/* Local quick filter */}
      <div className="mb-4">
        <label className="mb-1.5 block text-xs text-muted-foreground">{t("filterResults")}</label>
        <input
          className="field w-full"
          placeholder={t("filterResultsPh")}
          value={s.localQuery}
          onChange={(e) => s.set("localQuery", e.target.value)}
        />
      </div>

      {/* Min score slider */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{t("minScore")}</span>
          <span className="text-foreground">{s.minScore}</span>
        </div>
        <input
          type="range"
          min={0}
          max={90}
          step={5}
          value={s.minScore}
          onChange={(e) => s.set("minScore", Number(e.target.value))}
          className="w-full accent-[var(--gold)]"
        />
      </div>

      {/* Min rating slider */}
      <div className="mt-4 space-y-1.5">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>{t("minRating")}</span>
          <span className="text-foreground">{s.minRating.toFixed(1)}</span>
        </div>
        <input
          type="range"
          min={0}
          max={5}
          step={0.5}
          disabled={!hasRatings}
          value={s.minRating}
          onChange={(e) => s.set("minRating", Number(e.target.value))}
          className="w-full accent-[var(--gold)] disabled:opacity-40"
        />
      </div>

      {/* Designer opportunity toggles */}
      <div className="mt-4 border-t border-border pt-3">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-gold">
          {t("opportunityFilters")}
        </p>
        <div className="space-y-2">
          {opportunityToggles.map((tg) => (
            <label key={tg.key} className="flex cursor-pointer items-center gap-2 text-xs sm:text-sm">
              <input
                type="checkbox"
                className="h-4 w-4 accent-[var(--gold)]"
                checked={s[tg.key]}
                onChange={(e) => {
                  const checked = e.target.checked;
                  s.set(tg.key, checked);
                  if (checked && tg.key === "fNoSite") s.set("fSite", false);
                  if (checked && tg.key === "fNoInstagram") s.set("fInstagram", false);
                }}
              />
              {tg.label}
            </label>
          ))}
        </div>
      </div>

      {/* Standard channel toggles */}
      <div className="mt-4 space-y-2 border-t border-border pt-3">
        {channelToggles.map((tg) => (
          <label key={tg.key} className="flex cursor-pointer items-center gap-2 text-xs sm:text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[var(--gold)]"
              checked={s[tg.key]}
              onChange={(e) => {
                const checked = e.target.checked;
                s.set(tg.key, checked);
                if (checked && tg.key === "fSite") s.set("fNoSite", false);
                if (checked && tg.key === "fInstagram") s.set("fNoInstagram", false);
              }}
            />
            {tg.label}
          </label>
        ))}
      </div>

      {/* Category & CRM Status */}
      <div className="mt-4 space-y-3 border-t border-border pt-3">
        <div>
          <label className="mb-1.5 block text-xs text-muted-foreground">{t("category")}</label>
          <select
            className="field w-full"
            value={s.fCategory}
            onChange={(e) => s.set("fCategory", e.target.value)}
          >
            <option value="all">{t("all")}</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t(`cat.${c}`)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-xs text-muted-foreground">{t("status")}</label>
          <select
            className="field w-full"
            value={s.fStatus}
            onChange={(e) => s.set("fStatus", e.target.value as "all" | LeadStatus)}
          >
            <option value="all">{t("all")}</option>
            {LEAD_STATUSES.map((st) => (
              <option key={st} value={st}>
                {t(`leadStatus.${st}`)}
              </option>
            ))}
          </select>
        </div>
      </div>

      <button onClick={s.clearFilters} className="btn-ghost-gold mt-5 w-full px-3 py-2 text-xs">
        <RotateCcw className="mr-1.5 inline h-3.5 w-3.5" />
        {t("clearFilters")}
      </button>
    </aside>
  );
}
