import {
  computeLeadScore,
  type Lead,
  type LeadStatus,
  type ScoreProfile,
} from "@/lib/leads";

export interface ExportContext {
  scoreProfile?: ScoreProfile;
  leadStatuses?: Record<string, LeadStatus>;
}

export function downloadCsv(
  leads: Lead[],
  ctx: ExportContext = {},
  filename = "theleadcolectron-leads.csv",
) {
  const profile = ctx.scoreProfile ?? "opportunity";
  const statuses = ctx.leadStatuses ?? {};

  const headers = [
    "Score",
    "Status",
    "Nome",
    "Endereco",
    "Telefone",
    "WhatsApp",
    "Email",
    "Instagram",
    "Site",
    "Nota",
    "Avaliacoes",
    "Categoria",
    "GoogleMaps",
    "Fonte",
  ];
  const esc = (v: string | number | null | undefined) =>
    `"${String(v ?? "").replace(/"/g, '""')}"`;

  const rows = leads.map((l) => {
    const score = computeLeadScore(l, profile).score;
    const status = statuses[l.id] ?? "novo";
    return [
      score,
      status,
      l.nome,
      l.endereco,
      l.telefone,
      l.whatsapp,
      l.email,
      l.instagram,
      l.site,
      l.nota,
      l.avaliacoes,
      l.categoria,
      l.mapsUrl,
      l.fonte,
    ]
      .map(esc)
      .join(",");
  });

  const csv = "\uFEFF" + [headers.join(","), ...rows].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadJson(
  leads: Lead[],
  sourceLabel = "TheLeadColectron",
  filename = "theleadcolectron-leads.json",
) {
  const payload = {
    meta: {
      gerado_em: new Date().toISOString(),
      total: leads.length,
      fonte: sourceLabel,
      modo_demo: false,
    },
    leads,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: "application/json;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export async function downloadPdf(
  leads: Lead[],
  labels: Record<string, string>,
  ctx: ExportContext = {},
) {
  const { default: jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");
  const profile = ctx.scoreProfile ?? "opportunity";
  const statuses = ctx.leadStatuses ?? {};

  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });
  const width = doc.internal.pageSize.getWidth();

  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.setTextColor(10, 13, 10);
  doc.text("// THELEADCOLECTRON_", 40, 46);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(4, 178, 217);
  doc.text(`> ${labels["tagline"] ?? ""}`, 40, 62);
  doc.setDrawColor(4, 178, 217);
  doc.setLineWidth(1.5);
  doc.line(40, 74, width - 40, 74);

  autoTable(doc, {
    startY: 90,
    head: [
      [
        labels["score"] ?? "Score",
        labels["name"] ?? "Nome",
        labels["address"] ?? "Endereço",
        labels["phone"] ?? "Telefone",
        labels["instagram"] ?? "Instagram",
        labels["site"] ?? "Site",
        labels["rating"] ?? "Nota",
        labels["category"] ?? "Categoria",
        labels["status"] ?? "Status",
      ],
    ],
    body: leads.map((l) => {
      const score = computeLeadScore(l, profile).score;
      const st = statuses[l.id] ?? "novo";
      return [
        String(score),
        l.nome,
        l.endereco,
        l.telefone ?? "—",
        l.instagram?.replace(/^https?:\/\/(www\.)?/, "") ?? "—",
        l.site?.replace(/^https?:\/\/(www\.)?/, "") ?? "—",
        l.nota === null ? "—" : l.avaliacoes ? `${l.nota.toFixed(1)} (${l.avaliacoes})` : l.nota.toFixed(1),
        labels[`cat_${l.categoria}`] ?? l.categoria,
        labels[`status_${st}`] ?? st,
      ];
    }),
    styles: {
      fontSize: 7.5,
      cellPadding: 5,
      textColor: [26, 29, 24],
      lineColor: [215, 206, 188],
      lineWidth: 0.5,
    },
    headStyles: { fillColor: [10, 13, 10], textColor: [84, 217, 48], fontStyle: "bold" },
    alternateRowStyles: { fillColor: [242, 232, 213] },
    margin: { left: 32, right: 32 },
  });

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    const h = doc.internal.pageSize.getHeight();
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.text(
      `${labels["generatedAt"] ?? ""} ${new Date().toLocaleDateString(labels["locale"] ?? "pt-BR")} · ${leads.length} ${labels["leads"] ?? "leads"}`,
      32,
      h - 24,
    );
    doc.text(`${i}/${pages}`, width - 32, h - 24, { align: "right" });
  }

  doc.save("theleadcolectron-leads.pdf");
}
