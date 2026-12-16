import { useState } from "react";
import { Download, FileCode2, FileText, X } from "lucide-react";
import { computeLeadScore, type Lead } from "@/lib/leads";
import {
  downloadSingleLeadHtml,
  downloadSingleLeadPdf,
} from "@/lib/leadReport";
import { useLeadStore } from "@/store/useLeadStore";
import { BrandLogo } from "./BrandLogo";

export function LeadReportModal({
  lead,
  competitors,
  onClose,
}: {
  lead: Lead;
  competitors: Lead[];
  onClose: () => void;
}) {
  const { scoreProfile, leadAudits, aiVisibilityMap, leadPitches } = useLeadStore();
  const [customNotes, setCustomNotes] = useState("");

  const audit = leadAudits[lead.id] ?? lead.audit ?? null;
  const aiVisibility = aiVisibilityMap[lead.id] ?? null;
  const pitch = leadPitches[lead.id] ?? null;
  const { score, reasons } = computeLeadScore(lead, scoreProfile);

  const reportInput = {
    lead,
    competitors,
    scoreProfile,
    audit,
    aiVisibility,
    pitch,
    customNotes,
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/85 p-4 backdrop-blur-sm">
      <div className="panel flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-gold" />
            <h3 className="prompt mono text-xs font-bold uppercase tracking-[0.12em]">
              Relatório Diagnóstico Individual · {lead.nome}
            </h3>
          </div>
          <button onClick={onClose} aria-label="Fechar" className="text-muted-foreground hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-sm">
          {/* Branded preview header */}
          <div className="border border-border bg-secondary p-4">
            <div className="flex items-center justify-between gap-3 border-b-2 border-gold pb-3">
              <div className="flex items-center gap-3">
                <BrandLogo size={34} />
                <div>
                  <p className="mono text-sm font-bold">
                    <span className="text-gold">// THELEAD</span>COLECTRON<span className="text-gold">_</span>
                  </p>
                  <p className="text-base font-bold text-foreground">{lead.nome}</p>
                </div>
              </div>
              <span className="mono border-2 border-gold bg-gold/15 px-3 py-1 text-xs font-bold text-gold">
                SCORE {score}/100
              </span>
            </div>

            <div className="mt-3 grid gap-2 text-xs sm:grid-cols-2">
              <p><strong>Endereço:</strong> {lead.endereco}</p>
              <p><strong>Telefone:</strong> {lead.telefone ?? "—"}</p>
              <p><strong>Site:</strong> {lead.site ?? "Não identificado (oportunidade)"}</p>
              <p><strong>Instagram:</strong> {lead.instagram ?? "Não vinculado"}</p>
            </div>
            <p className="mono mt-2 text-[11px] text-muted-foreground">
              Fatores: {reasons.join(" · ")}
            </p>
          </div>

          {/* Included modules status */}
          <div className="grid gap-2 text-xs sm:grid-cols-3">
            <div className="border border-border bg-surface-2 p-3">
              <span className="mono block text-[10px] uppercase text-muted-foreground">Site Audit</span>
              <strong className="mono">
                {audit ? `Incluído (Perf ${audit.performance ?? "—"}/100)` : "Não executado"}
              </strong>
            </div>
            <div className="border border-border bg-surface-2 p-3">
              <span className="mono block text-[10px] uppercase text-muted-foreground">AI Visibility</span>
              <strong className="mono">
                {aiVisibility
                  ? aiVisibility.mentioned
                    ? "Incluído (Citada)"
                    : "Incluído (Não citada)"
                  : "Não executado"}
              </strong>
            </div>
            <div className="border border-border bg-surface-2 p-3">
              <span className="mono block text-[10px] uppercase text-muted-foreground">Concorrentes</span>
              <strong className="mono">{Math.min(competitors.length, 4)} incluídos</strong>
            </div>
          </div>

          <div>
            <label className="mono mb-1.5 block text-[11px] uppercase tracking-wider text-muted-foreground">
              Observações consultivas adicionais (opcional)
            </label>
            <textarea
              rows={3}
              className="field w-full text-xs"
              placeholder="Ex.: Proposta de landing page + integração WhatsApp com entrega em 10 dias úteis..."
              value={customNotes}
              onChange={(e) => setCustomNotes(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2 border-t border-border px-5 py-3">
          <button onClick={onClose} className="btn-ghost-gold px-3 py-2 text-xs">
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => downloadSingleLeadHtml(reportInput)}
            className="btn-ghost-gold px-3 py-2 text-xs"
          >
            <FileCode2 className="mr-1.5 inline h-3.5 w-3.5" />
            Baixar HTML
          </button>
          <button
            type="button"
            onClick={() => void downloadSingleLeadPdf(reportInput)}
            className="btn-gold px-4 py-2 text-xs"
          >
            <Download className="mr-1.5 inline h-3.5 w-3.5" />
            Baixar PDF Diagnóstico
          </button>
        </div>
      </div>
    </div>
  );
}
