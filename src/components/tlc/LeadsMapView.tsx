import { useEffect, useRef, useState } from "react";
import { Activity, Bot, FileText, MapPin, MessageCircle, Scale } from "lucide-react";
import { computeLeadScore, type Lead, type ScoreTier } from "@/lib/leads";
import { useLeadStore } from "@/store/useLeadStore";
import "leaflet/dist/leaflet.css";

const TIER_HEX: Record<ScoreTier, string> = {
  hot: "#54D930",
  warm: "#F2A03D",
  cold: "#04B2D9",
};

export function LeadsMapView({
  leads,
  onSelectAi,
  onSelectAudit,
  onSelectCompare,
  onSelectReport,
}: {
  leads: Lead[];
  onSelectAi: (lead: Lead) => void;
  onSelectAudit: (lead: Lead) => void;
  onSelectCompare: (lead: Lead) => void;
  onSelectReport: (lead: Lead) => void;
}) {
  const scoreProfile = useLeadStore((s) => s.scoreProfile);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const [activeLead, setActiveLead] = useState<Lead | null>(null);

  const mappable = leads.filter(
    (l): l is Lead & { lat: number; lon: number } =>
      typeof l.lat === "number" &&
      typeof l.lon === "number" &&
      Number.isFinite(l.lat) &&
      Number.isFinite(l.lon),
  );

  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    let cancelled = false;
    let mapInstance: import("leaflet").Map | null = null;

    void import("leaflet").then((L) => {
      if (cancelled || !container) return;

      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      const first = mappable[0];
      const center: [number, number] = first ? [first.lat, first.lon] : [-22.52, -44.1];

      mapInstance = L.map(container, {
        center,
        zoom: first ? 13 : 5,
        scrollWheelZoom: true,
      });

      const tileUrl = isDark
        ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        : "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

      L.tileLayer(tileUrl, {
        attribution: "&copy; OpenStreetMap contributors",
        maxZoom: 19,
      }).addTo(mapInstance);

      const bounds: Array<[number, number]> = [];

      for (const lead of mappable) {
        const { score, tier } = computeLeadScore(lead, scoreProfile);
        const color = TIER_HEX[tier];
        const marker = L.circleMarker([lead.lat, lead.lon], {
          radius: tier === "hot" ? 9 : 7,
          fillColor: color,
          color: "#0a0d0a",
          weight: 2,
          fillOpacity: 0.9,
        }).addTo(mapInstance);

        marker.bindTooltip(
          `<strong>${lead.nome}</strong><br/>Score ${score}/100 · ${lead.site ? "Com site" : "Sem site"}`,
          { direction: "top" },
        );
        marker.on("click", () => setActiveLead(lead));
        bounds.push([lead.lat, lead.lon]);
      }

      if (bounds.length > 1) {
        mapInstance.fitBounds(bounds, { padding: [28, 28], maxZoom: 15 });
      }
    });

    return () => {
      cancelled = true;
      if (mapInstance) {
        mapInstance.remove();
      }
    };
    // Re-initialize map when mappable lead IDs or score profile change
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mappable.map((m) => m.id).join(","), scoreProfile]);

  const activeScore = activeLead ? computeLeadScore(activeLead, scoreProfile) : null;

  return (
    <div className="panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-gold" />
          <h3 className="prompt mono text-xs font-bold uppercase tracking-[0.12em]">
            Mapa Geográfico ({mappable.length}/{leads.length} leads com coordenadas)
          </h3>
        </div>
        <div className="mono flex items-center gap-3 text-[11px] text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 bg-[#54D930]" /> Quente
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 bg-[#F2A03D]" /> Morno
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="inline-block h-2.5 w-2.5 bg-[#04B2D9]" /> Frio
          </span>
        </div>
      </div>

      {mappable.length === 0 ? (
        <p className="mono p-10 text-center text-xs text-muted-foreground">
          Nenhum lead filtrado possui latitude/longitude. Execute uma nova busca para mapear os resultados.
        </p>
      ) : (
        <div className="relative">
          <div ref={mapContainerRef} className="h-[520px] w-full z-0" />

          {activeLead && activeScore && (
            <div className="panel absolute bottom-4 left-4 right-4 z-[400] max-w-md border-2 border-gold p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-foreground">{activeLead.nome}</p>
                  <p className="text-xs text-muted-foreground">{activeLead.endereco}</p>
                </div>
                <span className="mono shrink-0 border border-gold bg-gold/15 px-2 py-0.5 text-xs font-bold text-gold">
                  {activeScore.score}/100
                </span>
              </div>
              <p className="mono mt-2 text-[11px] text-muted-foreground">
                {activeLead.telefone ?? "Sem telefone"} · {activeLead.site ? "Com site" : "Sem site"} ·{" "}
                {activeLead.instagram ? "Com IG" : "Sem IG"}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {activeLead.whatsapp && (
                  <a
                    href={activeLead.whatsapp}
                    target="_blank"
                    rel="noreferrer"
                    className="mono border border-[#54D930] bg-[#54D930]/20 px-2 py-1 text-[10px] font-bold uppercase text-[#1a1d18] dark:text-[#54D930]"
                  >
                    <MessageCircle className="mr-1 inline h-3 w-3" /> WhatsApp
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onSelectAi(activeLead)}
                  className="btn-ghost-gold px-2 py-1 text-[10px]"
                >
                  <Bot className="mr-1 inline h-3 w-3" /> IA
                </button>
                {activeLead.site && (
                  <button
                    type="button"
                    onClick={() => onSelectAudit(activeLead)}
                    className="btn-ghost-gold px-2 py-1 text-[10px]"
                  >
                    <Activity className="mr-1 inline h-3 w-3" /> Audit
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onSelectCompare(activeLead)}
                  className="btn-ghost-gold px-2 py-1 text-[10px]"
                >
                  <Scale className="mr-1 inline h-3 w-3" /> Concorrentes
                </button>
                <button
                  type="button"
                  onClick={() => onSelectReport(activeLead)}
                  className="btn-gold px-2 py-1 text-[10px]"
                >
                  <FileText className="mr-1 inline h-3 w-3" /> Relatório
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
