import { normalizeLeads, type Lead } from "./leads";

export type BBox = [south: number, west: number, north: number, east: number];
export type RadiusLevel = "compact" | "city" | "metro";

export interface StateInfo {
  uf: string;
  name: string;
  capital: string;
  lat: number;
  lon: number;
}

export const BRAZIL_STATES: Record<string, StateInfo> = {
  AC: { uf: "AC", name: "Acre", capital: "Rio Branco", lat: -9.975, lon: -67.824 },
  AL: { uf: "AL", name: "Alagoas", capital: "Maceió", lat: -9.666, lon: -35.735 },
  AP: { uf: "AP", name: "Amapá", capital: "Macapá", lat: 0.034, lon: -51.069 },
  AM: { uf: "AM", name: "Amazonas", capital: "Manaus", lat: -3.119, lon: -60.021 },
  BA: { uf: "BA", name: "Bahia", capital: "Salvador", lat: -12.971, lon: -38.501 },
  CE: { uf: "CE", name: "Ceará", capital: "Fortaleza", lat: -3.732, lon: -38.527 },
  DF: { uf: "DF", name: "Distrito Federal", capital: "Brasília", lat: -15.794, lon: -47.882 },
  ES: { uf: "ES", name: "Espírito Santo", capital: "Vitória", lat: -20.315, lon: -40.312 },
  GO: { uf: "GO", name: "Goiás", capital: "Goiânia", lat: -16.686, lon: -49.264 },
  MA: { uf: "MA", name: "Maranhão", capital: "São Luís", lat: -2.53, lon: -44.306 },
  MT: { uf: "MT", name: "Mato Grosso", capital: "Cuiabá", lat: -15.601, lon: -56.097 },
  MS: { uf: "MS", name: "Mato Grosso do Sul", capital: "Campo Grande", lat: -20.469, lon: -54.62 },
  MG: { uf: "MG", name: "Minas Gerais", capital: "Belo Horizonte", lat: -19.916, lon: -43.934 },
  PA: { uf: "PA", name: "Pará", capital: "Belém", lat: -1.455, lon: -48.502 },
  PB: { uf: "PB", name: "Paraíba", capital: "João Pessoa", lat: -7.119, lon: -34.845 },
  PR: { uf: "PR", name: "Paraná", capital: "Curitiba", lat: -25.428, lon: -49.273 },
  PE: { uf: "PE", name: "Pernambuco", capital: "Recife", lat: -8.047, lon: -34.877 },
  PI: { uf: "PI", name: "Piauí", capital: "Teresina", lat: -5.092, lon: -42.803 },
  RJ: { uf: "RJ", name: "Rio de Janeiro", capital: "Rio de Janeiro", lat: -22.906, lon: -43.172 },
  RN: { uf: "RN", name: "Rio Grande do Norte", capital: "Natal", lat: -5.794, lon: -35.211 },
  RS: { uf: "RS", name: "Rio Grande do Sul", capital: "Porto Alegre", lat: -30.034, lon: -51.217 },
  RO: { uf: "RO", name: "Rondônia", capital: "Porto Velho", lat: -8.761, lon: -63.903 },
  RR: { uf: "RR", name: "Roraima", capital: "Boa Vista", lat: 2.823, lon: -60.675 },
  SC: { uf: "SC", name: "Santa Catarina", capital: "Florianópolis", lat: -27.595, lon: -48.548 },
  SP: { uf: "SP", name: "São Paulo", capital: "São Paulo", lat: -23.55, lon: -46.633 },
  SE: { uf: "SE", name: "Sergipe", capital: "Aracaju", lat: -10.947, lon: -37.073 },
  TO: { uf: "TO", name: "Tocantins", capital: "Palmas", lat: -10.184, lon: -48.333 },
};

const OVERPASS_ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];

const NICHE_OVERPASS_FILTERS: Record<string, string[]> = {
  moda: [
    '["shop"~"clothes|boutique|shoes|fashion|jewelry|bag|tailor|accessories|fabric|watches"]',
  ],
  alimentacao: [
    '["amenity"~"restaurant|cafe|fast_food|bakery|bar|pub|ice_cream|food_court"]',
    '["shop"~"bakery|pastry|confectionery|coffee|chocolate|deli|butcher"]',
  ],
  beleza: [
    '["shop"~"beauty|hairdresser|cosmetics|perfumery|massage|tattoo"]',
    '["amenity"="spa"]',
  ],
  fitness: [
    '["leisure"~"fitness_centre|sports_centre"]',
    '["sport"~"fitness|gym|yoga|pilates|crossfit|martial_arts"]',
  ],
  pets: [
    '["shop"~"pet|pet_grooming"]',
    '["amenity"~"veterinary|animal_boarding"]',
  ],
  servicos: [
    '["office"~"company|lawyer|accountant|estate_agent|insurance|architect|advertising_agency|graphic_design|it|consulting"]',
    '["amenity"~"clinic|dentist|doctors|pharmacy"]',
    '["shop"~"laundry|dry_cleaning|optician|travel_agency|copyshop|printing|computer|mobile_phone"]',
  ],
  outros: [
    '["shop"~"optician|florist|furniture|interior_decoration|gift|books|stationery|electronics|jewelry"]',
    '["craft"]',
  ],
  all: [
    '["shop"~"clothes|boutique|beauty|hairdresser|bakery|pet|optician|jewelry|shoes|florist|furniture"]',
    '["amenity"~"restaurant|cafe|clinic|dentist|veterinary"]',
    '["leisure"~"fitness_centre|sports_centre"]',
    '["office"~"company|architect|lawyer|accountant|graphic_design|advertising_agency"]',
  ],
};

const NICHE_SEARCH_TERMS: Record<string, string[]> = {
  moda: ["loja de roupas", "boutique", "calçados", "moda feminina"],
  alimentacao: ["padaria", "pizzaria", "cafeteria", "hamburgueria", "restaurante"],
  beleza: ["barbearia", "salão de beleza", "clínica estética", "esmalteria"],
  fitness: ["academia", "pilates", "crossfit", "estúdio funcional"],
  pets: ["pet shop", "clínica veterinária", "banho e tosa", "veterinário"],
  servicos: ["odontologia", "arquitetura", "advocacia", "imobiliária", "contabilidade"],
  outros: ["ótica", "floricultura", "móveis", "papelaria"],
  all: ["barbearia", "padaria", "pet shop", "boutique", "odontologia"],
};

const KEYWORD_TO_OSM_TAGS: Array<[RegExp, string[]]> = [
  [/padaria|panificadora|confeitaria/i, ['["shop"~"bakery|pastry|confectionery"]']],
  [/pizzaria|pizza/i, ['["amenity"="restaurant"]["cuisine"~"pizza",i]']],
  [/cafe|cafeteria|coffee/i, ['["amenity"="cafe"]', '["shop"="coffee"]']],
  [/barbearia|barber/i, ['["shop"="hairdresser"]']],
  [/salao|cabeleireiro|estetica|beleza|manicure|esmalteria/i, ['["shop"~"beauty|hairdresser|cosmetics"]']],
  [/academia|crossfit|pilates|fitness|musculacao|yoga/i, ['["leisure"~"fitness_centre|sports_centre"]']],
  [/pet|veterinar|banho e tosa/i, ['["shop"~"pet|pet_grooming"]', '["amenity"="veterinary"]']],
  [/roupa|moda|boutique|calcado|sapato/i, ['["shop"~"clothes|boutique|shoes|fashion"]']],
  [/dentista|odontolog/i, ['["amenity"="dentist"]']],
  [/clinica|medic/i, ['["amenity"~"clinic|doctors"]']],
  [/arquitet|design|agencia|publicidade|marketing/i, ['["office"~"architect|graphic_design|advertising_agency|company"]']],
  [/advog|advocacia|juridic/i, ['["office"="lawyer"]']],
  [/contabil|contador/i, ['["office"="accountant"]']],
  [/imobiliaria|imoveis/i, ['["office"="estate_agent"]']],
  [/otica|oculos/i, ['["shop"="optician"]']],
];

const NOISE_NAME_PATTERNS: RegExp[] = [
  /\bacademia\s+(popular|da\s+cidade|ao\s+ar\s+livre|da\s+terceira\s+idade|da\s+saude|publica)\b/i,
  /\brestaurante\s+(popular|universitario|comunitario)\b/i,
  /\bbom\s+prato\b/i,
  /\b(escola|colegio|creche)\s+(municipal|estadual|federal|publica)\b/i,
  /\b(posto\s+de\s+saude|unidade\s+basica|ubs|upa|prefeitura|secretaria\s+municipal|camara\s+municipal|forum)\b/i,
  /\b(praca|parque\s+municipal|estacao\s+de|terminal\s+rodoviario|cemiterio)\b/i,
];

function isNonCommercialNoise(name: string, categoryTag: string | null): boolean {
  const normalized = name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
  if (normalized.length < 2) return true;
  if (NOISE_NAME_PATTERNS.some((re) => re.test(normalized))) return true;
  if (
    categoryTag &&
    /^(boundary|highway|place|railway|natural|waterway|landuse=residential|leisure=park|leisure=playground)/i.test(
      categoryTag,
    )
  ) {
    return true;
  }
  return false;
}

const STATE_NAME_MAP = new Map<string, string>(
  Object.values(BRAZIL_STATES).map((s) => [
    s.name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase(),
    s.uf,
  ]),
);

function stateNameToUf(stateName?: string | null): string | null {
  if (!stateName) return null;
  const upper = stateName.trim().toUpperCase();
  if (upper in BRAZIL_STATES) return upper;
  const normalized = stateName
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
  return STATE_NAME_MAP.get(normalized) ?? null;
}

function radiusToDelta(radiusLevel: RadiusLevel): number {
  if (radiusLevel === "compact") return 0.045;
  if (radiusLevel === "metro") return 0.16;
  return 0.095;
}

function makeBBoxAround(lat: number, lon: number, delta: number): BBox {
  return [lat - delta, lon - delta, lat + delta, lon + delta];
}

function adjustBBoxForRadius(bbox: BBox, radiusLevel: RadiusLevel): BBox {
  const [s, w, n, e] = bbox;
  const cLat = (s + n) / 2;
  const cLon = (w + e) / 2;
  const latSpan = Math.abs(n - s);
  const lonSpan = Math.abs(e - w);

  if (radiusLevel === "compact") {
    const half = Math.min(Math.max(Math.min(latSpan, lonSpan) / 4, 0.03), 0.055);
    return [cLat - half, cLon - half, cLat + half, cLon + half];
  }
  if (radiusLevel === "metro") {
    const halfLat = Math.min(Math.max(latSpan * 0.75, 0.14), 0.24);
    const halfLon = Math.min(Math.max(lonSpan * 0.75, 0.14), 0.24);
    return [cLat - halfLat, cLon - halfLon, cLat + halfLat, cLon + halfLon];
  }
  const halfLat = Math.min(Math.max(latSpan / 2, 0.05), 0.16);
  const halfLon = Math.min(Math.max(lonSpan / 2, 0.05), 0.16);
  return [cLat - halfLat, cLon - halfLon, cLat + halfLat, cLon + halfLon];
}

async function fetchWithTimeout(url: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export interface ResolvedArea {
  bbox: BBox | null;
  label: string;
  uf: string | null;
  cityName: string | null;
}

interface PhotonFeature {
  properties?: {
    osm_type?: string;
    osm_id?: number;
    osm_key?: string;
    osm_value?: string;
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    locality?: string;
    city?: string;
    state?: string;
    postcode?: string;
    countrycode?: string;
    extent?: [number, number, number, number];
  };
  geometry?: {
    coordinates?: [number, number];
  };
}

interface PhotonResponse {
  features?: PhotonFeature[];
}

interface NominatimItem {
  place_id?: number;
  osm_type?: string;
  osm_id?: number;
  name?: string;
  display_name?: string;
  category?: string;
  type?: string;
  boundingbox?: [string, string, string, string];
  lat?: string;
  lon?: string;
  address?: {
    road?: string;
    house_number?: string;
    suburb?: string;
    neighbourhood?: string;
    city?: string;
    town?: string;
    municipality?: string;
    village?: string;
    state?: string;
    postcode?: string;
    "ISO3166-2-lvl4"?: string;
  };
  extratags?: Record<string, string> | null;
}

async function geocodeCity(
  city: string,
  stateUf: string | null,
  radiusLevel: RadiusLevel,
): Promise<ResolvedArea | null> {
  const stateInfo = stateUf ? BRAZIL_STATES[stateUf] : undefined;
  const query = stateInfo ? `${city}, ${stateInfo.name}, Brasil` : `${city}, Brasil`;

  try {
    const res = await fetchWithTimeout(
      `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=5`,
      { headers: { Accept: "application/json" } },
      5500,
    );
    if (res.ok) {
      const data = (await res.json()) as PhotonResponse;
      const features = data.features ?? [];
      const brFeature =
        features.find((f) => f.properties?.countrycode?.toUpperCase() === "BR") ?? features[0];
      if (brFeature) {
        const props = brFeature.properties;
        const coords = brFeature.geometry?.coordinates;
        let bbox: BBox | null = null;
        if (props?.extent && props.extent.length === 4) {
          const [minLon, maxLat, maxLon, minLat] = props.extent;
          bbox = adjustBBoxForRadius([minLat, minLon, maxLat, maxLon], radiusLevel);
        } else if (coords && coords.length === 2) {
          bbox = makeBBoxAround(coords[1], coords[0], radiusToDelta(radiusLevel));
        }
        if (bbox) {
          const detectedUf = stateUf ?? stateNameToUf(props?.state);
          const cityName = props?.city ?? props?.name ?? city;
          return {
            bbox,
            uf: detectedUf,
            cityName,
            label: detectedUf ? `${cityName} - ${detectedUf}` : cityName,
          };
        }
      }
    }
  } catch {
    // fallback to Nominatim
  }

  try {
    const res = await fetchWithTimeout(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=1&countrycodes=br&q=${encodeURIComponent(query)}`,
      { headers: { Accept: "application/json" } },
      6500,
    );
    if (res.ok) {
      const items = (await res.json()) as NominatimItem[];
      const first = items[0];
      if (first) {
        let bbox: BBox | null = null;
        if (first.boundingbox && first.boundingbox.length === 4) {
          const [s, n, w, e] = first.boundingbox.map(Number) as [number, number, number, number];
          if ([s, n, w, e].every(Number.isFinite)) {
            bbox = adjustBBoxForRadius([s, w, n, e], radiusLevel);
          }
        } else if (first.lat && first.lon) {
          bbox = makeBBoxAround(Number(first.lat), Number(first.lon), radiusToDelta(radiusLevel));
        }
        if (bbox) {
          const detectedUf =
            stateUf ??
            first.address?.["ISO3166-2-lvl4"]?.replace(/^BR-/, "") ??
            stateNameToUf(first.address?.state);
          const cityName =
            first.address?.city ?? first.address?.town ?? first.address?.municipality ?? first.name ?? city;
          return {
            bbox,
            uf: detectedUf,
            cityName,
            label: detectedUf ? `${cityName} - ${detectedUf}` : cityName,
          };
        }
      }
    }
  } catch {
    // ignore
  }

  return null;
}

export async function resolveSearchArea(
  region: string,
  city: string,
  keyword: string,
  radiusLevel: RadiusLevel = "city",
): Promise<ResolvedArea> {
  const uf = region !== "all" && region in BRAZIL_STATES ? region : null;
  const trimmedCity = city.trim();

  if (trimmedCity) {
    const geocoded = await geocodeCity(trimmedCity, uf, radiusLevel);
    if (geocoded) return geocoded;
  }

  if (uf) {
    const st = BRAZIL_STATES[uf]!;
    return {
      bbox: makeBBoxAround(st.lat, st.lon, radiusToDelta(radiusLevel)),
      uf: st.uf,
      cityName: st.capital,
      label: `${st.capital} - ${st.uf}`,
    };
  }

  if (keyword.trim()) {
    return {
      bbox: null,
      uf: null,
      cityName: null,
      label: "Brasil",
    };
  }

  const sp = BRAZIL_STATES["SP"]!;
  return {
    bbox: makeBBoxAround(sp.lat, sp.lon, radiusToDelta(radiusLevel)),
    uf: sp.uf,
    cityName: sp.capital,
    label: `${sp.capital} - ${sp.uf}`,
  };
}

function escapeOverpassRegex(value: string): string {
  return value.replace(/[\\.*+?^${}()|[\]"]/g, "\\$&");
}

function buildOverpassQuery(
  bbox: BBox,
  niche: string,
  keyword: string,
  onlyInstagram: boolean,
): string {
  const [s, w, n, e] = bbox;
  const b = `${s.toFixed(5)},${w.toFixed(5)},${n.toFixed(5)},${e.toFixed(5)}`;
  const kw = keyword.trim();
  const nameFilter = kw ? `["name"~"${escapeOverpassRegex(kw)}",i]` : '["name"]';
  const filters = NICHE_OVERPASS_FILTERS[niche] ?? NICHE_OVERPASS_FILTERS["all"]!;

  const clauses: string[] = [];

  if (onlyInstagram) {
    if (kw || niche === "all") {
      clauses.push(`nwr["contact:instagram"]${nameFilter}(${b});`);
      clauses.push(`nwr["instagram"]${nameFilter}(${b});`);
    } else {
      for (const f of filters) {
        clauses.push(`nwr${f}["contact:instagram"]["name"](${b});`);
        clauses.push(`nwr${f}["instagram"]["name"](${b});`);
      }
    }
  } else if (kw) {
    clauses.push(`nwr["shop"]${nameFilter}(${b});`);
    clauses.push(`nwr["amenity"]${nameFilter}(${b});`);
    clauses.push(`nwr["office"]${nameFilter}(${b});`);
    clauses.push(`nwr["leisure"]${nameFilter}(${b});`);
    clauses.push(`nwr["craft"]${nameFilter}(${b});`);
    for (const [pattern, tagSelectors] of KEYWORD_TO_OSM_TAGS) {
      if (pattern.test(kw)) {
        for (const sel of tagSelectors) {
          clauses.push(`nwr${sel}["name"](${b});`);
        }
      }
    }
  } else {
    for (const f of filters) {
      clauses.push(`nwr${f}["name"](${b});`);
    }
  }

  return `[out:json][timeout:10];(${clauses.join("")});out center 150;`;
}

interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat?: number; lon?: number };
  tags?: Record<string, string>;
}

interface OverpassResponse {
  elements?: OverpassElement[];
}

function formatOsmAddress(tags: Record<string, string>, area: ResolvedArea): string {
  const street = tags["addr:street"];
  const number = tags["addr:housenumber"];
  const suburb = tags["addr:suburb"] ?? tags["addr:neighbourhood"];
  const city = tags["addr:city"] ?? tags["addr:town"] ?? tags["addr:municipality"] ?? area.cityName;
  const uf = stateNameToUf(tags["addr:state"]) ?? area.uf;
  const postcode = tags["addr:postcode"];

  const parts: string[] = [];
  if (street) parts.push(number ? `${street}, ${number}` : street);
  if (suburb) parts.push(suburb);
  if (city) parts.push(uf ? `${city} - ${uf}` : city);
  else if (uf) parts.push(uf);
  if (postcode) parts.push(postcode);

  return parts.length > 0 ? parts.join(", ") : area.label;
}

function inferOsmCategoryTag(tags: Record<string, string>): string | null {
  for (const key of ["shop", "amenity", "leisure", "sport", "office", "craft"]) {
    const val = tags[key];
    if (val) return `${key}=${val}`;
  }
  return null;
}

function cleanPhone(value: string | null | undefined): string | null {
  if (!value) return null;
  const first = value.split(";")[0]?.trim();
  return first && first.length > 0 ? first : null;
}

interface RawCollectedLead {
  id: string;
  nome: string;
  endereco: string;
  telefone: string | null;
  whatsapp: string | null;
  email: string | null;
  website: string | null;
  instagram: string | null;
  nota_google: number | null;
  horario: string | null;
  mapsUrl: string | null;
  fonte: string;
  lat: number | null;
  lon: number | null;
  categoria_osm: string | null;
}

function mapOverpassElementToRaw(el: OverpassElement, area: ResolvedArea): RawCollectedLead | null {
  const tags = el.tags ?? {};
  const nome = tags["name"]?.trim();
  if (!nome) return null;
  const catTag = inferOsmCategoryTag(tags);
  if (isNonCommercialNoise(nome, catTag)) return null;

  const telefone = cleanPhone(
    tags["phone"] ??
      tags["contact:phone"] ??
      tags["contact:mobile"] ??
      tags["contact:whatsapp"] ??
      tags["mobile"] ??
      null,
  );
  const whatsapp = tags["contact:whatsapp"] ?? tags["whatsapp"] ?? null;
  const email = tags["email"] ?? tags["contact:email"] ?? null;
  const website = tags["website"] ?? tags["contact:website"] ?? tags["url"] ?? null;
  const instagram = tags["contact:instagram"] ?? tags["instagram"] ?? null;
  const horario = tags["opening_hours"] ?? null;
  const lat = el.lat ?? el.center?.lat ?? null;
  const lon = el.lon ?? el.center?.lon ?? null;
  const mapsUrl =
    typeof lat === "number" && typeof lon === "number"
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(nome)}&center=${lat},${lon}`
      : null;

  return {
    id: `osm_${el.type.charAt(0)}${el.id}`,
    nome,
    endereco: formatOsmAddress(tags, area),
    telefone,
    whatsapp,
    email,
    website,
    instagram,
    nota_google: null,
    horario,
    mapsUrl,
    fonte: "OpenStreetMap",
    lat: typeof lat === "number" ? lat : null,
    lon: typeof lon === "number" ? lon : null,
    categoria_osm: catTag,
  };
}

async function queryOverpassMirror(
  endpoint: string,
  query: string,
  timeoutMs: number,
): Promise<OverpassElement[]> {
  const res = await fetchWithTimeout(
    endpoint,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
        Accept: "application/json",
      },
      body: `data=${encodeURIComponent(query)}`,
    },
    timeoutMs,
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = await res.text();
  if (!text.trim().startsWith("{")) {
    throw new Error("Non-JSON Overpass response");
  }
  const json = JSON.parse(text) as OverpassResponse;
  if (!Array.isArray(json.elements)) {
    throw new Error("Invalid Overpass payload");
  }
  return json.elements;
}

async function searchOverpass(
  area: ResolvedArea,
  niche: string,
  keyword: string,
  onlyInstagram: boolean,
): Promise<RawCollectedLead[]> {
  if (!area.bbox) return [];
  const query = buildOverpassQuery(area.bbox, niche, keyword, onlyInstagram);
  const timeoutMs = onlyInstagram ? 7000 : 4500;
  const elements = await Promise.any(
    OVERPASS_ENDPOINTS.map((endpoint) => queryOverpassMirror(endpoint, query, timeoutMs)),
  );
  return elements
    .map((el) => mapOverpassElementToRaw(el, area))
    .filter((item): item is RawCollectedLead => item !== null);
}

function formatNominatimAddress(item: NominatimItem, area: ResolvedArea): string {
  const addr = item.address;
  if (!addr) return item.display_name ?? area.label;

  const street = addr.road;
  const number = addr.house_number;
  const suburb = addr.suburb ?? addr.neighbourhood;
  const city = addr.city ?? addr.town ?? addr.municipality ?? addr.village ?? area.cityName;
  const uf =
    addr["ISO3166-2-lvl4"]?.replace(/^BR-/, "") ?? stateNameToUf(addr.state) ?? area.uf;
  const postcode = addr.postcode;

  const parts: string[] = [];
  if (street) parts.push(number ? `${street}, ${number}` : street);
  if (suburb) parts.push(suburb);
  if (city) parts.push(uf ? `${city} - ${uf}` : city);
  else if (uf) parts.push(uf);
  if (postcode) parts.push(postcode);

  return parts.length > 0 ? parts.join(", ") : item.display_name ?? area.label;
}

function extractNominatimContacts(extra?: Record<string, string> | null) {
  const tags = extra ?? {};
  return {
    telefone: cleanPhone(
      tags["phone"] ??
        tags["contact:phone"] ??
        tags["contact:mobile"] ??
        tags["contact:whatsapp"] ??
        tags["mobile"] ??
        null,
    ),
    whatsapp: tags["contact:whatsapp"] ?? tags["whatsapp"] ?? null,
    email: tags["email"] ?? tags["contact:email"] ?? null,
    website: tags["website"] ?? tags["contact:website"] ?? tags["url"] ?? null,
    instagram: tags["contact:instagram"] ?? tags["instagram"] ?? null,
    horario: tags["opening_hours"] ?? null,
  };
}

async function searchNominatim(
  area: ResolvedArea,
  niche: string,
  keyword: string,
): Promise<RawCollectedLead[]> {
  const kw = keyword.trim();
  const terms = kw
    ? [kw]
    : (NICHE_SEARCH_TERMS[niche] ?? NICHE_SEARCH_TERMS["all"]!).slice(0, 4);

  const collected: RawCollectedLead[] = [];

  for (const term of terms) {
    const params = new URLSearchParams({
      format: "jsonv2",
      addressdetails: "1",
      extratags: "1",
      countrycodes: "br",
      dedupe: "1",
      limit: kw ? "40" : "25",
    });

    params.set("q", term);
    if (area.bbox) {
      const [s, w, n, e] = area.bbox;
      params.set("viewbox", `${w.toFixed(5)},${n.toFixed(5)},${e.toFixed(5)},${s.toFixed(5)}`);
      params.set("bounded", "1");
    }

    try {
      const res = await fetchWithTimeout(
        `https://nominatim.openstreetmap.org/search?${params.toString()}`,
        { headers: { Accept: "application/json" } },
        6500,
      );
      if (!res.ok) continue;
      const items = (await res.json()) as NominatimItem[];
      for (const item of items) {
        const nome = item.name?.trim();
        if (!nome) continue;
        const catTag = item.category && item.type ? `${item.category}=${item.type}` : null;
        if (isNonCommercialNoise(nome, catTag)) continue;

        const contacts = extractNominatimContacts(item.extratags);
        const lat = item.lat ? Number(item.lat) : null;
        const lon = item.lon ? Number(item.lon) : null;
        collected.push({
          id: `nom_${item.osm_type?.charAt(0) ?? "p"}${item.osm_id ?? item.place_id ?? collected.length}`,
          nome,
          endereco: formatNominatimAddress(item, area),
          ...contacts,
          nota_google: null,
          mapsUrl: null,
          fonte: "OpenStreetMap",
          lat: lat !== null && Number.isFinite(lat) ? lat : null,
          lon: lon !== null && Number.isFinite(lon) ? lon : null,
          categoria_osm: catTag,
        });
      }
      if (collected.length >= 65) break;
    } catch {
      // continue to next term
    }
  }

  return collected;
}

async function lookupNominatimTags(
  osmKeys: string[],
): Promise<Map<string, ReturnType<typeof extractNominatimContacts>>> {
  const map = new Map<string, ReturnType<typeof extractNominatimContacts>>();
  const unique = Array.from(new Set(osmKeys)).slice(0, 45);
  if (unique.length === 0) return map;

  try {
    const res = await fetchWithTimeout(
      `https://nominatim.openstreetmap.org/lookup?osm_ids=${encodeURIComponent(unique.join(","))}&format=jsonv2&extratags=1`,
      { headers: { Accept: "application/json" } },
      6500,
    );
    if (!res.ok) return map;
    const items = (await res.json()) as NominatimItem[];
    for (const item of items) {
      const prefix = item.osm_type?.charAt(0).toUpperCase();
      if (prefix && item.osm_id) {
        map.set(`${prefix}${item.osm_id}`, extractNominatimContacts(item.extratags));
      }
    }
  } catch {
    // non-fatal enrichment failure
  }
  return map;
}

async function searchPhoton(
  area: ResolvedArea,
  niche: string,
  keyword: string,
): Promise<RawCollectedLead[]> {
  const kw = keyword.trim();
  const terms = kw
    ? [kw]
    : (NICHE_SEARCH_TERMS[niche] ?? NICHE_SEARCH_TERMS["all"]!).slice(0, 3);

  const allFeatures: PhotonFeature[] = [];

  const responses = await Promise.allSettled(
    terms.map(async (term) => {
      const query =
        area.label && area.label !== "Brasil" ? `${term} ${area.label}` : `${term} Brasil`;
      const params = new URLSearchParams({ q: query, limit: "25" });
      if (area.bbox) {
        const [s, w, n, e] = area.bbox;
        params.set("bbox", `${w.toFixed(5)},${s.toFixed(5)},${e.toFixed(5)},${n.toFixed(5)}`);
      }
      const res = await fetchWithTimeout(
        `https://photon.komoot.io/api/?${params.toString()}`,
        { headers: { Accept: "application/json" } },
        6000,
      );
      if (!res.ok) return [];
      const data = (await res.json()) as PhotonResponse;
      return data.features ?? [];
    }),
  );

  for (const r of responses) {
    if (r.status === "fulfilled") {
      allFeatures.push(...r.value);
    }
  }

  const validFeatures = allFeatures.filter((f) => {
    const p = f.properties;
    if (!p?.name) return false;
    if (p.countrycode && p.countrycode.toUpperCase() !== "BR") return false;
    const catTag = p.osm_key && p.osm_value ? `${p.osm_key}=${p.osm_value}` : null;
    if (isNonCommercialNoise(p.name, catTag)) return false;
    return true;
  });

  const osmKeys = validFeatures
    .map((f) => {
      const t = f.properties?.osm_type?.toUpperCase();
      const id = f.properties?.osm_id;
      return t && id ? `${t}${id}` : null;
    })
    .filter((k): k is string => Boolean(k));

  const enriched = await lookupNominatimTags(osmKeys);

  return validFeatures.map((f, idx) => {
    const p = f.properties!;
    const coords = f.geometry?.coordinates;
    const uf = stateNameToUf(p.state) ?? area.uf;
    const city = p.city ?? area.cityName;
    const parts: string[] = [];
    if (p.street) parts.push(p.housenumber ? `${p.street}, ${p.housenumber}` : p.street);
    if (p.district ?? p.locality) parts.push((p.district ?? p.locality)!);
    if (city) parts.push(uf ? `${city} - ${uf}` : city);
    else if (uf) parts.push(uf);
    if (p.postcode) parts.push(p.postcode);

    const osmKey = p.osm_type && p.osm_id ? `${p.osm_type.toUpperCase()}${p.osm_id}` : "";
    const contacts = enriched.get(osmKey);

    return {
      id: `ph_${p.osm_type ?? "n"}${p.osm_id ?? idx}`,
      nome: p.name!,
      endereco: parts.length > 0 ? parts.join(", ") : area.label,
      telefone: contacts?.telefone ?? null,
      whatsapp: contacts?.whatsapp ?? null,
      email: contacts?.email ?? null,
      website: contacts?.website ?? null,
      instagram: contacts?.instagram ?? null,
      nota_google: null,
      horario: contacts?.horario ?? null,
      mapsUrl: null,
      fonte: "OpenStreetMap",
      lat: coords && coords.length === 2 && Number.isFinite(coords[1]) ? coords[1] : null,
      lon: coords && coords.length === 2 && Number.isFinite(coords[0]) ? coords[0] : null,
      categoria_osm: p.osm_key && p.osm_value ? `${p.osm_key}=${p.osm_value}` : null,
    };
  });
}

export interface OsmSearchResult {
  leads: Lead[];
  enginesUsed: string[];
}

export async function searchOsmLeads(params: {
  area: ResolvedArea;
  keyword: string;
  niche: string;
  onlyInstagram?: boolean;
}): Promise<OsmSearchResult> {
  const { area, keyword, niche, onlyInstagram = false } = params;

  const [overpassRes, nominatimRes] = await Promise.allSettled([
    searchOverpass(area, niche, keyword, onlyInstagram),
    onlyInstagram ? Promise.resolve<RawCollectedLead[]>([]) : searchNominatim(area, niche, keyword),
  ]);

  const overpassItems = overpassRes.status === "fulfilled" ? overpassRes.value : [];
  const nominatimItems = nominatimRes.status === "fulfilled" ? nominatimRes.value : [];

  const combined: RawCollectedLead[] = [...overpassItems, ...nominatimItems];
  const enginesUsed: string[] = [];
  if (overpassItems.length > 0) enginesUsed.push("Overpass");
  if (nominatimItems.length > 0) enginesUsed.push("Nominatim");

  // Always complement with Photon + batch /lookup when we have fewer than 30 leads
  if (!onlyInstagram && combined.length < 30) {
    const photonItems = await searchPhoton(area, niche, keyword);
    if (photonItems.length > 0) {
      combined.push(...photonItems);
      enginesUsed.push("Photon");
    }
  } else if (onlyInstagram && combined.length === 0) {
    const fallbackNom = await searchNominatim(area, niche, keyword);
    if (fallbackNom.length > 0) {
      combined.push(...fallbackNom);
      enginesUsed.push("Nominatim");
    }
  }

  let leads = normalizeLeads({
    meta: {
      nicho: niche !== "all" ? niche : undefined,
      regiao: area.label,
      fonte: "OpenStreetMap",
    },
    leads: combined,
  });

  if (onlyInstagram) {
    leads = leads.filter((l) => l.instagram !== null);
  }

  return { leads, enginesUsed };
}

export interface RealSearchParams {
  keyword: string;
  niche: string;
  region: string;
  city: string;
  radiusLevel?: RadiusLevel;
  onlyInstagram?: boolean;
}

export interface RealSearchResult {
  leads: Lead[];
  sourceLabel: string;
  locationLabel: string;
}

export async function searchRealLeads(params: RealSearchParams): Promise<RealSearchResult> {
  const { keyword, niche, region, city, radiusLevel = "city", onlyInstagram = false } = params;
  const area = await resolveSearchArea(region, city, keyword, radiusLevel);
  const { leads, enginesUsed } = await searchOsmLeads({
    area,
    keyword,
    niche,
    onlyInstagram,
  });
  const engineLabel =
    enginesUsed.length > 0 ? `OpenStreetMap (${enginesUsed.join(" + ")})` : "OpenStreetMap";
  return {
    leads,
    sourceLabel: `${engineLabel} · ${area.label}`,
    locationLabel: area.label,
  };
}
