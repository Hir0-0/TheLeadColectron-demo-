import { useTranslation } from "react-i18next";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  Bot,
  Copy,
  ExternalLink,
  FileText,
  Loader2,
  MapPin,
  MessageCircle,
  Scale,
  Search,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import {
  buildInstagramSearchUrl,
  computeLeadScore,
  LEAD_STATUSES,
  type Lead,
  type LeadStatus,
  type ScoreTier,
} from "@/lib/leads";
import { useLeadStore } from "@/store/useLeadStore";

const COLS = [
  { key: "score", label: "score" },
  { key: "nome", label: "name" },
  { key: "endereco", label: "address" },
  { key: "instagram", label: "instagram" },
  { key: "site", label: "site" },
  { key: "telefone", label: "phone" },
  { key: "nota", label: "rating" },
  { key: "categoria", label: "category" },
] as const;

const TIER_STYLES: Record<ScoreTier, string> = {
  hot: "border-[#54D930] bg-[#54D930]/20 text-[#1a1d18] dark:text-[#54D930]",
  warm: "border-[#F2A03D] bg-[#F2A03D]/20 text-[#1a1d18] dark:text-[#F2A03D]",
  cold: "border-border bg-surface-2 text-muted-foreground",
};

export function LeadsTable({
  leads,
  onSelectAi,
  onSelectAudit,
  onSelectCompare,
  onSelectReport,
}: {
  leads: Lead[];
  onSelectAi: (lead: Lead) => void;
  onSelectAudit: (lead: Lead) => void;
  onSelectCompare: (lead: Lead) => void;
  onSelectReport: (lead: Lead) => void;
}) {
  const { t } = useTranslation();
  const {
    loading,
    searching,
    scoreProfile,
    leadStatuses,
    leadAudits,
    sortKey,
    sortAsc,
    toggleSort,
    selected,
    toggleSelect,
    setSelection,
    removeLeads,
    setLeadStatus,
  } = useLeadStore();

  const isBusy = loading || searching;
  const allSelected = leads.length > 0 && leads.every((l) => selected.includes(l.id));

  const copyLead = async (l: Lead) => {
    const lines = [
      l.nome,
      l.endereco,
      l.telefone ? `Tel: ${l.telefone}` : null,
      l.whatsapp ? `WhatsApp: ${l.whatsapp}` : null,
      l.email ? `Email: ${l.email}` : null,
      l.instagram ? `Instagram: ${l.instagram}` : null,
      l.site ? `Site: ${l.site}` : null,
    ].filter(Boolean);

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      toast.success(t("copiedLead"));
    } catch {
      toast.error("Não foi possível copiar para a área de transferência.");
    }
  };

  return (
    <div className="panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <h3 className="prompt mono text-xs font-bold uppercase tracking-[0.12em]">
          {leads.length} {t("leads")}
        </h3>
        <div className="flex items-center gap-3">
          {selected.length > 0 && (
            <button
              type="button"
              onClick={() => removeLeads(selected)}
              className="mono flex items-center gap-1 border border-destructive px-2.5 py-1 text-[11px] font-bold uppercase text-destructive transition-colors hover:bg-destructive hover:text-destructive-foreground"
            >
              <Trash2 className="h-3 w-3" />
              {t("removeSelected")} ({selected.length})
            </button>
          )}
          <span className="mono text-xs text-muted-foreground">
            {selected.length} {t("selected")}
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1160px] text-sm">
          <thead>
            <tr className="border-b border-border bg-surface-2/80">
              <th className="w-10 px-3 py-2.5">
                <input
                  type="checkbox"
                  aria-label={t("selectAll")}
                  className="h-4 w-4 accent-[var(--gold)]"
                  checked={allSelected}
                  onChange={(e) => setSelection(e.target.checked ? leads.map((l) => l.id) : [])}
                />
              </th>
              {COLS.map((c) => (
                <th
                  key={c.key}
                  onClick={() => toggleSort(c.key)}
                  className="mono cursor-pointer whitespace-nowrap px-3 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground transition-colors hover:text-gold"
                >
                  {t(c.label)}
                  {sortKey === c.key &&
                    (sortAsc ? (
                      <ArrowUp className="ml-1 inline h-3 w-3 text-gold" />
                    ) : (
                      <ArrowDown className="ml-1 inline h-3 w-3 text-gold" />
                    ))}
                </th>
              ))}
              <th className="mono whitespace-nowrap px-3 py-2.5 text-left text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                {t("status")}
              </th>
              <th className="mono whitespace-nowrap px-3 py-2.5 text-right text-[11px] font-bold uppercase tracking-[0.1em] text-muted-foreground">
                {t("actions")}
              </th>
            </tr>
          </thead>
          <tbody>
            {!isBusy &&
              leads.map((l) => {
                const { score, tier, reasons } = computeLeadScore(l, scoreProfile);
                const status = leadStatuses[l.id] ?? "novo";
                const tierLabel =
                  tier === "hot"
                    ? t("tierHot")
                    : tier === "warm"
                      ? t("tierWarm")
                      : t("tierCold");

                return (
                  <tr
                    key={l.id}
                    className={`border-b border-border/60 transition-colors hover:bg-surface-2/60 ${
                      status === "descartado" ? "opacity-50" : ""
                    }`}
                  >
                    <td className="px-3 py-2.5">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-[var(--gold)]"
                        checked={selected.includes(l.id)}
                        onChange={() => toggleSelect(l.id)}
                      />
                    </td>

                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span
                        title={`${tierLabel} (${score}/100): ${reasons.join(" · ")}`}
                        className={`mono inline-flex items-center gap-1 border px-2 py-0.5 text-[11px] font-bold ${TIER_STYLES[tier]}`}
                      >
                        {score}
                        <span className="font-normal uppercase opacity-80">{tierLabel}</span>
                      </span>
                    </td>

                    <td className="px-3 py-2.5 font-semibold">
                      <div>{l.nome}</div>
                      {l.email && (
                        <a
                          href={`mailto:${l.email}`}
                          className="mono block text-[11px] font-normal text-muted-foreground hover:text-gold"
                        >
                          {l.email}
                        </a>
                      )}
                    </td>

                    <td className="max-w-[260px] px-3 py-2.5 text-xs text-muted-foreground">
                      <div className="flex items-start gap-1.5">
                        <span className="line-clamp-2">{l.endereco}</span>
                        {l.mapsUrl && (
                          <a
                            href={l.mapsUrl}
                            target="_blank"
                            rel="noreferrer"
                            title="Abrir no Google Maps"
                            className="mt-0.5 shrink-0 text-gold hover:text-gold-soft"
                          >
                            <MapPin className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-3 py-2.5">
                      {l.instagram ? (
                        <a
                          href={l.instagram}
                          target="_blank"
                          rel="noreferrer"
                          className="mono text-xs font-semibold text-gold hover:underline"
                        >
                          {t("open")} <ExternalLink className="inline h-3 w-3" />
                        </a>
                      ) : (
                        <a
                          href={buildInstagramSearchUrl(l.nome, l.endereco)}
                          target="_blank"
                          rel="noreferrer"
                          title="Pesquisar Instagram deste negócio"
                          className="mono inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-gold"
                        >
                          <Search className="h-3 w-3" />
                          {t("findIg")}
                        </a>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-3 py-2.5">
                      {l.site ? (
                        <a
                          href={l.site}
                          target="_blank"
                          rel="noreferrer"
                          className="mono text-xs font-semibold text-gold hover:underline"
                        >
                          {t("open")} <ExternalLink className="inline h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>

                    <td className="mono whitespace-nowrap px-3 py-2.5 text-xs text-muted-foreground">
                      <div className="flex items-center gap-1.5">
                        <span>{l.telefone ?? "—"}</span>
                        {l.whatsapp && (
                          <a
                            href={l.whatsapp}
                            target="_blank"
                            rel="noreferrer"
                            title="Abrir conversa no WhatsApp"
                            className="inline-flex items-center border border-[#54D930] bg-[#54D930]/20 p-1 text-[#1a1d18] transition-colors hover:bg-[#54D930] hover:text-[#0a0d0a] dark:text-[#54D930]"
                          >
                            <MessageCircle className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </td>

                    <td className="mono whitespace-nowrap px-3 py-2.5 text-xs">
                      {l.nota === null ? (
                        <span className="text-muted-foreground">—</span>
                      ) : (
                        <span>
                          {l.nota.toFixed(1)}
                          {l.avaliacoes !== null && (
                            <span className="ml-1 text-[11px] text-muted-foreground">
                              ({l.avaliacoes})
                            </span>
                          )}
                        </span>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-3 py-2.5">
                      <span className="mono border border-gold/60 bg-gold/10 px-2 py-0.5 text-[11px] font-semibold uppercase text-foreground">
                        {t(`cat.${l.categoria}`)}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-3 py-2.5">
                      <select
                        value={status}
                        onChange={(e) => setLeadStatus(l.id, e.target.value as LeadStatus)}
                        aria-label={`${t("status")} ${l.nome}`}
                        className="mono border border-border bg-surface-2 px-2 py-1 text-xs text-foreground outline-none focus:border-gold"
                      >
                        {LEAD_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {t(`leadStatus.${st}`)}
                          </option>
                        ))}
                      </select>
                    </td>

                    <td className="whitespace-nowrap px-3 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onSelectAi(l)}
                          title="IA & Abordagem (WhatsApp / Email / AI Visibility)"
                          className="border border-transparent p-1 text-muted-foreground transition-colors hover:border-gold hover:text-gold"
                        >
                          <Bot className="h-3.5 w-3.5" />
                        </button>
                        {l.site && (
                          <button
                            type="button"
                            onClick={() => onSelectAudit(l)}
                            title={
                              leadAudits[l.id]?.performance !== undefined &&
                              leadAudits[l.id]?.performance !== null
                                ? `Site Audit (Perf ${leadAudits[l.id]?.performance}/100)`
                                : "Executar Site Audit (PageSpeed)"
                            }
                            className={`border border-transparent p-1 transition-colors hover:border-gold hover:text-gold ${
                              leadAudits[l.id] ? "text-gold" : "text-muted-foreground"
                            }`}
                          >
                            <Activity className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onSelectCompare(l)}
                          title="Comparar com concorrentes locais"
                          className="border border-transparent p-1 text-muted-foreground transition-colors hover:border-gold hover:text-gold"
                        >
                          <Scale className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onSelectReport(l)}
                          title="Gerar Relatório Diagnóstico (PDF/HTML)"
                          className="border border-transparent p-1 text-muted-foreground transition-colors hover:border-gold hover:text-gold"
                        >
                          <FileText className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void copyLead(l)}
                          title="Copiar contato"
                          className="border border-transparent p-1 text-muted-foreground transition-colors hover:border-gold hover:text-gold"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeLeads([l.id])}
                          title="Remover lead"
                          className="border border-transparent p-1 text-muted-foreground transition-colors hover:border-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      {isBusy ? (
        <div className="mono flex items-center justify-center gap-2 px-4 py-12 text-xs text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin text-gold" />
          <span>{t("loadingLeads")}</span>
        </div>
      ) : (
        leads.length === 0 && (
          <p className="mono px-4 py-10 text-center text-xs text-muted-foreground">
            {t("noResults")}
          </p>
        )
      )}
    </div>
  );
}
