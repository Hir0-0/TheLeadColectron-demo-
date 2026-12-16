import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { KeyRound, Map, Table2 } from "lucide-react";
import "@/lib/i18n";
import { loadLeads, type Lead } from "@/lib/leads";
import { filterLeads, useLeadStore } from "@/store/useLeadStore";
import { downloadCsv, downloadJson } from "@/lib/export";
import { Header } from "@/components/tlc/Header";
import { SearchBar } from "@/components/tlc/SearchBar";
import { SummaryCards } from "@/components/tlc/SummaryCards";
import { Charts } from "@/components/tlc/Charts";
import { FiltersSidebar } from "@/components/tlc/FiltersSidebar";
import { LeadsTable } from "@/components/tlc/LeadsTable";
import { LeadsMapView } from "@/components/tlc/LeadsMapView";
import { SavedListsPanel } from "@/components/tlc/SavedListsPanel";
import { PdfModal } from "@/components/tlc/PdfModal";
import { ApiSettingsModal } from "@/components/tlc/ApiSettingsModal";
import { LeadAiDrawer } from "@/components/tlc/LeadAiDrawer";
import { LeadAuditModal } from "@/components/tlc/LeadAuditModal";
import { CompetitorCompareModal } from "@/components/tlc/CompetitorCompareModal";
import { LeadReportModal } from "@/components/tlc/LeadReportModal";
import { KeywordResearchPanel } from "@/components/tlc/KeywordResearchPanel";

export default function Index() {
  const { t } = useTranslation();
  const store = useLeadStore();

  const [mainTab, setMainTab] = useState<"leads" | "keywords">("leads");
  const [viewMode, setViewMode] = useState<"table" | "map">("table");
  const [pdfOpen, setPdfOpen] = useState(false);
  const [apiModalOpen, setApiModalOpen] = useState(false);

  const [aiLead, setAiLead] = useState<Lead | null>(null);
  const [auditLead, setAuditLead] = useState<Lead | null>(null);
  const [compareLead, setCompareLead] = useState<Lead | null>(null);
  const [reportLead, setReportLead] = useState<Lead | null>(null);

  useEffect(() => {
    store.loadLists();
    void loadLeads().then((result) => {
      store.setSearchResults(result.leads, {
        isDemo: result.isDemo,
        sourceLabel: result.sourceLabel,
      });
      store.setLoading(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => filterLeads(store), [store]);
  const hasRatings = store.leads.some((l) => l.nota !== null);
  const exportRows = useMemo(() => {
    const sel = filtered.filter((l) => store.selected.includes(l.id));
    return sel.length ? sel : filtered;
  }, [filtered, store.selected]);

  const pdfRows = exportRows;

  const getCompetitorsFor = (target: Lead) =>
    store.leads.filter((l) => l.id !== target.id && l.categoria === target.categoria);

  const handleLaunchLeadSearchFromKeyword = (
    keyword: string,
    niche: string,
    region: string,
    city: string,
  ) => {
    store.set("keyword", keyword);
    store.set("niche", niche);
    store.set("region", region);
    store.set("city", city);
    setMainTab("leads");
    void store.runSearch({ onlyInstagram: false });
  };

  return (
    <div className="min-h-screen">
      {store.isDemo && (
        <div className="bg-gold/15 px-4 py-1.5 text-center text-[11px] tracking-wide text-gold">
          {t("demoBanner")}
        </div>
      )}
      <Header
        onCsv={() =>
          downloadCsv(exportRows, {
            scoreProfile: store.scoreProfile,
            leadStatuses: store.leadStatuses,
          })
        }
        onJson={() => downloadJson(exportRows, store.sourceLabel || "TheLeadColectron")}
        onPdf={() => setPdfOpen(true)}
        onOpenApiSettings={() => setApiModalOpen(true)}
      />

      <main className="mx-auto max-w-[1600px] space-y-4 px-5 py-6">
        {/* Top workspace tabs: [ LEADS ] · [ KEYWORDS ] */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div className="flex border border-border">
            <button
              type="button"
              onClick={() => setMainTab("leads")}
              className={`mono px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors ${
                mainTab === "leads"
                  ? "bg-gold text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              [ LEADS ]
            </button>
            <button
              type="button"
              onClick={() => setMainTab("keywords")}
              className={`mono px-4 py-1.5 text-xs font-bold uppercase tracking-wider transition-colors ${
                mainTab === "keywords"
                  ? "bg-gold text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              [ KEYWORDS ]
            </button>
          </div>

          {mainTab === "leads" && (
            <div className="flex items-center gap-2">
              <div className="flex border border-border">
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  className={`mono inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold uppercase transition-colors ${
                    viewMode === "table"
                      ? "bg-gold text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Table2 className="h-3.5 w-3.5" />
                  Tabela
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("map")}
                  className={`mono inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-bold uppercase transition-colors ${
                    viewMode === "map"
                      ? "bg-gold text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  <Map className="h-3.5 w-3.5" />
                  Mapa
                </button>
              </div>
              <button
                type="button"
                onClick={() => setApiModalOpen(true)}
                className="mono hidden border border-border px-2.5 py-1.5 text-[11px] uppercase text-muted-foreground hover:border-gold hover:text-gold sm:inline-flex sm:items-center sm:gap-1"
              >
                <KeyRound className="h-3 w-3" />
                {store.aiSettings.enabled ? `IA: ${store.aiSettings.provider}` : "Conectar IA / APIs"}
              </button>
            </div>
          )}
        </div>

        {mainTab === "leads" ? (
          <>
            <SearchBar />
            <SummaryCards leads={filtered} />
            <Charts leads={filtered} />

            <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)_260px]">
              <FiltersSidebar hasRatings={hasRatings} />
              {viewMode === "table" ? (
                <LeadsTable
                  leads={filtered}
                  onSelectAi={(lead) => setAiLead(lead)}
                  onSelectAudit={(lead) => setAuditLead(lead)}
                  onSelectCompare={(lead) => setCompareLead(lead)}
                  onSelectReport={(lead) => setReportLead(lead)}
                />
              ) : (
                <LeadsMapView
                  leads={filtered}
                  onSelectAi={(lead) => setAiLead(lead)}
                  onSelectAudit={(lead) => setAuditLead(lead)}
                  onSelectCompare={(lead) => setCompareLead(lead)}
                  onSelectReport={(lead) => setReportLead(lead)}
                />
              )}
              <SavedListsPanel />
            </div>
          </>
        ) : (
          <KeywordResearchPanel onLaunchLeadSearch={handleLaunchLeadSearchFromKeyword} />
        )}
      </main>

      <footer className="mono mt-8 border-t border-border px-5 py-6 text-center text-xs tracking-wider text-muted-foreground">
        <p>
          © {new Date().getFullYear()} ·{" "}
          <a
            href="https://hir0-0.github.io/portfolio/"
            target="_blank"
            rel="noreferrer"
            className="font-bold text-gold hover:underline"
          >
            Hir0_0
          </a>{" "}
          · // THELEADCOLECTRON_ · construtivismo digital
        </p>
      </footer>

      {pdfOpen && <PdfModal leads={pdfRows} onClose={() => setPdfOpen(false)} />}
      {apiModalOpen && <ApiSettingsModal onClose={() => setApiModalOpen(false)} />}
      {aiLead && (
        <LeadAiDrawer
          lead={aiLead}
          competitors={getCompetitorsFor(aiLead)}
          onClose={() => setAiLead(null)}
          onOpenApiSettings={() => setApiModalOpen(true)}
        />
      )}
      {auditLead && (
        <LeadAuditModal
          lead={auditLead}
          onClose={() => setAuditLead(null)}
          onOpenApiSettings={() => setApiModalOpen(true)}
          onOpenReport={() => setReportLead(auditLead)}
        />
      )}
      {compareLead && (
        <CompetitorCompareModal
          lead={compareLead}
          allLeads={store.leads}
          onClose={() => setCompareLead(null)}
          onOpenReport={() => setReportLead(compareLead)}
        />
      )}
      {reportLead && (
        <LeadReportModal
          lead={reportLead}
          competitors={getCompetitorsFor(reportLead)}
          onClose={() => setReportLead(null)}
        />
      )}
    </div>
  );
}
