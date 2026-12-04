import { useState } from "react";
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";
import { testGooglePlacesKey } from "@/lib/googlePlaces";
import { useLeadStore } from "@/store/useLeadStore";

export function ApiSettingsModal({ onClose }: { onClose: () => void }) {
  const { apiSettings, updateApiSettings } = useLeadStore();
  const [useOsm, setUseOsm] = useState(apiSettings.useOpenStreetMap);
  const [useGoogle, setUseGoogle] = useState(apiSettings.useGooglePlaces);
  const [apiKey, setApiKey] = useState(apiSettings.googlePlacesApiKey);
  const [maxPages, setMaxPages] = useState<1 | 2 | 3>(apiSettings.maxGooglePages);
  const [showKey, setShowKey] = useState(false);
  const [testing, setTesting] = useState(false);

  const handleTest = async () => {
    setTesting(true);
    const res = await testGooglePlacesKey(apiKey);
    setTesting(false);
    if (res.ok) {
      toast.success(res.message);
    } else {
      toast.error(res.message);
    }
  };

  const handleSave = () => {
    const cleanedKey = apiKey.trim();
    const googleEnabled = useGoogle && cleanedKey.length > 0;
    if (useGoogle && !cleanedKey) {
      toast.error("Informe uma chave da Google Places API ou desative a opção.");
      return;
    }
    updateApiSettings({
      useOpenStreetMap: useOsm || !googleEnabled,
      useGooglePlaces: googleEnabled,
      googlePlacesApiKey: cleanedKey,
      maxGooglePages: maxPages,
    });
    toast.success(
      googleEnabled
        ? "Configurações salvas! Google Places API (New) ativada."
        : "Configurações salvas (modo gratuito OpenStreetMap).",
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/85 p-4 backdrop-blur-sm">
      <div className="panel flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-gold" />
            <h3 className="text-base font-semibold">Fontes de Dados & APIs</h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Fechar"
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5 text-sm">
          {/* Free OpenStreetMap */}
          <div className="rounded-lg border border-border bg-surface-2 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-foreground">
                  OpenStreetMap (Overpass + Nominatim + Photon)
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  100% gratuito e sem chave. Ideal para descoberta rápida, endereços, telefones e tags de Instagram.
                </p>
              </div>
              <input
                type="checkbox"
                className="h-4 w-4 accent-[var(--gold)]"
                checked={useOsm}
                onChange={(e) => setUseOsm(e.target.checked)}
              />
            </div>
          </div>

          {/* Optional BYOK Google Places API New */}
          <div className="rounded-lg border border-gold/30 bg-surface-2 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="font-semibold text-foreground">
                  Google Places API (New){" "}
                  <span className="ml-1 rounded-full border border-gold/40 px-2 py-0.5 text-[10px] uppercase tracking-wider text-gold">
                    Opcional · Alta Cobertura
                  </span>
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Retorna notas reais do Google, nº de avaliações, telefone nacional, site oficial e link direto do Google Maps (até 60 leads por busca).
                </p>
              </div>
              <input
                type="checkbox"
                className="h-4 w-4 accent-[var(--gold)]"
                checked={useGoogle}
                onChange={(e) => setUseGoogle(e.target.checked)}
              />
            </div>

            <div className="mt-4 space-y-3 border-t border-border pt-3">
              <div>
                <label className="mb-1.5 block text-xs text-muted-foreground">
                  Google Places API Key (salva apenas localmente no seu navegador)
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <input
                      type={showKey ? "text" : "password"}
                      className="field w-full pr-9 font-mono text-xs"
                      placeholder="AIzaSy..."
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={() => setShowKey((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      aria-label="Mostrar ou ocultar chave"
                    >
                      {showKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={testing || !apiKey.trim()}
                    onClick={() => void handleTest()}
                    className="btn-ghost-gold px-3 py-2 text-xs whitespace-nowrap"
                  >
                    {testing ? (
                      <Loader2 className="mr-1 inline h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />
                    )}
                    Testar
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-muted-foreground">
                  Profundidade por busca (paginação Google Places)
                </label>
                <select
                  className="field w-full text-xs"
                  value={maxPages}
                  onChange={(e) => setMaxPages(Number(e.target.value) as 1 | 2 | 3)}
                >
                  <option value={1}>1 página (até 20 leads — menor consumo)</option>
                  <option value={2}>2 páginas (até 40 leads — equilibrado)</option>
                  <option value={3}>3 páginas (até 60 leads — volume máximo)</option>
                </select>
              </div>

              <div className="flex items-start gap-2 rounded-md border border-border/80 bg-background/60 p-3 text-[11px] text-muted-foreground">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <div className="space-y-1">
                  <p className="font-medium text-foreground">Segurança e configuração recomendada:</p>
                  <p>
                    1. Ative <strong>Places API (New)</strong> no Google Cloud Console (possui crédito mensal gratuito).
                  </p>
                  <p>
                    2. Restrinja a chave por <strong>Referenciador HTTP</strong> ao domínio do seu site (ex.:{" "}
                    <code className="text-gold">https://hir0-0.github.io/TheLeadColectron-demo-/*</code>) e à API{" "}
                    <strong>Places API (New)</strong>.
                  </p>
                  <p>3. A chave fica salva apenas no seu <code>localStorage</code> e nunca é enviada ao repositório.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-border px-5 py-3">
          <button onClick={onClose} className="btn-ghost-gold px-3 py-2 text-xs">
            Cancelar
          </button>
          <button onClick={handleSave} className="btn-gold px-4 py-2 text-xs">
            Salvar configurações
          </button>
        </div>
      </div>
    </div>
  );
}
