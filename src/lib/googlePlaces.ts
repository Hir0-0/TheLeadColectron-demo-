import { normalizeLeads, type Lead } from "./leads";

export const API_SETTINGS_STORAGE_KEY = "tlc.api-settings";

export interface ApiSettings {
  useOpenStreetMap: boolean;
  useGooglePlaces: boolean;
  googlePlacesApiKey: string;
  maxGooglePages: 1 | 2 | 3;
}

export const DEFAULT_API_SETTINGS: ApiSettings = {
  useOpenStreetMap: true,
  useGooglePlaces: false,
  googlePlacesApiKey: "",
  maxGooglePages: 2,
};

export function loadApiSettings(): ApiSettings {
  try {
    const raw = localStorage.getItem(API_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_API_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<ApiSettings>;
    const pages = parsed.maxGooglePages === 1 || parsed.maxGooglePages === 2 || parsed.maxGooglePages === 3
      ? parsed.maxGooglePages
      : 2;
    return {
      useOpenStreetMap: parsed.useOpenStreetMap ?? true,
      useGooglePlaces: Boolean(parsed.useGooglePlaces && parsed.googlePlacesApiKey),
      googlePlacesApiKey: typeof parsed.googlePlacesApiKey === "string" ? parsed.googlePlacesApiKey.trim() : "",
      maxGooglePages: pages,
    };
  } catch {
    return { ...DEFAULT_API_SETTINGS };
  }
}

export function saveApiSettings(settings: ApiSettings): void {
  try {
    localStorage.setItem(API_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

const GOOGLE_FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.location",
  "places.nationalPhoneNumber",
  "places.internationalPhoneNumber",
  "places.websiteUri",
  "places.rating",
  "places.userRatingCount",
  "places.googleMapsUri",
  "places.businessStatus",
  "places.primaryType",
  "places.types",
  "places.regularOpeningHours.weekdayDescriptions",
  "nextPageToken",
].join(",");

const NICHE_GOOGLE_QUERIES: Record<string, string> = {
  moda: "loja de roupas e boutique",
  alimentacao: "restaurante padaria cafeteria",
  beleza: "salão de beleza barbearia clínica estética",
  fitness: "academia pilates crossfit",
  pets: "pet shop clínica veterinária",
  servicos: "escritório clínica odontologia advocacia arquitetura",
  outros: "comércio local loja",
  all: "empresas e comércios locais",
};

interface GooglePlaceItem {
  id?: string;
  displayName?: { text?: string };
  formattedAddress?: string;
  location?: { latitude?: number; longitude?: number };
  nationalPhoneNumber?: string;
  internationalPhoneNumber?: string;
  websiteUri?: string;
  rating?: number;
  userRatingCount?: number;
  googleMapsUri?: string;
  businessStatus?: string;
  primaryType?: string;
  types?: string[];
  regularOpeningHours?: {
    weekdayDescriptions?: string[];
  };
}

interface GooglePlacesResponse {
  places?: GooglePlaceItem[];
  nextPageToken?: string;
  error?: {
    message?: string;
    status?: string;
  };
}

export interface GoogleSearchParams {
  apiKey: string;
  keyword: string;
  niche: string;
  locationLabel: string;
  bbox: [south: number, west: number, north: number, east: number] | null;
  maxPages: 1 | 2 | 3;
}

export async function searchGooglePlaces(params: GoogleSearchParams): Promise<Lead[]> {
  const { apiKey, keyword, niche, locationLabel, bbox, maxPages } = params;
  const trimmedKey = apiKey.trim();
  if (!trimmedKey) return [];

  const kw = keyword.trim();
  const nicheHint = NICHE_GOOGLE_QUERIES[niche] ?? NICHE_GOOGLE_QUERIES["all"]!;
  const baseQuery = kw
    ? niche !== "all"
      ? `${kw} ${nicheHint}`
      : kw
    : nicheHint;
  const textQuery = locationLabel && locationLabel !== "Brasil"
    ? `${baseQuery} em ${locationLabel}`
    : `${baseQuery} no Brasil`;

  const collected: Array<Record<string, unknown>> = [];
  let pageToken: string | undefined;

  for (let page = 0; page < maxPages; page++) {
    const body: Record<string, unknown> = {
      textQuery,
      languageCode: "pt-BR",
      regionCode: "BR",
      pageSize: 20,
    };

    if (bbox) {
      const [south, west, north, east] = bbox;
      body["locationBias"] = {
        rectangle: {
          low: { latitude: south, longitude: west },
          high: { latitude: north, longitude: east },
        },
      };
    }

    if (pageToken) {
      body["pageToken"] = pageToken;
    }

    const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": trimmedKey,
        "X-Goog-FieldMask": GOOGLE_FIELD_MASK,
      },
      body: JSON.stringify(body),
    });

    const data = (await res.json()) as GooglePlacesResponse;
    if (!res.ok) {
      throw new Error(data.error?.message ?? `Google Places HTTP ${res.status}`);
    }

    for (const place of data.places ?? []) {
      if (place.businessStatus === "CLOSED_PERMANENTLY") continue;
      const nome = place.displayName?.text?.trim();
      if (!nome) continue;

      const catTag = [place.primaryType, ...(place.types ?? [])]
        .filter(Boolean)
        .join(",");
      const horario = place.regularOpeningHours?.weekdayDescriptions?.[0] ?? null;

      collected.push({
        id: place.id ? `gpl_${place.id}` : undefined,
        nome,
        endereco: place.formattedAddress ?? locationLabel,
        telefone: place.internationalPhoneNumber ?? place.nationalPhoneNumber ?? null,
        website: place.websiteUri ?? null,
        instagram: null,
        nota: typeof place.rating === "number" ? place.rating : null,
        avaliacoes: typeof place.userRatingCount === "number" ? place.userRatingCount : null,
        horario,
        mapsUrl: place.googleMapsUri ?? null,
        fonte: "Google Places",
        lat: typeof place.location?.latitude === "number" ? place.location.latitude : null,
        lon: typeof place.location?.longitude === "number" ? place.location.longitude : null,
        categoria_osm: catTag || null,
      });
    }

    if (!data.nextPageToken) break;
    pageToken = data.nextPageToken;
  }

  return normalizeLeads({
    meta: {
      nicho: niche !== "all" ? niche : undefined,
      regiao: locationLabel,
      fonte: "Google Places",
    },
    leads: collected,
  });
}

export async function testGooglePlacesKey(apiKey: string): Promise<{ ok: boolean; message: string }> {
  const trimmed = apiKey.trim();
  if (!trimmed) {
    return { ok: false, message: "Informe uma chave de API do Google Places." };
  }

  try {
    const res = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": trimmed,
        "X-Goog-FieldMask": "places.id,places.displayName",
      },
      body: JSON.stringify({
        textQuery: "padaria São Paulo",
        languageCode: "pt-BR",
        regionCode: "BR",
        pageSize: 1,
      }),
    });

    const data = (await res.json()) as GooglePlacesResponse;
    if (!res.ok) {
      return {
        ok: false,
        message: data.error?.message ?? `Erro HTTP ${res.status} ao validar a chave.`,
      };
    }

    const sampleName = data.places?.[0]?.displayName?.text;
    return {
      ok: true,
      message: sampleName
        ? `Conexão validada com sucesso (exemplo: ${sampleName}).`
        : "Conexão validada com sucesso!",
    };
  } catch {
    return {
      ok: false,
      message: "Falha de rede ao conectar à Google Places API.",
    };
  }
}
