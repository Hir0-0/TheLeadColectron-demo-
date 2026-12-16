import type { LeadAuditIssue, LeadAuditSummary } from "./leads";

const AUDIT_CACHE_KEY = "tlc.site-audits";
const AUDIT_SETTINGS_KEY = "tlc.pagespeed-key";
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

export function loadPageSpeedKey(): string {
  try {
    return (localStorage.getItem(AUDIT_SETTINGS_KEY) ?? "").trim();
  } catch {
    return "";
  }
}

export function savePageSpeedKey(key: string): void {
  try {
    localStorage.setItem(AUDIT_SETTINGS_KEY, key.trim());
  } catch {
    // ignore storage errors
  }
}

function loadAuditCache(): Record<string, LeadAuditSummary> {
  try {
    const raw = localStorage.getItem(AUDIT_CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, LeadAuditSummary>) : {};
  } catch {
    return {};
  }
}

function saveAuditCache(cache: Record<string, LeadAuditSummary>): void {
  try {
    const entries = Object.entries(cache).slice(-80);
    localStorage.setItem(AUDIT_CACHE_KEY, JSON.stringify(Object.fromEntries(entries)));
  } catch {
    // ignore quota errors
  }
}

function cacheKey(url: string, strategy: "mobile" | "desktop"): string {
  return `${strategy}:${url.replace(/\/+$/, "").toLowerCase()}`;
}

export function getCachedSiteAudit(
  url: string,
  strategy: "mobile" | "desktop" = "mobile",
): LeadAuditSummary | null {
  const cache = loadAuditCache();
  const entry = cache[cacheKey(url, strategy)];
  if (!entry) return null;
  const age = Date.now() - Date.parse(entry.auditedAt);
  if (!Number.isFinite(age) || age > CACHE_TTL_MS) return null;
  return entry;
}

interface PageSpeedAuditEntry {
  id?: string;
  title?: string;
  displayValue?: string;
  score?: number | null;
  numericValue?: number;
}

interface PageSpeedResponse {
  lighthouseResult?: {
    categories?: {
      performance?: { score?: number | null };
      accessibility?: { score?: number | null };
      "best-practices"?: { score?: number | null };
      seo?: { score?: number | null };
    };
    audits?: Record<string, PageSpeedAuditEntry>;
  };
  error?: {
    code?: number;
    message?: string;
  };
}

function pctScore(value: number | null | undefined): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return Math.round(value * 100);
}

const IMPORTANT_AUDIT_IDS = [
  "largest-contentful-paint",
  "total-blocking-time",
  "cumulative-layout-shift",
  "first-contentful-paint",
  "meta-description",
  "document-title",
  "viewport",
  "is-on-https",
  "image-alt",
  "render-blocking-resources",
  "unused-javascript",
  "uses-responsive-images",
  "color-contrast",
  "crawlable-anchors",
];

export async function runLeadSiteAudit(options: {
  url: string;
  strategy?: "mobile" | "desktop";
  apiKey?: string;
  forceRefresh?: boolean;
}): Promise<LeadAuditSummary> {
  const strategy = options.strategy ?? "mobile";
  const normalizedUrl = /^https?:\/\//i.test(options.url.trim())
    ? options.url.trim()
    : `https://${options.url.trim()}`;

  if (!options.forceRefresh) {
    const cached = getCachedSiteAudit(normalizedUrl, strategy);
    if (cached) return cached;
  }

  const isHttps = normalizedUrl.toLowerCase().startsWith("https://");
  const params = new URLSearchParams({
    url: normalizedUrl,
    strategy,
    locale: "pt_BR",
  });
  params.append("category", "performance");
  params.append("category", "accessibility");
  params.append("category", "best-practices");
  params.append("category", "seo");

  const effectiveKey = (options.apiKey ?? loadPageSpeedKey()).trim();
  if (effectiveKey) {
    params.set("key", effectiveKey);
  }

  const res = await fetch(
    `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${params.toString()}`,
    { headers: { Accept: "application/json" } },
  );

  const data = (await res.json()) as PageSpeedResponse;

  if (!res.ok) {
    if (res.status === 429) {
      throw new Error(
        "Cota gratuita anônima do Google PageSpeed atingida (HTTP 429). Adicione uma Google API Key gratuita em APIs → PageSpeed / Google Places para liberar 25.000 auditorias/dia.",
      );
    }
    throw new Error(data.error?.message ?? `PageSpeed API HTTP ${res.status}`);
  }

  const cats = data.lighthouseResult?.categories;
  const audits = data.lighthouseResult?.audits ?? {};

  const topIssues: LeadAuditIssue[] = [];
  for (const id of IMPORTANT_AUDIT_IDS) {
    const a = audits[id];
    if (!a || !a.title) continue;
    if (typeof a.score === "number" && a.score < 0.9) {
      topIssues.push({
        id,
        title: a.title,
        displayValue: a.displayValue ?? null,
        score: Math.round(a.score * 100),
      });
    }
  }
  topIssues.sort((a, b) => (a.score ?? 100) - (b.score ?? 100));

  const lcpMs = audits["largest-contentful-paint"]?.numericValue ?? null;
  const cls = audits["cumulative-layout-shift"]?.numericValue ?? null;
  const tbtMs = audits["total-blocking-time"]?.numericValue ?? null;

  const summary: LeadAuditSummary = {
    url: normalizedUrl,
    strategy,
    performance: pctScore(cats?.performance?.score),
    accessibility: pctScore(cats?.accessibility?.score),
    bestPractices: pctScore(cats?.["best-practices"]?.score),
    seo: pctScore(cats?.seo?.score),
    lcpMs: typeof lcpMs === "number" && Number.isFinite(lcpMs) ? Math.round(lcpMs) : null,
    cls: typeof cls === "number" && Number.isFinite(cls) ? Number(cls.toFixed(3)) : null,
    tbtMs: typeof tbtMs === "number" && Number.isFinite(tbtMs) ? Math.round(tbtMs) : null,
    isHttps,
    topIssues: topIssues.slice(0, 6),
    auditedAt: new Date().toISOString(),
    source: "pagespeed",
  };

  const cache = loadAuditCache();
  cache[cacheKey(normalizedUrl, strategy)] = summary;
  saveAuditCache(cache);
  return summary;
}
