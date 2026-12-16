export type LeadStatus = "novo" | "contatado" | "respondeu" | "descartado";
export type ScoreProfile = "opportunity" | "completeness";
export type ScoreTier = "hot" | "warm" | "cold";

export interface LeadAuditIssue {
  id: string;
  title: string;
  displayValue: string | null;
  score: number | null;
}

export interface LeadAuditSummary {
  url: string;
  strategy: "mobile" | "desktop";
  performance: number | null;
  accessibility: number | null;
  bestPractices: number | null;
  seo: number | null;
  lcpMs: number | null;
  cls: number | null;
  tbtMs: number | null;
  isHttps: boolean;
  topIssues: LeadAuditIssue[];
  auditedAt: string;
  source: "pagespeed" | "basic";
}

export type Lead = {
  id: string;
  nome: string;
  endereco: string;
  instagram: string | null;
  site: string | null;
  telefone: string | null;
  whatsapp: string | null;
  email: string | null;
  nota: number | null;
  avaliacoes: number | null;
  horario: string | null;
  mapsUrl: string | null;
  fonte: string | null;
  lat: number | null;
  lon: number | null;
  categoria: string;
  audit?: LeadAuditSummary | null;
};

export const CATEGORIES = [
  "moda",
  "alimentacao",
  "beleza",
  "fitness",
  "pets",
  "servicos",
  "outros",
] as const;

export const LEAD_STATUSES: readonly LeadStatus[] = [
  "novo",
  "contatado",
  "respondeu",
  "descartado",
] as const;

export const REGIONS = [
  "AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO",
];

type Category = (typeof CATEGORIES)[number];

const CATEGORY_SET = new Set<string>(CATEGORIES);

const CATEGORY_ALIASES: Record<string, Category> = {
  moda: "moda",
  fashion: "moda",
  roupas: "moda",
  vestuario: "moda",
  calcados: "moda",
  alimentacao: "alimentacao",
  food: "alimentacao",
  restaurante: "alimentacao",
  restaurantes: "alimentacao",
  gastronomia: "alimentacao",
  padaria: "alimentacao",
  cafeteria: "alimentacao",
  beleza: "beleza",
  beauty: "beleza",
  estetica: "beleza",
  salao: "beleza",
  barbearia: "beleza",
  fitness: "fitness",
  academia: "fitness",
  esportes: "fitness",
  pets: "pets",
  pet: "pets",
  petshop: "pets",
  veterinaria: "pets",
  servicos: "servicos",
  services: "servicos",
  servico: "servicos",
  outros: "outros",
  other: "outros",
};

const OSM_CATEGORY_MAP: Array<[RegExp, Category]> = [
  [/clothes|clothing|fashion|boutique|shoe|tailor|jewelry|bag|accessories|fabric|textile|apparel/i, "moda"],
  [/restaurant|cafe|coffee|bakery|fast_food|bar|pub|food|ice_cream|confectionery|pastry|butcher|supermarket|beverages|pizza|meal|steak|hamburger|sandwich|brunch|sushi/i, "alimentacao"],
  [/beauty|hairdresser|hair_care|barber|cosmetics|perfumery|spa|nail|massage|tattoo|skin_care/i, "beleza"],
  [/fitness|gym|sports_centre|sports_complex|sports|yoga|pilates|martial_arts|athletic/i, "fitness"],
  [/pet|veterinary|animal/i, "pets"],
  [/office|lawyer|legal|accountant|accounting|estate_agent|real_estate|insurance|travel_agency|laundry|dry_cleaning|repair|craft|dentist|dental|clinic|doctor|medical|pharmacy|optician|bank|architect|advertising|design|consulting|physiotherapist|hospital/i, "servicos"],
];

const STATE_NAME_TO_UF: Record<string, string> = {
  acre: "AC",
  alagoas: "AL",
  amapa: "AP",
  amazonas: "AM",
  bahia: "BA",
  ceara: "CE",
  "distrito federal": "DF",
  "espirito santo": "ES",
  goias: "GO",
  maranhao: "MA",
  "mato grosso": "MT",
  "mato grosso do sul": "MS",
  "minas gerais": "MG",
  para: "PA",
  paraiba: "PB",
  parana: "PR",
  pernambuco: "PE",
  piaui: "PI",
  "rio de janeiro": "RJ",
  "rio grande do norte": "RN",
  "rio grande do sul": "RS",
  rondonia: "RO",
  roraima: "RR",
  "santa catarina": "SC",
  "sao paulo": "SP",
  sergipe: "SE",
  tocantins: "TO",
};

const SOCIAL_DOMAINS = new Set([
  "instagram.com",
  "facebook.com",
  "fb.com",
  "linktr.ee",
  "wa.me",
  "api.whatsapp.com",
  "bit.ly",
  "google.com",
  "maps.google.com",
  "ifood.com.br",
]);

function stripAccents(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

function normalizeNullableString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function normalizeRating(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value.replace(",", "."));
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function normalizeInteger(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return Math.round(value);
  }
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed) && parsed >= 0) return Math.round(parsed);
  }
  return null;
}

function inferUfFromText(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const upperMatch = value.match(/(?:^|[\s,\-/])([A-Z]{2})(?:$|[\s,\-/])/);
  if (upperMatch?.[1] && REGIONS.includes(upperMatch[1])) {
    return upperMatch[1];
  }
  const normalized = stripAccents(value);
  for (const [name, uf] of Object.entries(STATE_NAME_TO_UF)) {
    if (normalized.includes(name)) return uf;
  }
  return null;
}

function normalizeUrl(value: unknown): string | null {
  const str = normalizeNullableString(value);
  if (!str) return null;
  if (/^https?:\/\//i.test(str)) return str;
  if (str.includes(".") && !str.includes(" ")) return `https://${str}`;
  return null;
}

function normalizeInstagramUrl(value: unknown): string | null {
  const str = normalizeNullableString(value);
  if (!str) return null;
  if (/^https?:\/\//i.test(str)) {
    return /instagram\.com/i.test(str) ? str : null;
  }
  const cleaned = str
    .replace(/^@+/, "")
    .replace(/^(?:www\.)?instagram\.com\//i, "")
    .replace(/^\/+|\/+$/g, "")
    .trim();
  if (!cleaned || /\s/.test(cleaned)) return null;
  return `https://instagram.com/${cleaned}`;
}

export function extractPhoneDigits(phone: string | null | undefined): string {
  if (!phone) return "";
  return phone.replace(/\D/g, "");
}

export function deriveWhatsAppUrl(
  phone: string | null,
  explicitWhatsapp?: unknown,
): string | null {
  const explicit = normalizeNullableString(explicitWhatsapp);
  if (explicit) {
    if (/^https?:\/\/(wa\.me|api\.whatsapp\.com)/i.test(explicit)) return explicit;
    const digits = extractPhoneDigits(explicit);
    if (digits.length >= 10) {
      const normalized = digits.startsWith("55") ? digits : `55${digits}`;
      return `https://wa.me/${normalized}`;
    }
  }

  if (!phone) return null;
  const digits = extractPhoneDigits(phone);
  // Brazilian mobile: 11 digits (DDD + 9XXXXXXXX) or 13 digits (55 + DDD + 9XXXXXXXX)
  if (digits.length === 13 && digits.startsWith("55") && digits.charAt(4) === "9") {
    return `https://wa.me/${digits}`;
  }
  if (digits.length === 11 && digits.charAt(2) === "9") {
    return `https://wa.me/55${digits}`;
  }
  return null;
}

export function buildGoogleMapsUrl(
  nome: string,
  endereco: string,
  explicitUrl?: unknown,
): string {
  const explicit = normalizeUrl(explicitUrl);
  if (explicit) return explicit;
  const query = endereco && !stripAccents(endereco).includes("nao informado")
    ? `${nome} ${endereco}`
    : nome;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

export function buildInstagramSearchUrl(nome: string, endereco: string): string {
  const cityMatch = endereco.match(/,\s*([^,-]+?)\s*-\s*[A-Z]{2}/);
  const city = cityMatch?.[1]?.trim() ?? "";
  const query = city
    ? `site:instagram.com "${nome}" ${city}`
    : `site:instagram.com "${nome}"`;
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

function extractDomain(url: string | null): string | null {
  if (!url) return null;
  try {
    const host = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
    if (!host || SOCIAL_DOMAINS.has(host)) return null;
    return host;
  } catch {
    return null;
  }
}

function enrichAddressWithUf(endereco: string, fallbackUf: string | null): string {
  if (!endereco || !fallbackUf) return endereco;
  const lower = stripAccents(endereco);
  if (lower.includes("nao informado")) return endereco;
  if (new RegExp(`(?:-|,|\\s)${fallbackUf}(?:$|\\s|,)`).test(endereco.toUpperCase())) {
    return endereco;
  }
  return `${endereco} - ${fallbackUf}`;
}

export interface LeadScoreResult {
  score: number;
  tier: ScoreTier;
  reasons: string[];
}

export function computeLeadScore(lead: Lead, profile: ScoreProfile): LeadScoreResult {
  let score = 0;
  const reasons: string[] = [];
  const hasRealAddress =
    Boolean(lead.endereco) && !stripAccents(lead.endereco).includes("nao informado");
  const hasContact = Boolean(lead.telefone || lead.whatsapp);

  if (profile === "opportunity") {
    if (hasContact) {
      score += 30;
      reasons.push("Contato direto");
    }
    if (lead.whatsapp) {
      score += 10;
      reasons.push("WhatsApp");
    }
    if (!lead.site) {
      score += 25;
      reasons.push("Sem site (oportunidade)");
    } else if (lead.audit && lead.audit.performance !== null && lead.audit.performance < 55) {
      score += 20;
      reasons.push(`Site lento (${lead.audit.performance}/100 — redesign)`);
    } else {
      score += 5;
      reasons.push("Site (redesign)");
    }
    if (lead.instagram) {
      score += 15;
      reasons.push("Instagram ativo");
    } else if (hasContact) {
      score += 10;
      reasons.push("Sem Instagram");
    }
    if (hasRealAddress) {
      score += 10;
      reasons.push("Endereço completo");
    }
    if (lead.nota !== null || lead.email || lead.horario) {
      score += 10;
      reasons.push(lead.nota !== null ? `Nota ${lead.nota.toFixed(1)}` : "Dados extras");
    }
  } else {
    if (hasContact) {
      score += 25;
      reasons.push(lead.whatsapp ? "WhatsApp/Telefone" : "Telefone");
    }
    if (lead.site) {
      score += 20;
      reasons.push("Site");
    }
    if (lead.instagram) {
      score += 20;
      reasons.push("Instagram");
    }
    if (lead.nota !== null) {
      score += lead.nota >= 4.0 ? 15 : 10;
      reasons.push(`Nota ${lead.nota.toFixed(1)}`);
    }
    if (hasRealAddress) {
      score += 10;
      reasons.push("Endereço completo");
    }
    if (lead.email || lead.horario) {
      score += 10;
      reasons.push(lead.email ? "Email" : "Horário");
    }
  }

  const clamped = Math.min(100, Math.max(0, score));
  const tier: ScoreTier = clamped >= 70 ? "hot" : clamped >= 45 ? "warm" : "cold";
  return { score: clamped, tier, reasons };
}

interface RawLead {
  id?: unknown;
  nome?: unknown;
  endereco?: unknown;
  instagram?: unknown;
  site?: unknown;
  website?: unknown;
  telefone?: unknown;
  whatsapp?: unknown;
  email?: unknown;
  nota?: unknown;
  nota_google?: unknown;
  avaliacoes?: unknown;
  horario?: unknown;
  mapsUrl?: unknown;
  fonte?: unknown;
  lat?: unknown;
  lon?: unknown;
  lng?: unknown;
  categoria?: unknown;
  categoria_osm?: unknown;
  audit?: unknown;
}

interface RawLeadPayload {
  meta?: {
    nicho?: unknown;
    regiao?: unknown;
    fonte?: unknown;
    modo_demo?: unknown;
  } | null;
  leads?: unknown;
}

function normalizeCoord(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function resolveKnownCategory(value: unknown): Category | null {
  if (typeof value !== "string") return null;
  const slug = stripAccents(value);
  if (!slug) return null;
  if (CATEGORY_SET.has(slug)) return slug as Category;
  return CATEGORY_ALIASES[slug] ?? null;
}

function normalizeCategory(
  rawCategory: unknown,
  osmCategory: unknown,
  fallbackNiche?: unknown,
): Category {
  const direct = resolveKnownCategory(rawCategory);
  if (direct) return direct;

  if (typeof osmCategory === "string" && osmCategory.trim() !== "") {
    const directOsm = resolveKnownCategory(osmCategory);
    if (directOsm) return directOsm;
    for (const [pattern, cat] of OSM_CATEGORY_MAP) {
      if (pattern.test(osmCategory)) return cat;
    }
  }

  const fromMeta = resolveKnownCategory(fallbackNiche);
  if (fromMeta) return fromMeta;

  return "outros";
}

function dedupeSignature(nome: string, endereco: string): string {
  const n = stripAccents(nome)
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const e = stripAccents(endereco)
    .replace(/\b\d{5}-?\d{3}\b/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return `${n}|${e}`;
}

function phoneDedupeKey(phone: string | null): string | null {
  const digits = extractPhoneDigits(phone);
  if (digits.length < 10) return null;
  return digits.slice(-10);
}

export function normalizeLeads(raw: unknown): Lead[] {
  let items: unknown[] | null = null;
  let fallbackNiche: unknown;
  let fallbackUf: string | null = null;
  let fallbackFonte: string | null = null;

  if (Array.isArray(raw)) {
    items = raw;
  } else if (raw && typeof raw === "object") {
    const payload = raw as RawLeadPayload;
    if (Array.isArray(payload.leads)) {
      items = payload.leads;
      if (payload.meta && typeof payload.meta === "object") {
        fallbackNiche = payload.meta.nicho;
        fallbackUf = inferUfFromText(payload.meta.regiao);
        fallbackFonte = normalizeNullableString(payload.meta.fonte);
      }
    }
  }

  if (!items) return [];

  const result: Lead[] = [];
  const byId = new Map<string, Lead>();
  const bySignature = new Map<string, Lead>();
  const byPhone = new Map<string, Lead>();
  const byDomain = new Map<string, Lead>();

  items.forEach((entry, index) => {
    if (!entry || typeof entry !== "object") return;
    const item = entry as RawLead;

    const nome = typeof item.nome === "string" ? item.nome.trim() : "";
    if (!nome) return;

    const rawEndereco = typeof item.endereco === "string" ? item.endereco.trim() : "";
    const endereco = enrichAddressWithUf(rawEndereco, fallbackUf);
    const explicitId =
      item.id !== undefined && item.id !== null && String(item.id).trim() !== ""
        ? String(item.id).trim()
        : null;
    const id = explicitId ?? String(index);

    const rawSite = normalizeUrl(item.site) ?? normalizeUrl(item.website);
    const instagram =
      normalizeInstagramUrl(item.instagram) ??
      (rawSite && /instagram\.com/i.test(rawSite) ? rawSite : null);
    const site = rawSite && /instagram\.com/i.test(rawSite) ? null : rawSite;
    const telefone = normalizeNullableString(item.telefone);
    const whatsapp = deriveWhatsAppUrl(telefone, item.whatsapp);
    const email = normalizeNullableString(item.email);
    const nota = normalizeRating(item.nota) ?? normalizeRating(item.nota_google);
    const avaliacoes = normalizeInteger(item.avaliacoes);
    const horario = normalizeNullableString(item.horario);
    const mapsUrl = buildGoogleMapsUrl(nome, endereco, item.mapsUrl);
    const fonte = normalizeNullableString(item.fonte) ?? fallbackFonte;
    const lat = normalizeCoord(item.lat);
    const lon = normalizeCoord(item.lon ?? item.lng);
    const audit =
      item.audit && typeof item.audit === "object"
        ? (item.audit as LeadAuditSummary)
        : null;

    const lead: Lead = {
      id,
      nome,
      endereco,
      instagram,
      site,
      telefone,
      whatsapp,
      email,
      nota,
      avaliacoes,
      horario,
      mapsUrl,
      fonte,
      lat,
      lon,
      categoria: normalizeCategory(item.categoria, item.categoria_osm, fallbackNiche),
      audit,
    };

    const sig = dedupeSignature(lead.nome, lead.endereco);
    const pKey = phoneDedupeKey(lead.telefone);
    const dKey = extractDomain(lead.site);
    const normalizedName = stripAccents(lead.nome);

    const phoneMatch = pKey ? byPhone.get(pKey) : undefined;
    const domainMatch = dKey ? byDomain.get(dKey) : undefined;
    const validPhoneMatch =
      phoneMatch &&
      (stripAccents(phoneMatch.nome) === normalizedName ||
        stripAccents(phoneMatch.nome).includes(normalizedName) ||
        normalizedName.includes(stripAccents(phoneMatch.nome)))
        ? phoneMatch
        : undefined;
    const validDomainMatch =
      domainMatch &&
      (stripAccents(domainMatch.nome) === normalizedName ||
        stripAccents(domainMatch.nome).includes(normalizedName) ||
        normalizedName.includes(stripAccents(domainMatch.nome)))
        ? domainMatch
        : undefined;

    const existing =
      (explicitId ? byId.get(explicitId) : undefined) ??
      bySignature.get(sig) ??
      validPhoneMatch ??
      validDomainMatch;

    if (existing) {
      existing.instagram = existing.instagram ?? lead.instagram;
      existing.site = existing.site ?? lead.site;
      existing.telefone = existing.telefone ?? lead.telefone;
      existing.whatsapp = existing.whatsapp ?? lead.whatsapp;
      existing.email = existing.email ?? lead.email;
      existing.nota = existing.nota ?? lead.nota;
      existing.avaliacoes = existing.avaliacoes ?? lead.avaliacoes;
      existing.horario = existing.horario ?? lead.horario;
      existing.lat = existing.lat ?? lead.lat;
      existing.lon = existing.lon ?? lead.lon;
      existing.audit = existing.audit ?? lead.audit ?? null;
      if (
        (!existing.endereco || stripAccents(existing.endereco).includes("nao informado")) &&
        lead.endereco
      ) {
        existing.endereco = lead.endereco;
      }
      if (lead.mapsUrl && !existing.mapsUrl) {
        existing.mapsUrl = lead.mapsUrl;
      }
      if (existing.categoria === "outros" && lead.categoria !== "outros") {
        existing.categoria = lead.categoria;
      }
      return;
    }

    result.push(lead);
    if (explicitId) byId.set(explicitId, lead);
    bySignature.set(sig, lead);
    if (pKey) byPhone.set(pKey, lead);
    if (dKey) byDomain.set(dKey, lead);
  });

  return result;
}

export const MOCK_LEADS: Lead[] = normalizeLeads([
  {
    id: "m1",
    nome: "Ateliê Marina Vasques",
    endereco: "Rua Trinta e Três, 120 - Vila Santa Cecília, Volta Redonda - RJ",
    instagram: "https://instagram.com/atelie.marinavasques",
    site: "https://ateliemarinavasques.com.br",
    telefone: "(24) 3348-2210",
    nota: 4.7,
    categoria: "moda",
  },
  {
    id: "m2",
    nome: "Cantina Nonna Rosa",
    endereco: "Av. Paulo de Frontin, 845 - Aterrado, Volta Redonda - RJ",
    instagram: "https://instagram.com/cantinanonnarosa",
    site: "https://nonnarosavr.com.br",
    telefone: "(24) 3342-7781",
    nota: 4.5,
    categoria: "alimentacao",
  },
  {
    id: "m3",
    nome: "Studio Bella Pelle Estética",
    endereco: "Rua Simão da Cunha Gago, 57 - Jardim Amália, Volta Redonda - RJ",
    instagram: "https://instagram.com/bellapelle.studio",
    site: null,
    telefone: "(24) 99871-4402",
    nota: 4.9,
    categoria: "beleza",
  },
  {
    id: "m4",
    nome: "Iron House Training Center",
    endereco: "Rua Quinhentos e Vinte, 310 - Retiro, Volta Redonda - RJ",
    instagram: "https://instagram.com/ironhouse.vr",
    site: "https://ironhousevr.com.br",
    telefone: "(24) 3345-0091",
    nota: 4.3,
    categoria: "fitness",
  },
  {
    id: "m5",
    nome: "Pet Cariocando Banho & Tosa",
    endereco: "Rua Décima, 402 - Niterói, Volta Redonda - RJ",
    instagram: "https://instagram.com/petcariocando",
    site: null,
    telefone: "(24) 98812-6677",
    nota: 4.1,
    categoria: "pets",
  },
  {
    id: "m6",
    nome: "Contábil Siderúrgica Assessoria",
    endereco: "Rua Sessenta e Um, 88 - Sessenta, Volta Redonda - RJ",
    instagram: null,
    site: "https://contabilsiderurgica.com.br",
    telefone: "(24) 3339-1145",
    nota: 3.8,
    categoria: "servicos",
  },
  {
    id: "m7",
    nome: "Boutique Laço & Linho",
    endereco: "Rua Vinte, 233 - Vila Santa Cecília, Volta Redonda - RJ",
    instagram: "https://instagram.com/lacoelinho",
    site: "https://lacoelinho.com.br",
    telefone: null,
    nota: 4.6,
    categoria: "moda",
  },
  {
    id: "m8",
    nome: "Padaria Grão Dourado",
    endereco: "Rua Oito, 91 - Conforto, Volta Redonda - RJ",
    instagram: "https://instagram.com/graodouradopadaria",
    site: null,
    telefone: "(24) 3346-3312",
    nota: 4.4,
    categoria: "alimentacao",
  },
  {
    id: "m9",
    nome: "Barbearia Velho Aço",
    endereco: "Av. Amaral Peixoto, 1020 - Aterrado, Volta Redonda - RJ",
    instagram: "https://instagram.com/barbeariavelhoaco",
    site: "https://velhoaco.com.br",
    telefone: "(24) 99745-8890",
    nota: 4.8,
    categoria: "beleza",
  },
  {
    id: "m10",
    nome: "Clínica Vida Animal",
    endereco: "Rua Trinta e Cinco, 640 - Laranjal, Volta Redonda - RJ",
    instagram: null,
    site: "https://clinicavidaanimalvr.com.br",
    telefone: "(24) 3350-2244",
    nota: 4.2,
    categoria: "pets",
  },
  {
    id: "m11",
    nome: "CrossBox Volta Redonda",
    endereco: "Rua Quarenta e Dois, 15 - São Geraldo, Volta Redonda - RJ",
    instagram: "https://instagram.com/crossbox.vr",
    site: null,
    telefone: "(24) 98890-3321",
    nota: 4.0,
    categoria: "fitness",
  },
  {
    id: "m12",
    nome: "Marcenaria Serra & Cedro",
    endereco: "Rua Cento e Quatro, 507 - Santo Agostinho, Volta Redonda - RJ",
    instagram: "https://instagram.com/serraecedro",
    site: "https://serraecedro.com.br",
    telefone: "(24) 3341-9987",
    nota: 3.9,
    categoria: "outros",
  },
]);

export type LoadLeadsResult = {
  leads: Lead[];
  isDemo: boolean;
  sourceLabel: string;
};

export async function loadLeads(): Promise<LoadLeadsResult> {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}dados.json`, { cache: "no-store" });
    if (!res.ok) throw new Error("not found");
    const raw: unknown = await res.json();
    const leads = normalizeLeads(raw);
    if (leads.length === 0) throw new Error("empty");

    let isDemo = false;
    let source = "OpenStreetMap";
    let regiao = "";

    if (raw && typeof raw === "object" && !Array.isArray(raw)) {
      const payload = raw as RawLeadPayload;
      if (payload.meta && typeof payload.meta === "object") {
        if (typeof payload.meta.modo_demo === "boolean") {
          isDemo = payload.meta.modo_demo;
        }
        if (typeof payload.meta.fonte === "string" && payload.meta.fonte.trim()) {
          source = payload.meta.fonte.trim();
        }
        if (typeof payload.meta.regiao === "string" && payload.meta.regiao.trim()) {
          regiao = payload.meta.regiao.trim();
        }
      }
    }

    return {
      leads,
      isDemo,
      sourceLabel: regiao ? `${source} · ${regiao}` : source,
    };
  } catch {
    return {
      leads: MOCK_LEADS,
      isDemo: true,
      sourceLabel: "Demo",
    };
  }
}
