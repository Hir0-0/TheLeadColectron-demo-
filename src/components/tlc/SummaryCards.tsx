import { useTranslation } from "react-i18next";
import { computeLeadScore, type Lead } from "@/lib/leads";
import { useLeadStore } from "@/store/useLeadStore";

export function SummaryCards({ leads }: { leads: Lead[] }) {
  const { t } = useTranslation();
  const scoreProfile = useLeadStore((s) => s.scoreProfile);
  const total = leads.length;
  const pct = (n: number) => (total ? `${Math.round((n / total) * 100)}%` : "0%");

  const scored = leads.map((l) => computeLeadScore(l, scoreProfile));
  const hotCount = scored.filter((s) => s.tier === "hot").length;
  const avgScore = total
    ? Math.round(scored.reduce((acc, s) => acc + s.score, 0) / total)
    : 0;

  const rated = leads.filter((l) => l.nota !== null);
  const avgRating = rated.length
    ? (rated.reduce((a, l) => a + (l.nota ?? 0), 0) / rated.length).toFixed(1)
    : null;

  const cards = [
    { label: t("totalLeads"), value: String(total) },
    { label: t("hotLeads"), value: String(hotCount) },
    {
      label: scoreProfile === "opportunity" ? t("withoutSite") : t("withSite"),
      value: pct(
        leads.filter((l) => (scoreProfile === "opportunity" ? !l.site : Boolean(l.site))).length,
      ),
    },
    {
      label: avgRating ? t("avgRating") : t("avgScore"),
      value: avgRating ?? `${avgScore}/100`,
    },
  ];

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map((c) => (
        <div key={c.label} className="card-constructivist p-4">
          <p className="prompt mono text-[11px] uppercase tracking-[0.12em] text-muted-foreground">
            {c.label}
          </p>
          <p className="gold-text mt-2 font-display text-3xl font-bold tracking-tight">
            {c.value}
          </p>
        </div>
      ))}
    </div>
  );
}
