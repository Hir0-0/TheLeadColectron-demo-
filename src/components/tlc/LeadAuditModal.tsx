import { useState } from "react";
import {
  Activity,
  ExternalLink,
  Link2,
  Loader2,
  Lock,
  RefreshCw,
  ShieldAlert,
  X,
} from "lucide-react";
import { toast } from "sonner";
import type { Lead } from "@/lib/leads";
import { runLeadSiteAudit } from "@/lib/siteAudit";
import { fetchDataForSeoBacklinks, type BacklinksSnapshot } from "@/lib/keywordResearch";
import { useLeadStore } from "@/store/useLeadStore";

function scoreTone(score: number | null): string {
  if (score === null) return "border-border text-muted-foreground";
  if (score >= 85) return "border-[#54D930] bg-[#54D930]/15 text-[#1a1d18] dark:text-[#54D930]";
  if (score >= 55) return "border-[#F2A03D] bg-[#F2A03D]/15 text-[#1a1d18] dark:text-[#F2A03D]";
  return "border-[#F25430] bg-[#F25430]/15 text-[#1a1d18] dark:text-[#F25430]";
}

export function LeadAuditModal({
  lead,
  onClose,
  onOpenApiSettings,
  onOpenReport,
}: {
  lead: Lead;
  onClose: () => void;
  onOpenApiSettings: () => void;
  onOpenReport: () => void;
}) {
  const {
    leadAudits,
    setLeadAudit,
    pageSpeedKey,
    apiSettings,
    dataForSeoSettings,
  } = useLeadStore();

  const existing = leadAudits[lead.id] ?? lead.audit ?? null;
  const [strategy, setStrategy] = useState<"mobile" | "desktop">(existing?.strategy ?? "mobile");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [backlinks, setBacklinks] = useState<BacklinksSnapshot | null>(null);
  const [loadingBacklinks, setLoadingBacklinks] = useState(false);

  const effectiveKey = pageSpeedKey || apiSettings.googlePlacesApiKey || "";

  const handleRunAudit = async (forceRefresh = false) => {
    if (!lead.site) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const result = await runLeadSiteAudit({
        url: lead.site,
        strategy,
        apiKey: effectiveKey,
        forceRefresh,
      });
      setLeadAudit(lead.id, result);
      toast.success(`Auditoria ${strategy} concluída para ${lead.nome}.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erro ao auditar o site.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleBacklinks = async () => {
    if (!lead.site) return;
    if (!dataForSeoSettings.enabled) {
      toast.info("Configure credenciais DataForSEO em APIs → DataForSEO & MCP para consultar backlinks.");
      onOpenApiSettings();
      return;
    }
    setLoadingBacklinks(true);
    try {
      const snap = await fetchDataForSeoBacklinks(dataForSeoSettings, lead.site);
      setBacklinks(snap);
      toast.success(`Backlinks carregados para ${snap.domain}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao consultar backlinks.");
    } finally {
      setLoadingBacklinks(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/85 p-4 backdrop-blur-sm">
      <div className="panel flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-gold" />
            <div>
              <h3 className="prompt mono text-xs font-bold uppercase tracking-[0.12em]">
                Site Audit & PageSpeed · {lead.nome}
              </h3>
              {lead.site && (
                <a
                  href={lead.site}
                  target="_blank"
                  rel="noreferrer"
                  className="mono text-[11px] text-gold hover:underline"
                >
                  {lead.site} <ExternalLink className="inline h-3 w-3" />
                </a>
              )}
            </div>
          </div>
          <button onClick={onClose} aria-label="Fechar" className="text-muted-foreground hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-sm">
          {!lead.site ? (
            <div className="border border-gold bg-surface-2 p-4 text-xs">
              <p className="font-semibold text-foreground">Este lead não possui site cadastrado.</p>
              <p className="mt-1 text-muted-foreground">
                Isso representa uma oportunidade direta para proposta de criação de site institucional/landing page.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex border border-border">
                  {(["mobile", "desktop"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStrategy(st)}
                      className={`mono px-3 py-1.5 text-[11px] font-bold uppercase ${
                        strategy === st
                          ? "bg-gold text-primary-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleRunAudit(Boolean(existing))}
                  className="btn-gold px-3.5 py-1.5 text-xs"
                >
                  {loading ? (
                    <Loader2 className="mr-1.5 inline h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="mr-1.5 inline h-3.5 w-3.5" />
                  )}
                  {existing ? "Reauditar (PageSpeed)" : "Executar Site Audit"}
                </button>

                <button
                  type="button"
                  disabled={loadingBacklinks}
                  onClick={() => void handleBacklinks()}
                  className="btn-ghost-gold px-3 py-1.5 text-xs"
                >
                  {loadingBacklinks ? (
                    <Loader2 className="mr-1.5 inline h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Link2 className="mr-1.5 inline h-3.5 w-3.5" />
                  )}
                  Backlinks (DataForSEO)
                </button>
              </div>

              {errorMsg && (
                <div className="border border-destructive bg-destructive/10 p-3 text-xs text-foreground">
                  <p className="font-semibold text-destructive">{errorMsg}</p>
                  <button
                    type="button"
                    onClick={onOpenApiSettings}
                    className="mono mt-2 border border-gold px-2.5 py-1 text-[11px] uppercase text-gold"
                  >
                    Abrir configurações de API
                  </button>
                </div>
              )}

              {existing ? (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      { label: "Performance", value: existing.performance },
                      { label: "SEO", value: existing.seo },
                      { label: "Acessibilidade", value: existing.accessibility },
                      { label: "Boas Práticas", value: existing.bestPractices },
                    ].map((m) => (
                      <div key={m.label} className={`border p-3 ${scoreTone(m.value)}`}>
                        <p className="mono text-[10px] uppercase tracking-wider opacity-80">{m.label}</p>
                        <p className="mt-1 font-display text-2xl font-bold">
                          {m.value !== null ? `${m.value}` : "—"}
                          <span className="text-xs font-normal opacity-75">/100</span>
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2 border border-border bg-surface-2 p-3 text-xs sm:grid-cols-4">
                    <div>
                      <span className="mono block text-[10px] uppercase text-muted-foreground">HTTPS</span>
                      <span className="mono font-bold">
                        {existing.isHttps ? (
                          <span className="text-[#54D930]">
                            <Lock className="mr-1 inline h-3 w-3" /> Seguro
                          </span>
                        ) : (
                          <span className="text-destructive">
                            <ShieldAlert className="mr-1 inline h-3 w-3" /> Sem SSL
                          </span>
                        )}
                      </span>
                    </div>
                    <div>
                      <span className="mono block text-[10px] uppercase text-muted-foreground">LCP</span>
                      <span className="mono font-bold">
                        {existing.lcpMs !== null ? `${(existing.lcpMs / 1000).toFixed(2)}s` : "—"}
                      </span>
                    </div>
                    <div>
                      <span className="mono block text-[10px] uppercase text-muted-foreground">TBT</span>
                      <span className="mono font-bold">
                        {existing.tbtMs !== null ? `${existing.tbtMs} ms` : "—"}
                      </span>
                    </div>
                    <div>
                      <span className="mono block text-[10px] uppercase text-muted-foreground">CLS</span>
                      <span className="mono font-bold">
                        {existing.cls !== null ? existing.cls : "—"}
                      </span>
                    </div>
                  </div>

                  {existing.topIssues.length > 0 && (
                    <div className="border border-border bg-surface-2 p-4">
                      <p className="prompt mono mb-2 text-[11px] font-bold uppercase tracking-[0.12em]">
                        Principais Gargalos Encontrados
                      </p>
                      <ul className="space-y-2 text-xs">
                        {existing.topIssues.map((issue) => (
                          <li
                            key={issue.id}
                            className="flex items-center justify-between gap-2 border-b border-border/60 pb-1.5 last:border-none"
                          >
                            <span>{issue.title}</span>
                            <span className="mono shrink-0 text-[11px] text-gold">
                              {issue.displayValue ?? (issue.score !== null ? `${issue.score}/100` : "")}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              ) : (
                !loading && (
                  <p className="mono border border-border bg-surface-2 p-4 text-xs text-muted-foreground">
                    Clique em &ldquo;Executar Site Audit&rdquo; para rodar uma auditoria Lighthouse real via Google PageSpeed Insights (resultado salvo em cache por 24h).
                  </p>
                )
              )}

              {backlinks && (
                <div className="border border-border bg-surface-2 p-4">
                  <p className="prompt mono mb-2 text-[11px] font-bold uppercase tracking-[0.12em]">
                    Backlinks · {backlinks.domain} (DataForSEO)
                  </p>
                  <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                    <div>
                      <span className="mono block text-[10px] text-muted-foreground">Rank</span>
                      <strong className="mono">{backlinks.rank ?? "—"}</strong>
                    </div>
                    <div>
                      <span className="mono block text-[10px] text-muted-foreground">Backlinks</span>
                      <strong className="mono">{backlinks.backlinks ?? "—"}</strong>
                    </div>
                    <div>
                      <span className="mono block text-[10px] text-muted-foreground">Domínios Ref.</span>
                      <strong className="mono">{backlinks.referringDomains ?? "—"}</strong>
                    </div>
                    <div>
                      <span className="mono block text-[10px] text-muted-foreground">Quebrados</span>
                      <strong className="mono">{backlinks.brokenBacklinks ?? "—"}</strong>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex justify-between gap-2 border-t border-border px-5 py-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenReport();
            }}
            className="btn-ghost-gold px-3 py-2 text-xs"
          >
            Gerar Relatório Diagnóstico
          </button>
          <button onClick={onClose} className="btn-gold px-4 py-2 text-xs">
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
