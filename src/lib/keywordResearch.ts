import { callAiModel, isAiConfigured, type AiSettings } from "./aiProviders";
import { BRAZIL_STATES } from "./osmSearch";

export const DATAFORSEO_STORAGE_KEY = "tlc.dataforseo-settings";

export interface DataForSeoSettings {
  enabled: boolean;
  login: string;
  password: string;
}

export const DEFAULT_DATAFORSEO_SETTINGS: DataForSeoSettings = {
  enabled: false,
  login: "",
  password: "",
};

export function loadDataForSeoSettings(): DataForSeoSettings {
  try {
    const raw = localStorage.getItem(DATAFORSEO_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_DATAFORSEO_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<DataForSeoSettings>;
    return {
      enabled: Boolean(parsed.enabled && parsed.login && parsed.password),
      login: typeof parsed.login === "string" ? parsed.login.trim() : "",
      password: typeof parsed.password === "string" ? parsed.password.trim() : "",
    };
  } catch {
    return { ...DEFAULT_DATAFORSEO_SETTINGS };
  }
}

export function saveDataForSeoSettings(settings: DataForSeoSettings): void {
  try {
    localStorage.setItem(DATAFORSEO_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

export type KeywordIntent = "comercial" | "local" | "comparativo" | "servico";

export interface LocalKeywordIdea {
  keyword: string;
  intent: KeywordIntent;
  searchVolume: number | null;
  cpc: number | null;
  competition: string | null;
  source: "heuristic" | "ai" | "dataforseo";
}

export interface BacklinksSnapshot {
  domain: string;
  rank: number | null;
  backlinks: number | null;
  referringDomains: number | null;
  brokenBacklinks: number | null;
}

const NICHE_SEEDS: Record<string, string[]> = {
  moda: ["loja de roupas", "boutique feminina", "moda masculina", "loja de calçados", "ateliê de costura"],
  alimentacao: ["restaurante", "padaria artesanal", "pizzaria delivery", "cafeteria", "hamburgueria"],
  beleza: ["salão de beleza", "barbearia", "clínica de estética", "harmonização facial", "esmalteria"],
  fitness: ["academia", "estúdio de pilates", "box crossfit", "personal trainer", "treinamento funcional"],
  pets: ["pet shop", "clínica veterinária", "banho e tosa", "hotel para pets", "veterinário 24h"],
  servicos: ["clínica odontológica", "escritório de arquitetura", "advocacia", "imobiliária", "contabilidade"],
  outros: ["ótica", "floricultura", "loja de móveis", "papelaria", "decoração"],
  all: ["restaurante", "clínica estética", "barbearia", "pet shop", "odontologia"],
};

export function generateFreeLocalKeywords(params: {
  seed: string;
  niche: string;
  city: string;
  region: string;
}): LocalKeywordIdea[] {
  const { seed, niche, city, region } = params;
  const trimmedSeed = seed.trim();
  const state = region !== "all" ? BRAZIL_STATES[region] : undefined;
  const loc = city.trim() || state?.capital || "";
  const locSuffix = loc ? ` ${loc}` : "";
  const ufSuffix = state ? ` ${state.uf}` : "";

  const baseTerms = trimmedSeed
    ? [trimmedSeed]
    : (NICHE_SEEDS[niche] ?? NICHE_SEEDS["all"]!);

  const ideas: LocalKeywordIdea[] = [];
  const seen = new Set<string>();
  const push = (keyword: string, intent: KeywordIntent) => {
    const clean = keyword.replace(/\s+/g, " ").trim();
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) return;
    seen.add(key);
    ideas.push({
      keyword: clean,
      intent,
      searchVolume: null,
      cpc: null,
      competition: null,
      source: "heuristic",
    });
  };

  for (const term of baseTerms) {
    push(`${term}${locSuffix}`, "local");
    push(`melhor ${term}${locSuffix}`, "comparativo");
    push(`${term} perto de mim${ufSuffix}`, "local");
    push(`${term} preço${locSuffix}`, "comercial");
    push(`${term} agendamento${locSuffix}`, "servico");
    if (loc) {
      push(`${term} centro ${loc}`, "local");
    }
  }

  return ideas.slice(0, 24);
}

interface DataForSeoKeywordsResponse {
  tasks?: Array<{
    status_code?: number;
    status_message?: string;
    result?: Array<{
      keyword?: string;
      search_volume?: number | null;
      cpc?: number | null;
      competition?: string | null;
    }>;
  }>;
}

export async function fetchDataForSeoKeywords(
  settings: DataForSeoSettings,
  seedKeywords: string[],
): Promise<LocalKeywordIdea[]> {
  if (!settings.enabled || !settings.login || !settings.password) return [];
  const auth = btoa(`${settings.login}:${settings.password}`);

  const res = await fetch(
    "https://api.dataforseo.com/v3/keywords_data/google_ads/keywords_for_keywords/live",
    {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify([
        {
          keywords: seedKeywords.slice(0, 5),
          location_code: 2076, // Brazil
          language_code: "pt",
          sort_by: "search_volume",
        },
      ]),
    },
  );

  const data = (await res.json()) as DataForSeoKeywordsResponse;
  if (!res.ok) {
    throw new Error(`DataForSEO HTTP ${res.status}`);
  }
  const task = data.tasks?.[0];
  if (task && task.status_code && task.status_code !== 20000) {
    throw new Error(task.status_message ?? `DataForSEO erro ${task.status_code}`);
  }

  return (task?.result ?? [])
    .filter((r) => Boolean(r.keyword))
    .slice(0, 30)
    .map((r) => ({
      keyword: r.keyword!,
      intent: /melhor|top|avalia/i.test(r.keyword!)
        ? "comparativo"
        : /preco|valor|orcamento|comprar/i.test(r.keyword!)
          ? "comercial"
          : "local",
      searchVolume: typeof r.search_volume === "number" ? r.search_volume : null,
      cpc: typeof r.cpc === "number" ? Number(r.cpc.toFixed(2)) : null,
      competition: r.competition ?? null,
      source: "dataforseo",
    }));
}

interface DataForSeoBacklinksResponse {
  tasks?: Array<{
    status_code?: number;
    status_message?: string;
    result?: Array<{
      rank?: number | null;
      backlinks?: number | null;
      referring_domains?: number | null;
      broken_backlinks?: number | null;
    }>;
  }>;
}

export async function fetchDataForSeoBacklinks(
  settings: DataForSeoSettings,
  websiteUrl: string,
): Promise<BacklinksSnapshot> {
  const auth = btoa(`${settings.login}:${settings.password}`);
  const domain = new URL(
    /^https?:\/\//i.test(websiteUrl) ? websiteUrl : `https://${websiteUrl}`,
  ).hostname.replace(/^www\./, "");

  const res = await fetch("https://api.dataforseo.com/v3/backlinks/summary/live", {
    method: "POST",
    headers: {
      Authorization: `Basic ${auth}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([{ target: domain, include_subdomains: true }]),
  });

  const data = (await res.json()) as DataForSeoBacklinksResponse;
  if (!res.ok) throw new Error(`DataForSEO Backlinks HTTP ${res.status}`);
  const task = data.tasks?.[0];
  if (task && task.status_code && task.status_code !== 20000) {
    throw new Error(task.status_message ?? `DataForSEO erro ${task.status_code}`);
  }
  const row = task?.result?.[0];
  return {
    domain,
    rank: row?.rank ?? null,
    backlinks: row?.backlinks ?? null,
    referringDomains: row?.referring_domains ?? null,
    brokenBacklinks: row?.broken_backlinks ?? null,
  };
}

export async function runLocalKeywordResearch(params: {
  seed: string;
  niche: string;
  city: string;
  region: string;
  aiSettings: AiSettings;
  dataForSeoSettings: DataForSeoSettings;
  useAiExpansion?: boolean;
}): Promise<{ ideas: LocalKeywordIdea[]; sourceLabel: string }> {
  const { seed, niche, city, region, aiSettings, dataForSeoSettings, useAiExpansion } = params;
  const state = region !== "all" ? BRAZIL_STATES[region] : undefined;
  const loc = city.trim() || state?.capital || "Brasil";
  const baseTerms = seed.trim()
    ? [seed.trim()]
    : (NICHE_SEEDS[niche] ?? NICHE_SEEDS["all"]!).slice(0, 3);

  // 1. If DataForSEO BYOK is enabled, use real Google Ads volume data
  if (dataForSeoSettings.enabled && dataForSeoSettings.login && dataForSeoSettings.password) {
    const querySeeds = baseTerms.map((t) => (loc !== "Brasil" ? `${t} ${loc}` : t));
    const dfsIdeas = await fetchDataForSeoKeywords(dataForSeoSettings, querySeeds);
    if (dfsIdeas.length > 0) {
      return { ideas: dfsIdeas, sourceLabel: `DataForSEO · ${loc}` };
    }
  }

  // 2. If user asked for AI expansion and has any AI model configured
  if (useAiExpansion && isAiConfigured(aiSettings)) {
    const raw = await callAiModel(aiSettings, {
      system:
        "Você é um especialista em SEO local no Brasil. Retorne APENAS um array JSON válido sem markdown.",
      prompt: `Gere 16 palavras-chave locais de alta intenção comercial para prospectar empresas ou validar demanda no nicho "${seed.trim() || niche}" na região "${loc}".
Cada item do array deve ter: {"keyword": string, "intent": "comercial" | "local" | "comparativo" | "servico"}.`,
      temperature: 0.4,
      maxTokens: 700,
    });
    const clean = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
    const parsed = JSON.parse(clean) as Array<{ keyword?: string; intent?: string }>;
    const validIntents = new Set<KeywordIntent>(["comercial", "local", "comparativo", "servico"]);
    const aiIdeas: LocalKeywordIdea[] = parsed
      .filter((i) => typeof i.keyword === "string" && i.keyword.trim().length > 0)
      .map((i) => ({
        keyword: i.keyword!.trim(),
        intent: validIntents.has(i.intent as KeywordIntent)
          ? (i.intent as KeywordIntent)
          : "local",
        searchVolume: null,
        cpc: null,
        competition: null,
        source: "ai",
      }));
    if (aiIdeas.length > 0) {
      return { ideas: aiIdeas, sourceLabel: `IA (${aiSettings.provider}) · ${loc}` };
    }
  }

  // 3. Free zero-key local heuristic generator
  const freeIdeas = generateFreeLocalKeywords({ seed, niche, city, region });
  return { ideas: freeIdeas, sourceLabel: `Heurística Local Gratuita · ${loc}` };
}
