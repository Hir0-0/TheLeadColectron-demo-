import { normalizeLeads, type Lead } from "./leads";
import { resolveSearchArea, searchOsmLeads, type RadiusLevel } from "./osmSearch";
import { searchGooglePlaces, type ApiSettings } from "./googlePlaces";

export interface UnifiedSearchParams {
  keyword: string;
  niche: string;
  region: string;
  city: string;
  radiusLevel: RadiusLevel;
  onlyInstagram: boolean;
  apiSettings: ApiSettings;
}

export interface UnifiedSearchResult {
  leads: Lead[];
  sourceLabel: string;
  locationLabel: string;
  warnings: string[];
}

export async function runUnifiedLeadSearch(
  params: UnifiedSearchParams,
): Promise<UnifiedSearchResult> {
  const { keyword, niche, region, city, radiusLevel, onlyInstagram, apiSettings } = params;
  const area = await resolveSearchArea(region, city, keyword, radiusLevel);

  const googleActive =
    apiSettings.useGooglePlaces && apiSettings.googlePlacesApiKey.trim().length > 0;
  const osmActive = apiSettings.useOpenStreetMap || !googleActive;

  const warnings: string[] = [];

  const [googleRes, osmRes] = await Promise.allSettled([
    googleActive
      ? searchGooglePlaces({
          apiKey: apiSettings.googlePlacesApiKey,
          keyword,
          niche,
          locationLabel: area.label,
          bbox: area.bbox,
          maxPages: apiSettings.maxGooglePages,
        })
      : Promise.resolve<Lead[]>([]),
    osmActive
      ? searchOsmLeads({
          area,
          keyword,
          niche,
          onlyInstagram,
        })
      : Promise.resolve({ leads: [] as Lead[], enginesUsed: [] as string[] }),
  ]);

  const googleLeads = googleRes.status === "fulfilled" ? googleRes.value : [];
  if (googleActive && googleRes.status === "rejected") {
    const msg =
      googleRes.reason instanceof Error ? googleRes.reason.message : "Erro na Google Places API";
    warnings.push(`Google Places: ${msg}`);
  }

  const osmLeads = osmRes.status === "fulfilled" ? osmRes.value.leads : [];
  const osmEngines = osmRes.status === "fulfilled" ? osmRes.value.enginesUsed : [];

  // Put Google Places first so its rich ratings/phones/websites take priority,
  // then merge OSM leads so deduplication enriches missing Instagram/email/WhatsApp fields
  let merged = normalizeLeads([...googleLeads, ...osmLeads]);
  if (onlyInstagram) {
    merged = merged.filter((l) => l.instagram !== null);
  }

  const sources: string[] = [];
  if (googleLeads.length > 0) sources.push("Google Places");
  if (osmLeads.length > 0) {
    sources.push(
      osmEngines.length > 0 ? `OpenStreetMap (${osmEngines.join("+")})` : "OpenStreetMap",
    );
  }

  const engineLabel = sources.length > 0 ? sources.join(" + ") : "OpenStreetMap";

  return {
    leads: merged,
    sourceLabel: `${engineLabel} · ${area.label}`,
    locationLabel: area.label,
    warnings,
  };
}
