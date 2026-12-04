import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import "@/lib/i18n";
import { loadLeads } from "@/lib/leads";
import { filterLeads, useLeadStore } from "@/store/useLeadStore";
import { downloadCsv, downloadJson } from "@/lib/export";
import { Header } from "@/components/tlc/Header";
import { SearchBar } from "@/components/tlc/SearchBar";
import { SummaryCards } from "@/components/tlc/SummaryCards";
import { Charts } from "@/components/tlc/Charts";
import { FiltersSidebar } from "@/components/tlc/FiltersSidebar";
import { LeadsTable } from "@/components/tlc/LeadsTable";
import { SavedListsPanel } from "@/components/tlc/SavedListsPanel";
import { PdfModal } from "@/components/tlc/PdfModal";
import { ApiSettingsModal } from "@/components/tlc/ApiSettingsModal";

export default function Index() {
  const { t } = useTranslation();
  const store = useLeadStore();
  const [pdfOpen, setPdfOpen] = useState(false);
  const [apiModalOpen, setApiModalOpen] = useState(false);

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
        <SearchBar />
        <SummaryCards leads={filtered} />
        <Charts leads={filtered} />

        <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)_260px]">
          <FiltersSidebar hasRatings={hasRatings} />
          <LeadsTable leads={filtered} />
          <SavedListsPanel />
        </div>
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
    </div>
  );
}
