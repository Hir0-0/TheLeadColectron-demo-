import { normalizeLeads, type Lead } from "./leads";

export type BBox = [south: number, west: number, north: number, east: number];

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
    '["shop"~"clothes|boutique|shoes|fashion|jewelry|bag|tailor|accessories|fabric"]',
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
  outros: ['["shop"]', '["craft"]'],
  all: [
    '["shop"~"clothes|boutique|beauty|hairdresser|bakery|pet|optician|jewelry|shoes"]',
    '["amenity"~"restaurant|cafe|clinic|dentist|veterinary"]',
    '["leisure"~"fitness_centre|sports_centre"]',
    '["office"~"company|architect|lawyer|accountant|graphic_design|advertising_agency"]',
  ],
};

const NICHE_SEARCH_TERMS: Record<string, string[]> = {
  moda: ["loja de roupas", "boutique"],
  alimentacao: ["restaurante", "padaria"],
  beleza: ["salão de beleza", "barbearia"],
  fitness: ["academia", "pilates"],
  pets: ["pet shop", "veterinária"],
  servicos: ["escritório", "clínica"],
  outros: ["loja", "comércio"],
  all: ["restaurante", "loja"],
};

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

function makeBBoxAround(lat: number, lon: number, delta = 0.08): BBox {
  return [lat - delta, lon - delta, lat + delta, lon + delta];
}

function clampBBox(bbox: BBox, maxSpan = 0.28): BBox {
  const [s, w, n, e] = bbox;
  const latSpan = Math.abs(n - s);
  const lonSpan = Math.abs(e - w);
  const cLat = (s + n) / 2;
  const cLon = (w + e) / 2;
  const halfLat = Math.min(Math.max(latSpan / 2, 0.04), maxSpan / 2);
  const halfLon = Math.min(Math.max(lonSpan / 2, 0.04), maxSpan / 2);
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

interface ResolvedArea {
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

async function geocodeCity(city: string, stateUf: string | null): Promise<ResolvedArea | null> {
  const stateInfo = stateUf ? BRAZIL_STATES[stateUf] : undefined;
  const query = stateInfo ? `${city}, ${stateInfo.name}, Brasil` : `${city}, Brasil`;

  // 1. Try Photon (fast, reliable CORS)
  try {
    const res = await fetchWithTimeout(
      `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=5`,
      { headers: { Accept: "application/json" } },
      6000,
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
          bbox = clampBBox([minLat, minLon, maxLat, maxLon]);
        } else if (coords && coords.length === 2) {
          bbox = makeBBoxAround(coords[1], coords[0], 0.08);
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

  // 2. Fallback to Nominatim
  try {
    const res = await fetchWithTimeout(
      `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=1&countrycodes=br&q=${encodeURIComponent(query)}`,
      { headers: { Accept: "application/json" } },
      7000,
    );
    if (res.ok) {
      const items = (await res.json()) as NominatimItem[];
      const first = items[0];
      if (first) {
        let bbox: BBox | null = null;
        if (first.boundingbox && first.boundingbox.length === 4) {
          const [s, n, w, e] = first.boundingbox.map(Number) as [number, number, number, number];
          if ([s, n, w, e].every(Number.isFinite)) {
            bbox = clampBBox([s, w, n, e]);
          }
        } else if (first.lat && first.lon) {
          bbox = makeBBoxAround(Number(first.lat), Number(first.lon), 0.08);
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

async function resolveSearchArea(
  region: string,
  city: string,
  keyword: string,
): Promise<ResolvedArea> {
  const uf = region !== "all" && region in BRAZIL_STATES ? region : null;
  const trimmedCity = city.trim();

  if (trimmedCity) {
    const geocoded = await geocodeCity(trimmedCity, uf);
    if (geocoded) return geocoded;
  }

  if (uf) {
    const st = BRAZIL_STATES[uf]!;
    return {
      bbox: makeBBoxAround(st.lat, st.lon, 0.09),
      uf: st.uf,
      cityName: st.capital,
      label: `${st.capital} - ${st.uf}`,
    };
  }

  // No city and no state selected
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
    bbox: makeBBoxAround(sp.lat, sp.lon, 0.08),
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
  } else {
    for (const f of filters) {
      clauses.push(`nwr${f}["name"](${b});`);
    }
  }

  return `[out:json][timeout:12];(${clauses.join("")});out center 80;`;
}

interface OverpassElement {
  type: string;
  id: number;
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
  if (street) {
    parts.push(number ? `${street}, ${number}` : street);
  }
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

function mapOverpassElementToRaw(el: OverpassElement, area: ResolvedArea) {
  const tags = el.tags ?? {};
  const nome = tags["name"]?.trim();
  if (!nome) return null;

  const telefone = cleanPhone(
    tags["phone"] ??
      tags["contact:phone"] ??
      tags["contact:mobile"] ??
      tags["contact:whatsapp"] ??
      tags["mobile"] ??
      null,
  );

  const website = tags["website"] ?? tags["contact:website"] ?? tags["url"] ?? null;
  const instagram = tags["contact:instagram"] ?? tags["instagram"] ?? null;

  return {
    id: `osm_${el.type.charAt(0)}${el.id}`,
    nome,
    endereco: formatOsmAddress(tags, area),
    telefone,
    website,
    instagram,
    nota_google: null,
    categoria_osm: inferOsmCategoryTag(tags),
  };
}

async function queryOverpassMirror(endpoint: string, query: string): Promise<OverpassElement[]> {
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
    8500,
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
): Promise<ReturnType<typeof mapOverpassElementToRaw>[]> {
  if (!area.bbox) return [];
  const query = buildOverpassQuery(area.bbox, niche, keyword, onlyInstagram);
  const elements = await Promise.any(
    OVERPASS_ENDPOINTS.map((endpoint) => queryOverpassMirror(endpoint, query)),
  );
  return elements.map((el) => mapOverpassElementToRaw(el, area)).filter(Boolean);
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
    website: tags["website"] ?? tags["contact:website"] ?? tags["url"] ?? null,
    instagram: tags["contact:instagram"] ?? tags["instagram"] ?? null,
  };
}

async function searchNominatim(
  area: ResolvedArea,
  niche: string,
  keyword: string,
): Promise<ReturnType<typeof mapOverpassElementToRaw>[]> {
  const kw = keyword.trim();
  const terms = kw
    ? [kw]
    : (NICHE_SEARCH_TERMS[niche] ?? NICHE_SEARCH_TERMS["all"]!).slice(0, 2);

  const collected: ReturnType<typeof mapOverpassElementToRaw>[] = [];

  for (const term of terms) {
    const params = new URLSearchParams({
      format: "jsonv2",
      addressdetails: "1",
      extratags: "1",
      countrycodes: "br",
      limit: kw ? "35" : "25",
    });

    if (area.bbox) {
      const [s, w, n, e] = area.bbox;
      params.set("q", term);
      params.set("viewbox", `${w.toFixed(5)},${n.toFixed(5)},${e.toFixed(5)},${s.toFixed(5)}`);
      params.set("bounded", "1");
    } else {
      params.set("q", term);
    }

    try {
      const res = await fetchWithTimeout(
        `https://nominatim.openstreetmap.org/search?${params.toString()}`,
        { headers: { Accept: "application/json" } },
        8000,
      );
      if (!res.ok) continue;
      const items = (await res.json()) as NominatimItem[];
      for (const item of items) {
        const nome = item.name?.trim();
        if (!nome) continue;
        if (item.category === "boundary" || item.category === "highway" || item.category === "place") {
          continue;
        }
        const contacts = extractNominatimContacts(item.extratags);
        const catTag = item.category && item.type ? `${item.category}=${item.type}` : null;

        collected.push({
          id: `nom_${item.osm_type?.charAt(0) ?? "p"}${item.osm_id ?? item.place_id ?? collected.length}`,
          nome,
          endereco: formatNominatimAddress(item, area),
          ...contacts,
          nota_google: null,
          categoria_osm: catTag,
        });
      }
    } catch {
      // ignore and continue to next term or fallback
    }
  }

  return collected;
}

async function lookupNominatimTags(
  osmKeys: string[],
): Promise<Map<string, ReturnType<typeof extractNominatimContacts>>> {
  const map = new Map<string, ReturnType<typeof extractNominatimContacts>>();
  const unique = Array.from(new Set(osmKeys)).slice(0, 40);
  if (unique.length === 0) return map;

  try {
    const res = await fetchWithTimeout(
      `https://nominatim.openstreetmap.org/lookup?osm_ids=${encodeURIComponent(unique.join(","))}&format=jsonv2&extratags=1`,
      { headers: { Accept: "application/json" } },
      7000,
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
): Promise<ReturnType<typeof mapOverpassElementToRaw>[]> {
  const kw = keyword.trim();
  const baseTerm = kw || (NICHE_SEARCH_TERMS[niche]?.[0] ?? "comércio");
  const query = area.label && area.label !== "Brasil" ? `${baseTerm} ${area.label}` : `${baseTerm} Brasil`;

  const params = new URLSearchParams({ q: query, limit: "30" });
  if (area.bbox) {
    const [s, w, n, e] = area.bbox;
    params.set("bbox", `${w.toFixed(5)},${s.toFixed(5)},${e.toFixed(5)},${n.toFixed(5)}`);
  }

  try {
    const res = await fetchWithTimeout(
      `https://photon.komoot.io/api/?${params.toString()}`,
      { headers: { Accept: "application/json" } },
      7000,
    );
    if (!res.ok) return [];
    const data = (await res.json()) as PhotonResponse;
    const features = (data.features ?? []).filter((f) => {
      const p = f.properties;
      if (!p?.name) return false;
      if (p.countrycode && p.countrycode.toUpperCase() !== "BR") return false;
      if (p.osm_key === "boundary" || p.osm_key === "highway" || p.osm_key === "place") return false;
      return true;
    });

    const osmKeys = features
      .map((f) => {
        const t = f.properties?.osm_type?.toUpperCase();
        const id = f.properties?.osm_id;
        return t && id ? `${t}${id}` : null;
      })
      .filter((k): k is string => Boolean(k));

    const enriched = await lookupNominatimTags(osmKeys);

    return features.map((f, idx) => {
      const p = f.properties!;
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
        website: contacts?.website ?? null,
        instagram: contacts?.instagram ?? null,
        nota_google: null,
        categoria_osm: p.osm_key && p.osm_value ? `${p.osm_key}=${p.osm_value}` : null,
      };
    });
  } catch {
    return [];
  }
}

export interface RealSearchParams {
  keyword: string;
  niche: string;
  region: string;
  city: string;
  onlyInstagram?: boolean;
}

export interface RealSearchResult {
  leads: Lead[];
  sourceLabel: string;
  locationLabel: string;
}

export async function searchRealLeads(params: RealSearchParams): Promise<RealSearchResult> {
  const { keyword, niche, region, city, onlyInstagram = false } = params;
  const area = await resolveSearchArea(region, city, keyword);

  const [overpassRes, nominatimRes] = await Promise.allSettled([
    searchOverpass(area, niche, keyword, onlyInstagram),
    onlyInstagram ? Promise.resolve([]) : searchNominatim(area, niche, keyword),
  ]);

  const overpassItems = overpassRes.status === "fulfilled" ? overpassRes.value : [];
  const nominatimItems = nominatimRes.status === "fulfilled" ? nominatimRes.value : [];

  let combined = [...overpassItems, ...nominatimItems];
  const usedSources: string[] = [];
  if (overpassItems.length > 0) usedSources.push("Overpass");
  if (nominatimItems.length > 0) usedSources.push("Nominatim");

  if (combined.length === 0 && onlyInstagram) {
    // Fallback: fetch general POIs in the area and keep those with Instagram
    const fallbackNom = await searchNominatim(area, niche, keyword);
    combined = fallbackNom;
    if (fallbackNom.length > 0) usedSources.push("Nominatim");
  }

  if (combined.length === 0) {
    const photonItems = await searchPhoton(area, niche, keyword);
    combined = photonItems;
    if (photonItems.length > 0) usedSources.push("Photon");
  }

  let normalized = normalizeLeads({
    meta: {
      nicho: niche !== "all" ? niche : undefined,
      regiao: area.label,
    },
    leads: combined,
  });

  if (onlyInstagram) {
    normalized = normalized.filter((l) => l.instagram !== null);
  }

  const engineLabel =
    usedSources.length > 0 ? `OpenStreetMap (${usedSources.join(" + ")})` : "OpenStreetMap";

  return {
    leads: normalized,
    sourceLabel: `${engineLabel} · ${area.label}`,
    locationLabel: area.label,
  };
}
