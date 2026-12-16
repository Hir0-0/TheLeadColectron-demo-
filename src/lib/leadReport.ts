import {
  computeLeadScore,
  type Lead,
  type LeadAuditSummary,
  type ScoreProfile,
} from "./leads";
import type { AiVisibilityResult } from "./aiVisibility";
import type { LeadPitchDraft } from "./aiProviders";

export interface SingleLeadReportInput {
  lead: Lead;
  competitors: Lead[];
  scoreProfile: ScoreProfile;
  audit?: LeadAuditSummary | null;
  aiVisibility?: AiVisibilityResult | null;
  pitch?: LeadPitchDraft | null;
  customNotes?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getRecommendations(
  lead: Lead,
  audit?: LeadAuditSummary | null,
  aiVisibility?: AiVisibilityResult | null,
): string[] {
  const recs: string[] = [];
  if (!lead.site) {
    recs.push("Criar site profissional rápido e otimizado para SEO local, captando buscas orgânicas no Google.");
  } else if (audit) {
    if (!audit.isHttps) {
      recs.push("Ativar certificado SSL (HTTPS) para proteger visitantes e evitar penalização no Google.");
    }
    if (audit.performance !== null && audit.performance < 70) {
      recs.push(`Otimizar performance mobile (atual: ${audit.performance}/100) com foco em imagens leves e tempo de resposta.`);
    }
    if (audit.seo !== null && audit.seo < 85) {
      recs.push(`Corrigir estrutura de SEO técnico (atual: ${audit.seo}/100): títulos, meta descrições e dados estruturados locais.`);
    }
  }
  if (!lead.instagram) {
    recs.push("Padronizar e vincular o perfil de Instagram ao Google Maps e ao site para aumentar a prova social.");
  }
  if (aiVisibility && !aiVisibility.mentioned) {
    recs.push("Fortalecer citações locais e páginas de serviço para passar a ser recomendada em buscas feitas por IA.");
  }
  if (recs.length < 3) {
    recs.push("Adicionar botão de WhatsApp de conversão direta acima da dobra com mensagem pré-preenchida.");
  }
  return recs.slice(0, 4);
}

export function buildSingleLeadReportHtml(input: SingleLeadReportInput): string {
  const { lead, competitors, scoreProfile, audit, aiVisibility, pitch, customNotes } = input;
  const { score, tier, reasons } = computeLeadScore(lead, scoreProfile);
  const recs = getRecommendations(lead, audit, aiVisibility);
  const dateStr = new Date().toLocaleDateString("pt-BR");

  const compRows = competitors
    .slice(0, 4)
    .map(
      (c) => `
      <tr>
        <td>${escapeHtml(c.nome)}</td>
        <td>${c.site ? "Sim" : "Não"}</td>
        <td>${c.instagram ? "Sim" : "Não"}</td>
        <td>${c.nota !== null ? `${c.nota.toFixed(1)}★ (${c.avaliacoes ?? 0})` : "—"}</td>
      </tr>`,
    )
    .join("");

  const auditHtml = audit
    ? `
    <section class="card">
      <h2>&gt; Auditoria Técnica do Site (Lighthouse ${audit.strategy.toUpperCase()})</h2>
      <div class="metrics">
        <div><span>Performance</span><strong>${audit.performance ?? "—"}/100</strong></div>
        <div><span>SEO</span><strong>${audit.seo ?? "—"}/100</strong></div>
        <div><span>Acessibilidade</span><strong>${audit.accessibility ?? "—"}/100</strong></div>
        <div><span>Boas Práticas</span><strong>${audit.bestPractices ?? "—"}/100</strong></div>
      </div>
      ${
        audit.topIssues.length > 0
          ? `<ul>${audit.topIssues
              .map(
                (i) =>
                  `<li><strong>${escapeHtml(i.title)}</strong>${i.displayValue ? ` — ${escapeHtml(i.displayValue)}` : ""}</li>`,
              )
              .join("")}</ul>`
          : ""
      }
    </section>`
    : "";

  const aiHtml = aiVisibility
    ? `
    <section class="card">
      <h2>&gt; Visibilidade em Buscas por IA (${escapeHtml(aiVisibility.providerLabel)})</h2>
      <p><strong>Pergunta testada:</strong> ${escapeHtml(aiVisibility.queryUsed)}</p>
      <p><strong>Resultado:</strong> ${escapeHtml(aiVisibility.pitchInsight)}</p>
    </section>`
    : "";

  const notesHtml = customNotes?.trim()
    ? `<section class="card"><h2>&gt; Observações Consultivas</h2><p>${escapeHtml(customNotes.trim()).replace(/\n/g, "<br/>")}</p></section>`
    : "";

  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <title>Diagnóstico Digital — ${escapeHtml(lead.nome)}</title>
  <style>
    body { font-family: "Inter", system-ui, sans-serif; background: #F2E8D5; color: #1a1d18; margin: 0; padding: 32px; line-height: 1.5; }
    .wrap { max-width: 860px; margin: 0 auto; }
    header { border-bottom: 3px solid #04B2D9; padding-bottom: 16px; margin-bottom: 24px; display: flex; justify-content: space-between; align-items: flex-end; gap: 16px; }
    .brand { font-family: monospace; font-weight: 700; font-size: 14px; color: #04B2D9; letter-spacing: 0.08em; }
    h1 { margin: 6px 0 4px; font-size: 28px; }
    h2 { font-family: monospace; font-size: 13px; text-transform: uppercase; letter-spacing: 0.08em; color: #04B2D9; margin: 0 0 12px; }
    .badge { display: inline-block; padding: 4px 10px; font-family: monospace; font-weight: 700; border: 2px solid #1a1d18; background: ${tier === "hot" ? "#54D930" : tier === "warm" ? "#F2A03D" : "#ece1c6"}; }
    .card { background: rgba(255,255,255,0.78); border: 1px solid rgba(26,29,24,0.22); padding: 18px 20px; margin-bottom: 16px; }
    .metrics { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 12px; }
    .metrics div { border: 1px solid rgba(26,29,24,0.2); padding: 10px; background: #fff; }
    .metrics span { display: block; font-family: monospace; font-size: 11px; color: #4a4d46; text-transform: uppercase; }
    .metrics strong { font-size: 22px; color: #04B2D9; }
    table { width: 100%; border-collapse: collapse; font-size: 13px; }
    th, td { text-align: left; padding: 8px; border-bottom: 1px solid rgba(26,29,24,0.16); }
    th { font-family: monospace; font-size: 11px; text-transform: uppercase; background: #0a0d0a; color: #54D930; }
    ul { margin: 8px 0 0; padding-left: 18px; }
    footer { font-family: monospace; font-size: 11px; color: #4a4d46; text-align: center; margin-top: 24px; padding-top: 12px; border-top: 1px solid rgba(26,29,24,0.2); }
    @media print { body { background: #fff; padding: 12px; } }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div>
        <div class="brand">// THELEADCOLECTRON_ · DIAGNÓSTICO DIGITAL</div>
        <h1>${escapeHtml(lead.nome)}</h1>
        <div>${escapeHtml(lead.endereco)}</div>
      </div>
      <div style="text-align:right">
        <div class="badge">SCORE ${score}/100</div>
        <div style="font-family:monospace;font-size:11px;margin-top:6px;">Gerado em ${dateStr}</div>
      </div>
    </header>

    <section class="card">
      <h2>&gt; Panorama Atual</h2>
      <p><strong>Site:</strong> ${lead.site ? escapeHtml(lead.site) : "Não identificado"} &nbsp;|&nbsp; <strong>Instagram:</strong> ${lead.instagram ? escapeHtml(lead.instagram) : "Não vinculado"} &nbsp;|&nbsp; <strong>Telefone:</strong> ${lead.telefone ? escapeHtml(lead.telefone) : "—"} &nbsp;|&nbsp; <strong>Nota:</strong> ${lead.nota !== null ? `${lead.nota.toFixed(1)}★ (${lead.avaliacoes ?? 0})` : "—"}</p>
      <p style="font-size:13px;color:#4a4d46;"><strong>Fatores do Score:</strong> ${escapeHtml(reasons.join(" · "))}</p>
    </section>

    ${auditHtml}
    ${aiHtml}

    <section class="card">
      <h2>&gt; Plano de Ação Recomendado (Top Melhorias)</h2>
      <ul>
        ${recs.map((r) => `<li>${escapeHtml(r)}</li>`).join("")}
      </ul>
      ${
        pitch?.diagnosticBullets.length
          ? `<p style="margin-top:10px;font-size:13px;"><strong>Pontos de destaque:</strong> ${escapeHtml(pitch.diagnosticBullets.join(" · "))}</p>`
          : ""
      }
    </section>

    ${
      compRows
        ? `<section class="card">
      <h2>&gt; Referência de Concorrentes Locais</h2>
      <table>
        <thead><tr><th>Empresa</th><th>Site</th><th>Instagram</th><th>Nota Google</th></tr></thead>
        <tbody>${compRows}</tbody>
      </table>
    </section>`
        : ""
    }

    ${notesHtml}

    <footer>// THELEADCOLECTRON_ · Diagnóstico gerado em ${dateStr} · Pronto para impressão (Ctrl+P)</footer>
  </div>
</body>
</html>`;
}

export function downloadSingleLeadHtml(input: SingleLeadReportInput): void {
  const html = buildSingleLeadReportHtml(input);
  const slug = input.lead.nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  const blob = new Blob([html], { type: "text/html;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `diagnostico-${slug || "lead"}.html`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function downloadSingleLeadPdf(input: SingleLeadReportInput): Promise<void> {
  const { default: jsPDF } = await import("jspdf");
  const { default: autoTable } = await import("jspdf-autotable");

  const { lead, competitors, scoreProfile, audit, aiVisibility, customNotes } = input;
  const { score, reasons } = computeLeadScore(lead, scoreProfile);
  const recs = getRecommendations(lead, audit, aiVisibility);

  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "a4" });
  const width = doc.internal.pageSize.getWidth();
  let y = 46;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(4, 178, 217);
  doc.text("// THELEADCOLECTRON_ · DIAGNÓSTICO DIGITAL", 40, y);
  y += 24;

  doc.setFontSize(20);
  doc.setTextColor(10, 13, 10);
  doc.text(lead.nome, 40, y);
  doc.setFontSize(11);
  doc.setTextColor(4, 178, 217);
  doc.text(`SCORE ${score}/100`, width - 40, y, { align: "right" });
  y += 16;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(74, 77, 70);
  doc.text(lead.endereco, 40, y, { maxWidth: width - 80 });
  y += 18;

  doc.setDrawColor(4, 178, 217);
  doc.setLineWidth(1.5);
  doc.line(40, y, width - 40, y);
  y += 20;

  autoTable(doc, {
    startY: y,
    head: [["Canal / Sinal", "Status Atual"]],
    body: [
      ["Site", lead.site ?? "Não identificado (oportunidade)"],
      ["Instagram", lead.instagram ?? "Não vinculado"],
      ["Telefone / WhatsApp", lead.telefone ?? "—"],
      ["Nota Google", lead.nota !== null ? `${lead.nota.toFixed(1)} (${lead.avaliacoes ?? 0} avaliações)` : "—"],
      ["Fatores do Score", reasons.join(" · ")],
    ],
    styles: { fontSize: 9, cellPadding: 6, textColor: [26, 29, 24] },
    headStyles: { fillColor: [10, 13, 10], textColor: [84, 217, 48] },
    margin: { left: 40, right: 40 },
  });

  y = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? y + 120;
  y += 22;

  if (audit) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(4, 178, 217);
    doc.text(`> AUDITORIA DO SITE (LIGHTHOUSE ${audit.strategy.toUpperCase()})`, 40, y);
    y += 12;

    autoTable(doc, {
      startY: y,
      head: [["Performance", "SEO", "Acessibilidade", "Boas Práticas", "HTTPS"]],
      body: [[
        `${audit.performance ?? "—"}/100`,
        `${audit.seo ?? "—"}/100`,
        `${audit.accessibility ?? "—"}/100`,
        `${audit.bestPractices ?? "—"}/100`,
        audit.isHttps ? "Sim" : "Não",
      ]],
      styles: { fontSize: 9, cellPadding: 6, halign: "center" },
      headStyles: { fillColor: [10, 13, 10], textColor: [84, 217, 48] },
      margin: { left: 40, right: 40 },
    });
    y = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? y + 60;
    y += 22;
  }

  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.setTextColor(4, 178, 217);
  doc.text("> PLANO DE AÇÃO RECOMENDADO", 40, y);
  y += 16;

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9.5);
  doc.setTextColor(26, 29, 24);
  for (const rec of recs) {
    const lines = doc.splitTextToSize(`• ${rec}`, width - 80) as string[];
    doc.text(lines, 40, y);
    y += lines.length * 13 + 4;
  }

  if (aiVisibility) {
    y += 8;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.setTextColor(4, 178, 217);
    doc.text(`> VISIBILIDADE EM IA (${aiVisibility.providerLabel.toUpperCase()})`, 40, y);
    y += 14;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(26, 29, 24);
    const lines = doc.splitTextToSize(aiVisibility.pitchInsight, width - 80) as string[];
    doc.text(lines, 40, y);
    y += lines.length * 12 + 8;
  }

  if (competitors.length > 0 && y < 640) {
    y += 6;
    autoTable(doc, {
      startY: y,
      head: [["Concorrente Local", "Site", "Instagram", "Nota"]],
      body: competitors.slice(0, 4).map((c) => [
        c.nome,
        c.site ? "Sim" : "Não",
        c.instagram ? "Sim" : "Não",
        c.nota !== null ? c.nota.toFixed(1) : "—",
      ]),
      styles: { fontSize: 8.5, cellPadding: 5 },
      headStyles: { fillColor: [10, 13, 10], textColor: [84, 217, 48] },
      margin: { left: 40, right: 40 },
    });
    y = (doc as unknown as { lastAutoTable?: { finalY?: number } }).lastAutoTable?.finalY ?? y + 80;
  }

  if (customNotes?.trim() && y < 740) {
    y += 18;
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(4, 178, 217);
    doc.text("> OBSERVAÇÕES", 40, y);
    y += 14;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(26, 29, 24);
    const lines = doc.splitTextToSize(customNotes.trim(), width - 80) as string[];
    doc.text(lines, 40, y);
  }

  const slug = lead.nome
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
  doc.save(`diagnostico-${slug || "lead"}.pdf`);
}
