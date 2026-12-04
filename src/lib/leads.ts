export const IS_DEMO = true;

export type Lead = {
  id: string;
  nome: string;
  endereco: string;
  instagram: string | null;
  site: string | null;
  telefone: string | null;
  nota: number | null;
  categoria: string;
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

export const REGIONS = [
  "AC","AL","AP","AM","BA","CE","DF","ES","GO","MA","MT","MS","MG","PA","PB","PR","PE","PI","RJ","RN","RS","RO","RR","SC","SP","SE","TO",
];

export const MOCK_LEADS: Lead[] = [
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
  [/clothes|fashion|boutique|shoes|tailor|jewelry|bag|accessories|fabric|textile/i, "moda"],
  [/restaurant|cafe|bakery|fast_food|bar|pub|food|ice_cream|confectionery|pastry|butcher|supermarket|beverages/i, "alimentacao"],
  [/beauty|hairdresser|barber|cosmetics|perfumery|spa|nail|massage|tattoo/i, "beleza"],
  [/fitness|gym|sports_centre|sports|yoga|pilates|martial_arts/i, "fitness"],
  [/pet|veterinary|animal/i, "pets"],
  [/office|lawyer|accountant|estate_agent|insurance|travel_agency|laundry|dry_cleaning|repair|craft|dentist|clinic|doctor|pharmacy|optician|bank/i, "servicos"],
];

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

interface RawLead {
  id?: unknown;
  nome?: unknown;
  endereco?: unknown;
  instagram?: unknown;
  site?: unknown;
  website?: unknown;
  telefone?: unknown;
  nota?: unknown;
  nota_google?: unknown;
  categoria?: unknown;
  categoria_osm?: unknown;
}

interface RawLeadPayload {
  meta?: {
    nicho?: unknown;
  } | null;
  leads?: unknown;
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

function dedupeKey(nome: string, endereco: string): string {
  const n = stripAccents(nome).replace(/\s+/g, " ");
  const e = stripAccents(endereco).replace(/\s+/g, " ");
  return `${n}|${e}`;
}

export function normalizeLeads(raw: unknown): Lead[] {
  let items: unknown[] | null = null;
  let fallbackNiche: unknown;

  if (Array.isArray(raw)) {
    items = raw;
  } else if (raw && typeof raw === "object") {
    const payload = raw as RawLeadPayload;
    if (Array.isArray(payload.leads)) {
      items = payload.leads;
      if (payload.meta && typeof payload.meta === "object") {
        fallbackNiche = payload.meta.nicho;
      }
    }
  }

  if (!items) return [];

  const result: Lead[] = [];
  const byId = new Map<string, Lead>();
  const bySignature = new Map<string, Lead>();

  items.forEach((entry, index) => {
    if (!entry || typeof entry !== "object") return;
    const item = entry as RawLead;

    const nome = typeof item.nome === "string" ? item.nome.trim() : "";
    if (!nome) return;

    const endereco = typeof item.endereco === "string" ? item.endereco.trim() : "";
    const explicitId =
      item.id !== undefined && item.id !== null && String(item.id).trim() !== ""
        ? String(item.id).trim()
        : null;
    const id = explicitId ?? String(index);

    const lead: Lead = {
      id,
      nome,
      endereco,
      instagram: normalizeNullableString(item.instagram),
      site: normalizeNullableString(item.site) ?? normalizeNullableString(item.website),
      telefone: normalizeNullableString(item.telefone),
      nota: normalizeRating(item.nota) ?? normalizeRating(item.nota_google),
      categoria: normalizeCategory(item.categoria, item.categoria_osm, fallbackNiche),
    };

    const sig = dedupeKey(lead.nome, lead.endereco);
    const existing = (explicitId ? byId.get(explicitId) : undefined) ?? bySignature.get(sig);

    if (existing) {
      existing.instagram = existing.instagram ?? lead.instagram;
      existing.site = existing.site ?? lead.site;
      existing.telefone = existing.telefone ?? lead.telefone;
      existing.nota = existing.nota ?? lead.nota;
      if (existing.categoria === "outros" && lead.categoria !== "outros") {
        existing.categoria = lead.categoria;
      }
      return;
    }

    result.push(lead);
    if (explicitId) byId.set(explicitId, lead);
    bySignature.set(sig, lead);
  });

  return result;
}

export async function loadLeads(): Promise<Lead[]> {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}dados.json`, { cache: "no-store" });
    if (!res.ok) throw new Error("not found");
    const raw: unknown = await res.json();
    const leads = normalizeLeads(raw);
    if (leads.length === 0) throw new Error("empty");
    return leads;
  } catch {
    return MOCK_LEADS;
  }
}
