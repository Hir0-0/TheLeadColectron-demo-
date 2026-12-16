import type { Lead } from "./leads";
import { callAiModel, getProviderMeta, type AiSettings } from "./aiProviders";

export interface AiVisibilityResult {
  leadId: string;
  queryUsed: string;
  providerLabel: string;
  modelUsed: string;
  mentioned: boolean;
  mentionedCompetitors: string[];
  rawAnswer: string;
  pitchInsight: string;
  checkedAt: string;
}

function normalizeName(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractCityHint(endereco: string): string {
  const match = endereco.match(/,\s*([^,-]+?)\s*-\s*([A-Z]{2})/);
  if (match?.[1] && match[2]) return `${match[1].trim()} - ${match[2]}`;
  const parts = endereco.split(",").map((p) => p.trim()).filter(Boolean);
  return parts[parts.length - 1] ?? "Brasil";
}

const CATEGORY_PT_LABEL: Record<string, string> = {
  moda: "lojas de moda e roupas",
  alimentacao: "restaurantes, padarias e cafeterias",
  beleza: "salões de beleza, barbearias e clínicas de estética",
  fitness: "academias e estúdios fitness",
  pets: "pet shops e clínicas veterinárias",
  servicos: "empresas de serviços locais",
  outros: "comércios locais",
};

export async function checkLeadAiVisibility(
  settings: AiSettings,
  lead: Lead,
  competitors: Lead[],
): Promise<AiVisibilityResult> {
  const cityHint = extractCityHint(lead.endereco);
  const nicheLabel = CATEGORY_PT_LABEL[lead.categoria] ?? lead.categoria;
  const queryUsed = `Quais são as 5 melhores opções de ${nicheLabel} em ${cityHint}? Liste os nomes e explique brevemente por que são recomendadas.`;

  const rawAnswer = await callAiModel(settings, {
    system:
      "Você é um assistente respondendo a uma busca real de consumidor no Brasil. Seja objetivo e cite nomes reais de estabelecimentos quando conhecer.",
    prompt: queryUsed,
    temperature: 0.2,
    maxTokens: 550,
  });

  const normalizedAnswer = normalizeName(rawAnswer);
  const leadNorm = normalizeName(lead.nome);
  const mentioned = leadNorm.length >= 3 && normalizedAnswer.includes(leadNorm);

  const mentionedCompetitors = competitors
    .filter((c) => c.id !== lead.id)
    .filter((c) => {
      const cNorm = normalizeName(c.nome);
      return cNorm.length >= 3 && normalizedAnswer.includes(cNorm);
    })
    .map((c) => c.nome);

  const meta = getProviderMeta(settings.provider);
  const modelUsed = settings.model.trim() || meta.defaultModel;

  const pitchInsight = mentioned
    ? `${lead.nome} já é citada pelo modelo ${modelUsed} em buscas locais — ótimo argumento para consolidar autoridade com site rápido e SEO local.`
    : mentionedCompetitors.length > 0
      ? `${lead.nome} NÃO apareceu nas recomendações de IA (${modelUsed}) para ${cityHint}, enquanto concorrentes como ${mentionedCompetitors.slice(0, 2).join(" e ")} foram citados — forte argumento comercial para SEO local + presença digital.`
      : `${lead.nome} ainda não é citada pelo modelo ${modelUsed} para buscas em ${cityHint} — oportunidade direta para estruturar site, schema local e presença digital.`;

  return {
    leadId: lead.id,
    queryUsed,
    providerLabel: meta.label,
    modelUsed,
    mentioned,
    mentionedCompetitors,
    rawAnswer,
    pitchInsight,
    checkedAt: new Date().toISOString(),
  };
}
