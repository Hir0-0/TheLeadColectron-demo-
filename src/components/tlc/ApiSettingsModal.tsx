import { useState } from "react";
import {
  Bot,
  CheckCircle2,
  Database,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Search,
  ShieldCheck,
  Terminal,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { testGooglePlacesKey } from "@/lib/googlePlaces";
import {
  AI_PROVIDERS,
  getProviderMeta,
  testAiProvider,
  type AiProviderId,
} from "@/lib/aiProviders";
import { useLeadStore } from "@/store/useLeadStore";

type SettingsTab = "search" | "ai" | "seo";

export function ApiSettingsModal({ onClose }: { onClose: () => void }) {
  const {
    apiSettings,
    aiSettings,
    pageSpeedKey,
    dataForSeoSettings,
    updateApiSettings,
    updateAiSettings,
    setPageSpeedKey,
    updateDataForSeoSettings,
  } = useLeadStore();

  const [tab, setTab] = useState<SettingsTab>("search");

  // Tab 1: Search & PageSpeed
  const [useOsm, setUseOsm] = useState(apiSettings.useOpenStreetMap);
  const [useGoogle, setUseGoogle] = useState(apiSettings.useGooglePlaces);
  const [googleKey, setGoogleKey] = useState(apiSettings.googlePlacesApiKey);
  const [maxPages, setMaxPages] = useState<1 | 2 | 3>(apiSettings.maxGooglePages);
  const [psiKey, setPsiKey] = useState(pageSpeedKey);
  const [showGoogleKey, setShowGoogleKey] = useState(false);
  const [testingGoogle, setTestingGoogle] = useState(false);

  // Tab 2: Neutral Multi-AI Hub
  const [aiEnabled, setAiEnabled] = useState(aiSettings.enabled);
  const [aiProvider, setAiProvider] = useState<AiProviderId>(aiSettings.provider);
  const [aiKey, setAiKey] = useState(aiSettings.apiKey);
  const [aiModel, setAiModel] = useState(aiSettings.model);
  const [aiBaseUrl, setAiBaseUrl] = useState(aiSettings.baseUrl);
  const [showAiKey, setShowAiKey] = useState(false);
  const [testingAi, setTestingAi] = useState(false);

  // Tab 3: DataForSEO BYOK
  const [dfsEnabled, setDfsEnabled] = useState(dataForSeoSettings.enabled);
  const [dfsLogin, setDfsLogin] = useState(dataForSeoSettings.login);
  const [dfsPassword, setDfsPassword] = useState(dataForSeoSettings.password);
  const [showDfsPass, setShowDfsPass] = useState(false);

  const selectedProviderMeta = getProviderMeta(aiProvider);

  const handleTestGoogle = async () => {
    setTestingGoogle(true);
    const res = await testGooglePlacesKey(googleKey);
    setTestingGoogle(false);
    if (res.ok) toast.success(res.message);
    else toast.error(res.message);
  };

  const handleTestAi = async () => {
    setTestingAi(true);
    const res = await testAiProvider({
      enabled: true,
      provider: aiProvider,
      apiKey: aiKey.trim(),
      model: aiModel.trim(),
      baseUrl: aiBaseUrl.trim(),
    });
    setTestingAi(false);
    if (res.ok) toast.success(res.message);
    else toast.error(res.message);
  };

  const handleSave = () => {
    const cleanedGoogle = googleKey.trim();
    const googleEnabled = useGoogle && cleanedGoogle.length > 0;
    if (useGoogle && !cleanedGoogle) {
      toast.error("Informe uma chave da Google Places API ou desative a opção.");
      return;
    }

    const cleanedAiKey = aiKey.trim();
    if (aiEnabled && selectedProviderMeta.requiresKey && !cleanedAiKey) {
      toast.error(`Informe a chave de API do provedor ${selectedProviderMeta.label} ou desative a opção.`);
      return;
    }

    const cleanedDfsLogin = dfsLogin.trim();
    const cleanedDfsPass = dfsPassword.trim();
    if (dfsEnabled && (!cleanedDfsLogin || !cleanedDfsPass)) {
      toast.error("Informe login e senha da DataForSEO ou desative a opção.");
      return;
    }

    updateApiSettings({
      useOpenStreetMap: useOsm || !googleEnabled,
      useGooglePlaces: googleEnabled,
      googlePlacesApiKey: cleanedGoogle,
      maxGooglePages: maxPages,
    });
    setPageSpeedKey(psiKey.trim());
    updateAiSettings({
      enabled: aiEnabled,
      provider: aiProvider,
      apiKey: cleanedAiKey,
      model: aiModel.trim(),
      baseUrl: aiBaseUrl.trim(),
    });
    updateDataForSeoSettings({
      enabled: dfsEnabled && Boolean(cleanedDfsLogin && cleanedDfsPass),
      login: cleanedDfsLogin,
      password: cleanedDfsPass,
    });

    toast.success("Configurações de APIs salvas localmente no navegador.");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/85 p-4 backdrop-blur-sm">
      <div className="panel flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-gold" />
            <h3 className="prompt mono text-xs font-bold uppercase tracking-[0.12em]">
              Fontes de Dados, Modelos de IA & APIs
            </h3>
          </div>
          <button
            onClick={onClose}
            aria-label="Fechar"
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation tabs */}
        <div className="grid grid-cols-3 border-b border-border bg-surface-2">
          {(
            [
              { id: "search", label: "Busca & Auditoria", icon: Search },
              { id: "ai", label: "Modelos de IA", icon: Bot },
              { id: "seo", label: "DataForSEO & MCP", icon: Database },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`mono flex items-center justify-center gap-1.5 border-b-2 px-3 py-2.5 text-[11px] font-bold uppercase transition-colors ${
                  tab === item.id
                    ? "border-gold bg-background text-gold"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="space-y-4 overflow-y-auto p-5 text-sm">
          {tab === "search" && (
            <>
              <div className="border border-border bg-surface-2 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-foreground">
                      OpenStreetMap (Overpass + Nominatim + Photon) + IBGE
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Fluxo 100% gratuito e sem chave — sempre disponível para busca geográfica, contatos e mapa.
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

              <div className="border border-gold bg-surface-2 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-foreground">
                      Google Places API (New){" "}
                      <span className="mono ml-1 border border-gold px-2 py-0.5 text-[10px] uppercase tracking-wider text-gold">
                        BYOK Opcional
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Retorna notas reais do Google, nº de avaliações, telefone, site e link direto do Google Maps.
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
                      Google Places API Key (salva apenas no navegador)
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type={showGoogleKey ? "text" : "password"}
                          className="field w-full pr-9 font-mono text-xs"
                          placeholder="AIzaSy..."
                          value={googleKey}
                          onChange={(e) => setGoogleKey(e.target.value)}
                        />
                        <button
                          type="button"
                          onClick={() => setShowGoogleKey((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                          aria-label="Mostrar ou ocultar chave"
                        >
                          {showGoogleKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                      <button
                        type="button"
                        disabled={testingGoogle || !googleKey.trim()}
                        onClick={() => void handleTestGoogle()}
                        className="btn-ghost-gold px-3 py-2 text-xs whitespace-nowrap"
                      >
                        {testingGoogle ? (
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
                      Profundidade por busca (paginação)
                    </label>
                    <select
                      className="field w-full text-xs"
                      value={maxPages}
                      onChange={(e) => setMaxPages(Number(e.target.value) as 1 | 2 | 3)}
                    >
                      <option value={1}>1 página (até 20 leads)</option>
                      <option value={2}>2 páginas (até 40 leads)</option>
                      <option value={3}>3 páginas (até 60 leads)</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="border border-border bg-surface-2 p-4">
                <p className="font-semibold text-foreground">
                  Google PageSpeed Insights (Site Audit gratuito)
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Opcional. A API PageSpeed funciona gratuitamente sem chave até atingir cota compartilhada; informar uma Google API Key gratuita libera 25.000 auditorias/dia.
                </p>
                <input
                  type="password"
                  className="field mt-3 w-full font-mono text-xs"
                  placeholder="Opcional (ou reutilize a chave do Google Cloud com PageSpeed ativado)"
                  value={psiKey}
                  onChange={(e) => setPsiKey(e.target.value)}
                />
              </div>
            </>
          )}

          {tab === "ai" && (
            <>
              <div className="border border-gold bg-surface-2 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-foreground">
                      Conectar Modelo de IA (Multi-Provedor BYOK)
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Escolha livremente qualquer provedor (OpenRouter, OpenAI, Google Gemini, Anthropic Claude ou Ollama/endpoint compatível) para gerar abordagens, expandir keywords e testar AI Visibility.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[var(--gold)]"
                    checked={aiEnabled}
                    onChange={(e) => setAiEnabled(e.target.checked)}
                  />
                </div>

                <div className="mt-4 space-y-3 border-t border-border pt-3">
                  <div>
                    <label className="mb-1.5 block text-xs text-muted-foreground">
                      Provedor de IA
                    </label>
                    <select
                      className="field w-full text-xs"
                      value={aiProvider}
                      onChange={(e) => {
                        const next = e.target.value as AiProviderId;
                        setAiProvider(next);
                        setAiModel("");
                        setAiBaseUrl("");
                      }}
                    >
                      {AI_PROVIDERS.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs text-muted-foreground">
                      Chave de API {selectedProviderMeta.requiresKey ? "" : "(opcional)"}
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type={showAiKey ? "text" : "password"}
                          className="field w-full pr-9 font-mono text-xs"
                          placeholder={selectedProviderMeta.placeholderKey}
                          value={aiKey}
                          onChange={(e) => setAiKey(e.target.value)}
                        />
                        <button
                          type="button"
                          onClick={() => setShowAiKey((v) => !v)}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                        >
                          {showAiKey ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                        </button>
                      </div>
                      <button
                        type="button"
                        disabled={testingAi || (selectedProviderMeta.requiresKey && !aiKey.trim())}
                        onClick={() => void handleTestAi()}
                        className="btn-ghost-gold px-3 py-2 text-xs whitespace-nowrap"
                      >
                        {testingAi ? (
                          <Loader2 className="mr-1 inline h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="mr-1 inline h-3.5 w-3.5" />
                        )}
                        Testar
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs text-muted-foreground">
                        Modelo (vazio = padrão: <code>{selectedProviderMeta.defaultModel}</code>)
                      </label>
                      <input
                        className="field w-full font-mono text-xs"
                        placeholder={selectedProviderMeta.defaultModel}
                        value={aiModel}
                        onChange={(e) => setAiModel(e.target.value)}
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs text-muted-foreground">
                        Base URL (vazio = padrão do provedor)
                      </label>
                      <input
                        className="field w-full font-mono text-xs"
                        placeholder={selectedProviderMeta.defaultBaseUrl}
                        value={aiBaseUrl}
                        onChange={(e) => setAiBaseUrl(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2 border border-border bg-background/60 p-3 text-[11px] text-muted-foreground">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-gold" />
                <p>
                  Todas as credenciais ficam salvas exclusivamente no <code>localStorage</code> do seu navegador e nunca são incluídas em commits ou arquivos exportados. Sem chave de IA, o app continua oferecendo templates gratuitos de abordagem e heurísticas locais.
                </p>
              </div>
            </>
          )}

          {tab === "seo" && (
            <>
              <div className="border border-border bg-surface-2 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold text-foreground">
                      DataForSEO API{" "}
                      <span className="mono ml-1 border border-border px-2 py-0.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                        Opcional · Pay-as-you-go
                      </span>
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      Opcional. Habilita volume de busca mensal/CPC real na aba Keywords e resumo de Backlinks no modal de Auditoria.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-[var(--gold)]"
                    checked={dfsEnabled}
                    onChange={(e) => setDfsEnabled(e.target.checked)}
                  />
                </div>

                <div className="mt-4 grid gap-3 border-t border-border pt-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs text-muted-foreground">Login (email)</label>
                    <input
                      className="field w-full font-mono text-xs"
                      placeholder="seu@email.com"
                      value={dfsLogin}
                      onChange={(e) => setDfsLogin(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs text-muted-foreground">API Password</label>
                    <div className="relative">
                      <input
                        type={showDfsPass ? "text" : "password"}
                        className="field w-full pr-9 font-mono text-xs"
                        placeholder="Chave DataForSEO"
                        value={dfsPassword}
                        onChange={(e) => setDfsPassword(e.target.value)}
                      />
                      <button
                        type="button"
                        onClick={() => setShowDfsPass((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showDfsPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="border border-border bg-surface-2 p-4">
                <div className="flex items-center gap-2 font-semibold text-foreground">
                  <Terminal className="h-4 w-4 text-gold" />
                  <span>Servidor MCP Local & Agent Skills</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  O repositório inclui um servidor MCP local em <code>mcp/</code> (transporte <code>stdio</code>) e playbooks em <code>skills/</code> para conectar agentes (Claude Code, Cursor, Codex, Antigravity) diretamente às ferramentas de coleta, scoring e auditoria.
                </p>
                <pre className="mono mt-2.5 overflow-x-auto border border-border bg-background p-2.5 text-[11px] text-foreground">
                  cd mcp && npm install && npm run start
                </pre>
              </div>
            </>
          )}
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
