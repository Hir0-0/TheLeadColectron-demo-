import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Download, FileJson, FileText, Gem, KeyRound, Upload } from "lucide-react";
import { toast } from "sonner";
import { normalizeLeads } from "@/lib/leads";
import { useLeadStore } from "@/store/useLeadStore";

export function Header({
  onCsv,
  onPdf,
  onJson,
  onOpenApiSettings,
}: {
  onCsv: () => void;
  onPdf: () => void;
  onJson: () => void;
  onOpenApiSettings: () => void;
}) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language.startsWith("en") ? "en" : "pt";

  const fileInputRef = useRef<HTMLInputElement>(null);
  const store = useLeadStore();
  const googleActive =
    store.apiSettings.useGooglePlaces && store.apiSettings.googlePlacesApiKey.length > 0;

  const handleImportJSON = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const jsonData: unknown = JSON.parse(event.target?.result as string);
        const leads = normalizeLeads(jsonData);

        if (leads.length > 0) {
          store.setSearchResults(leads, {
            isDemo: false,
            sourceLabel: `JSON · ${file.name}`,
          });
          toast.success(`${leads.length} leads importados com sucesso.`);
        } else {
          toast.error("O arquivo JSON não contém leads válidos.");
        }
      } catch {
        toast.error("Erro ao ler o arquivo JSON. Certifique-se de que o formato está correto.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-3 px-5 py-3">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg border border-gold/40 bg-surface-2">
            <Gem className="h-4 w-4 text-gold" />
          </span>
          <div className="leading-tight">
            <h1 className="gold-text text-lg font-semibold">{t("brand")}</h1>
            <p className="text-[11px] text-muted-foreground">{t("tagline")}</p>
          </div>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button
            onClick={onOpenApiSettings}
            className="btn-ghost-gold relative px-3 py-2 text-xs sm:text-sm"
          >
            <KeyRound className="mr-1.5 inline h-3.5 w-3.5" />
            {t("apiSettings")}
            {googleActive && (
              <span
                title="Google Places API ativa"
                className="ml-1.5 inline-block h-2 w-2 rounded-full bg-emerald-400"
              />
            )}
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            className="btn-ghost-gold px-3 py-2 text-xs sm:text-sm"
          >
            <Upload className="mr-1.5 inline h-3.5 w-3.5" />
            {t("importJson")}
          </button>
          <input
            type="file"
            accept=".json"
            ref={fileInputRef}
            onChange={handleImportJSON}
            style={{ display: "none" }}
          />

          <button onClick={onJson} className="btn-ghost-gold px-3 py-2 text-xs sm:text-sm">
            <FileJson className="mr-1.5 inline h-3.5 w-3.5" />
            {t("exportJson")}
          </button>

          <button onClick={onCsv} className="btn-ghost-gold px-3 py-2 text-xs sm:text-sm">
            <Download className="mr-1.5 inline h-3.5 w-3.5" />
            {t("exportCsv")}
          </button>

          <button onClick={onPdf} className="btn-gold px-3 py-2 text-xs sm:text-sm">
            <FileText className="mr-1.5 inline h-3.5 w-3.5" />
            {t("exportPdf")}
          </button>

          <div className="flex overflow-hidden rounded-md border border-border">
            {(["pt", "en"] as const).map((l) => (
              <button
                key={l}
                onClick={() => void i18n.changeLanguage(l)}
                className={`px-2.5 py-1.5 text-xs font-semibold uppercase transition-colors ${
                  lang === l
                    ? "bg-gold text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
