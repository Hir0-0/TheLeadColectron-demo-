import { useState, type FormEvent } from "react";
import { ArrowRight, Loader2, Search, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { CATEGORIES, REGIONS } from "@/lib/leads";
import { BRAZIL_STATES } from "@/lib/osmSearch";
import { isAiConfigured } from "@/lib/aiProviders";
import {
  runLocalKeywordResearch,
  type LocalKeywordIdea,
} from "@/lib/keywordResearch";
import { useLeadStore } from "@/store/useLeadStore";

export function KeywordResearchPanel({
  onLaunchLeadSearch,
}: {
  onLaunchLeadSearch: (keyword: string, niche: string, region: string, city: string) => void;
}) {
  const store = useLeadStore();
  const [seed, setSeed] = useState(store.keyword);
  const [niche, setNiche] = useState(store.niche);
  const [region, setRegion] = useState(store.region);
  const [city, setCity] = useState(store.city);
  const [useAi, setUseAi] = useState(false);
  const [loading, setLoading] = useState(false);
  const [ideas, setIdeas] = useState<LocalKeywordIdea[]>([]);
  const [sourceLabel, setSourceLabel] = useState("");

  const aiReady = isAiConfigured(store.aiSettings);
  const dfsReady = store.dataForSeoSettings.enabled;

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await runLocalKeywordResearch({
        seed,
        niche,
        city,
        region,
        aiSettings: store.aiSettings,
        dataForSeoSettings: store.dataForSeoSettings,
        useAiExpansion: useAi,
      });
      setIdeas(res.ideas);
      setSourceLabel(res.sourceLabel);
      toast.success(`${res.ideas.length} palavras-chave locais geradas (${res.sourceLabel}).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao pesquisar palavras-chave.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <section className="panel p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="prompt mono text-xs font-bold uppercase tracking-[0.14em]">
            Keyword Research Local (Demanda por Nicho & Região)
          </h2>
          <span className="mono text-[11px] text-muted-foreground">
            {dfsReady
              ? "Modo DataForSEO ativo (volumes reais)"
              : aiReady
                ? "Modo Gratuito + Expansão por IA disponível"
                : "Modo Heurístico Gratuito (conecte IA ou DataForSEO em APIs para expandir)"}
          </span>
        </div>

        <form
          onSubmit={(e) => void handleSearch(e)}
          className="grid gap-3 md:grid-cols-2 lg:grid-cols-[1.3fr_0.9fr_0.9fr_1fr_auto]"
        >
          <input
            className="field w-full"
            placeholder="Termo semente (ex.: harmonização facial, padaria artesanal)"
            value={seed}
            onChange={(e) => setSeed(e.target.value)}
          />
          <select className="field w-full" value={niche} onChange={(e) => setNiche(e.target.value)}>
            <option value="all">Nicho: Todos</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select className="field w-full" value={region} onChange={(e) => setRegion(e.target.value)}>
            <option value="all">Estado: Todos</option>
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                {r} — {BRAZIL_STATES[r]?.name ?? r}
              </option>
            ))}
          </select>
          <input
            className="field w-full"
            placeholder="Cidade (ex.: Volta Redonda)"
            value={city}
            onChange={(e) => setCity(e.target.value)}
          />
          <button type="submit" disabled={loading} className="btn-gold px-5 py-2 text-xs whitespace-nowrap">
            {loading ? (
              <Loader2 className="mr-1.5 inline h-3.5 w-3.5 animate-spin" />
            ) : (
              <Search className="mr-1.5 inline h-3.5 w-3.5" />
            )}
            Pesquisar Keywords
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-4 border-t border-border pt-3 text-xs text-muted-foreground">
          <label className="flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              className="h-4 w-4 accent-[var(--gold)]"
              checked={useAi}
              disabled={!aiReady}
              onChange={(e) => setUseAi(e.target.checked)}
            />
            <Sparkles className="h-3.5 w-3.5 text-gold" />
            Usar modelo de IA conectado para gerar variações locais de alta intenção
          </label>
          {sourceLabel && (
            <span className="mono ml-auto text-[11px]">
              Fonte: <strong className="text-foreground">{sourceLabel}</strong>
            </span>
          )}
        </div>
      </section>

      <section className="panel overflow-hidden">
        <div className="border-b border-border px-4 py-3">
          <h3 className="prompt mono text-xs font-bold uppercase tracking-[0.12em]">
            {ideas.length} termos encontrados
          </h3>
        </div>

        {ideas.length === 0 ? (
          <p className="mono p-10 text-center text-xs text-muted-foreground">
            Informe um termo semente, nicho ou cidade e clique em &ldquo;Pesquisar Keywords&rdquo; para descobrir termos locais e transformá-los em buscas de leads.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left text-xs">
              <thead>
                <tr className="mono border-b border-border bg-surface-2 uppercase text-muted-foreground">
                  <th className="px-4 py-2.5">Palavra-chave</th>
                  <th className="px-4 py-2.5">Intenção</th>
                  <th className="px-4 py-2.5">Volume/mês</th>
                  <th className="px-4 py-2.5">CPC (USD)</th>
                  <th className="px-4 py-2.5">Origem</th>
                  <th className="px-4 py-2.5 text-right">Ação</th>
                </tr>
              </thead>
              <tbody>
                {ideas.map((item) => (
                  <tr key={item.keyword} className="border-b border-border/60 hover:bg-surface-2/60">
                    <td className="px-4 py-2.5 font-semibold text-foreground">{item.keyword}</td>
                    <td className="px-4 py-2.5">
                      <span className="mono border border-gold/60 bg-gold/10 px-2 py-0.5 text-[10px] uppercase">
                        {item.intent}
                      </span>
                    </td>
                    <td className="mono px-4 py-2.5">
                      {item.searchVolume !== null ? item.searchVolume.toLocaleString("pt-BR") : "—"}
                    </td>
                    <td className="mono px-4 py-2.5">
                      {item.cpc !== null ? `$${item.cpc.toFixed(2)}` : "—"}
                    </td>
                    <td className="mono px-4 py-2.5 uppercase text-muted-foreground">{item.source}</td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => onLaunchLeadSearch(item.keyword, niche, region, city)}
                        className="btn-ghost-gold px-2.5 py-1 text-[10px]"
                      >
                        Buscar leads <ArrowRight className="ml-1 inline h-3 w-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
