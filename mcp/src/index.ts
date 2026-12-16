import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import {
  computeLeadScore,
  normalizeLeads,
  type Lead,
  type ScoreProfile,
} from "../../src/lib/leads.ts";
import { runUnifiedLeadSearch } from "../../src/lib/searchEngine.ts";
import { runLeadSiteAudit } from "../../src/lib/siteAudit.ts";
import { generateFreeLocalKeywords, fetchDataForSeoKeywords } from "../../src/lib/keywordResearch.ts";

const server = new McpServer({
  name: "theleadcolectron-mcp",
  version: "1.0.0",
});

server.tool(
  "search_leads",
  "Busca leads reais por nicho, palavra-chave, estado (UF) e cidade usando APIs gratuitas do OpenStreetMap (+ Google Places se GOOGLE_PLACES_API_KEY estiver definida).",
  {
    keyword: z.string().default("").describe("Palavra-chave opcional (ex.: barbearia, padaria)"),
    niche: z
      .enum(["all", "moda", "alimentacao", "beleza", "fitness", "pets", "servicos", "outros"])
      .default("all"),
    region: z.string().default("all").describe("UF brasileira (ex.: RJ, SP, MG) ou 'all'"),
    city: z.string().default("").describe("Cidade opcional (ex.: Volta Redonda, Curitiba)"),
    radiusLevel: z.enum(["compact", "city", "metro"]).default("city"),
    onlyInstagram: z.boolean().default(false),
    scoreProfile: z.enum(["opportunity", "completeness"]).default("opportunity"),
    limit: z.number().int().min(1).max(100).default(25),
  },
  async (args) => {
    const googleKey = (process.env["GOOGLE_PLACES_API_KEY"] ?? "").trim();
    const res = await runUnifiedLeadSearch({
      keyword: args.keyword,
      niche: args.niche,
      region: args.region,
      city: args.city,
      radiusLevel: args.radiusLevel,
      onlyInstagram: args.onlyInstagram,
      apiSettings: {
        useOpenStreetMap: true,
        useGooglePlaces: Boolean(googleKey),
        googlePlacesApiKey: googleKey,
        maxGooglePages: 2,
      },
    });

    const ranked = res.leads
      .map((lead) => ({
        ...lead,
        qualification: computeLeadScore(lead, args.scoreProfile),
      }))
      .sort((a, b) => b.qualification.score - a.qualification.score)
      .slice(0, args.limit);

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              source: res.sourceLabel,
              location: res.locationLabel,
              totalFound: res.leads.length,
              returned: ranked.length,
              warnings: res.warnings,
              leads: ranked,
            },
            null,
            2,
          ),
        },
      ],
    };
  },
);

server.tool(
  "score_leads",
  "Normaliza, deduplica e pontua uma lista de leads brutos (Lead[] ou { meta, leads }) nos perfis opportunity ou completeness.",
  {
    rawLeads: z.unknown().describe("Array de leads ou payload { meta, leads }"),
    profile: z.enum(["opportunity", "completeness"]).default("opportunity"),
  },
  async ({ rawLeads, profile }) => {
    const leads = normalizeLeads(rawLeads);
    const scored = leads
      .map((l) => ({ ...l, qualification: computeLeadScore(l, profile as ScoreProfile) }))
      .sort((a, b) => b.qualification.score - a.qualification.score);

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({ total: scored.length, profile, leads: scored }, null, 2),
        },
      ],
    };
  },
);

server.tool(
  "audit_lead_site",
  "Executa auditoria Lighthouse via Google PageSpeed Insights v5 no site de um lead (usa PAGESPEED_API_KEY ou GOOGLE_PLACES_API_KEY se disponível).",
  {
    url: z.string().min(4).describe("URL do site do lead"),
    strategy: z.enum(["mobile", "desktop"]).default("mobile"),
  },
  async ({ url, strategy }) => {
    const apiKey = (
      process.env["PAGESPEED_API_KEY"] ??
      process.env["GOOGLE_PLACES_API_KEY"] ??
      ""
    ).trim();
    const audit = await runLeadSiteAudit({ url, strategy, apiKey, forceRefresh: true });
    return {
      content: [{ type: "text", text: JSON.stringify(audit, null, 2) }],
    };
  },
);

server.tool(
  "generate_local_keywords",
  "Gera ideias de palavras-chave locais por nicho/cidade (gratuito por padrão; usa DataForSEO se DATAFORSEO_LOGIN e DATAFORSEO_PASSWORD estiverem definidas).",
  {
    seed: z.string().default(""),
    niche: z
      .enum(["all", "moda", "alimentacao", "beleza", "fitness", "pets", "servicos", "outros"])
      .default("all"),
    region: z.string().default("all"),
    city: z.string().default(""),
  },
  async ({ seed, niche, region, city }) => {
    const login = (process.env["DATAFORSEO_LOGIN"] ?? "").trim();
    const password = (process.env["DATAFORSEO_PASSWORD"] ?? "").trim();

    if (login && password && seed.trim()) {
      const ideas = await fetchDataForSeoKeywords(
        { enabled: true, login, password },
        [city.trim() ? `${seed.trim()} ${city.trim()}` : seed.trim()],
      );
      return {
        content: [{ type: "text", text: JSON.stringify({ source: "dataforseo", ideas }, null, 2) }],
      };
    }

    const ideas = generateFreeLocalKeywords({ seed, niche, city, region });
    return {
      content: [{ type: "text", text: JSON.stringify({ source: "heuristic", ideas }, null, 2) }],
    };
  },
);

server.tool(
  "compare_local_competitors",
  "Compara um lead alvo contra concorrentes locais da mesma lista, destacando lacunas de site, Instagram, WhatsApp e avaliações.",
  {
    targetName: z.string().min(1),
    leads: z.array(z.record(z.unknown())),
  },
  async ({ targetName, leads }) => {
    const normalized: Lead[] = normalizeLeads(leads);
    const needle = targetName.toLowerCase().trim();
    const target = normalized.find((l) => l.nome.toLowerCase().includes(needle)) ?? normalized[0];
    if (!target) {
      return { content: [{ type: "text", text: JSON.stringify({ error: "Nenhum lead informado." }) }] };
    }
    const competitors = normalized
      .filter((l) => l.id !== target.id)
      .sort((a, b) => Number(Boolean(b.site)) - Number(Boolean(a.site)) || (b.nota ?? 0) - (a.nota ?? 0))
      .slice(0, 5);

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              target,
              competitors,
              gaps: {
                missingSiteWhileCompetitorsHave:
                  !target.site && competitors.some((c) => Boolean(c.site)),
                missingInstagramWhileCompetitorsHave:
                  !target.instagram && competitors.some((c) => Boolean(c.instagram)),
              },
            },
            null,
            2,
          ),
        },
      ],
    };
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
