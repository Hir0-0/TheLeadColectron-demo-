import { Check, Minus, Scale, X } from "lucide-react";
import { computeLeadScore, type Lead } from "@/lib/leads";
import { useLeadStore } from "@/store/useLeadStore";

export function CompetitorCompareModal({
  lead,
  allLeads,
  onClose,
  onOpenReport,
}: {
  lead: Lead;
  allLeads: Lead[];
  onClose: () => void;
  onOpenReport: () => void;
}) {
  const { scoreProfile, leadAudits } = useLeadStore();

  // Rank top local competitors from same category (or all leads if few in same category)
  const sameCat = allLeads.filter((l) => l.id !== lead.id && l.categoria === lead.categoria);
  const pool = sameCat.length >= 2 ? sameCat : allLeads.filter((l) => l.id !== lead.id);

  const competitors = [...pool]
    .sort((a, b) => {
      const aStrength =
        (a.site ? 30 : 0) +
        (a.instagram ? 25 : 0) +
        (a.nota !== null ? a.nota * 10 : 0) +
        (a.avaliacoes !== null ? Math.min(a.avaliacoes, 200) / 10 : 0);
      const bStrength =
        (b.site ? 30 : 0) +
        (b.instagram ? 25 : 0) +
        (b.nota !== null ? b.nota * 10 : 0) +
        (b.avaliacoes !== null ? Math.min(b.avaliacoes, 200) / 10 : 0);
      return bStrength - aStrength;
    })
    .slice(0, 4);

  const rows = [lead, ...competitors];
  const competitorsWithSite = competitors.filter((c) => Boolean(c.site)).length;
  const competitorsWithIg = competitors.filter((c) => Boolean(c.instagram)).length;

  const gaps: string[] = [];
  if (!lead.site && competitorsWithSite > 0) {
    gaps.push(
      `${competitorsWithSite} dos ${competitors.length} principais concorrentes locais já possuem site próprio, enquanto ${lead.nome} ainda não tem.`,
    );
  }
  if (!lead.instagram && competitorsWithIg > 0) {
    gaps.push(
      `${competitorsWithIg} concorrentes locais possuem Instagram vinculado nos diretórios, gerando mais descoberta orgânica.`,
    );
  }
  if (gaps.length === 0) {
    gaps.push(
      `${lead.nome} está competitiva nos canais básicos; o diferencial comercial passa a ser velocidade mobile (Site Audit), conversão WhatsApp e SEO local.`,
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/85 p-4 backdrop-blur-sm">
      <div className="panel flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-gold" />
            <h3 className="prompt mono text-xs font-bold uppercase tracking-[0.12em]">
              Comparativo Local (Head-to-Head) · {lead.nome}
            </h3>
          </div>
          <button onClick={onClose} aria-label="Fechar" className="text-muted-foreground hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-sm">
          <div className="border border-gold bg-surface-2 p-4 text-xs">
            <p className="prompt mono mb-1.5 text-[11px] font-bold uppercase text-gold">
              Diagnóstico Competitivo
            </p>
            <ul className="list-disc space-y-1 pl-4 text-foreground">
              {gaps.map((g, idx) => (
                <li key={idx}>{g}</li>
              ))}
            </ul>
          </div>

          <div className="overflow-x-auto border border-border">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead>
                <tr className="mono border-b border-border bg-surface-2 uppercase text-muted-foreground">
                  <th className="px-3 py-2.5">Empresa</th>
                  <th className="px-3 py-2.5">Score</th>
                  <th className="px-3 py-2.5">Site</th>
                  <th className="px-3 py-2.5">PageSpeed</th>
                  <th className="px-3 py-2.5">Instagram</th>
                  <th className="px-3 py-2.5">WhatsApp</th>
                  <th className="px-3 py-2.5">Nota Google</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((item, idx) => {
                  const isTarget = idx === 0;
                  const score = computeLeadScore(item, scoreProfile).score;
                  const audit = leadAudits[item.id] ?? item.audit ?? null;
                  return (
                    <tr
                      key={item.id}
                      className={`border-b border-border/60 ${
                        isTarget ? "bg-gold/10 font-semibold" : ""
                      }`}
                    >
                      <td className="px-3 py-2.5">
                        {item.nome}
                        {isTarget && (
                          <span className="mono ml-2 border border-gold px-1.5 py-0.5 text-[10px] uppercase text-gold">
                            Alvo
                          </span>
                        )}
                      </td>
                      <td className="mono px-3 py-2.5 font-bold text-gold">{score}/100</td>
                      <td className="px-3 py-2.5">
                        {item.site ? (
                          <Check className="h-4 w-4 text-[#54D930]" />
                        ) : (
                          <Minus className="h-4 w-4 text-muted-foreground" />
                        )}
                      </td>
                      <td className="mono px-3 py-2.5">
                        {audit?.performance !== null && audit?.performance !== undefined
                          ? `${audit.performance}/100`
                          : "—"}
                      </td>
                      <td className="px-3 py-2.5">
                        {item.instagram ? (
                          <Check className="h-4 w-4 text-[#54D930]" />
                        ) : (
                          <Minus className="h-4 w-4 text-muted-foreground" />
                        )}
                      </td>
                      <td className="px-3 py-2.5">
                        {item.whatsapp ? (
                          <Check className="h-4 w-4 text-[#54D930]" />
                        ) : (
                          <Minus className="h-4 w-4 text-muted-foreground" />
                        )}
                      </td>
                      <td className="mono px-3 py-2.5">
                        {item.nota !== null
                          ? `${item.nota.toFixed(1)}★ (${item.avaliacoes ?? 0})`
                          : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-border px-5 py-3">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenReport();
            }}
            className="btn-ghost-gold px-3 py-2 text-xs"
          >
            Incluir no Relatório Diagnóstico
          </button>
          <button onClick={onClose} className="btn-gold px-4 py-2 text-xs">
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
}
