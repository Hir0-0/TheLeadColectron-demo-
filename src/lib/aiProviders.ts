import { computeLeadScore, type Lead, type LeadAuditSummary, type ScoreProfile } from "./leads";

export type AiProviderId = "openrouter" | "openai" | "gemini" | "anthropic" | "custom";

export interface AiProviderMeta {
  id: AiProviderId;
  label: string;
  defaultBaseUrl: string;
  defaultModel: string;
  placeholderKey: string;
  requiresKey: boolean;
}

export const AI_PROVIDERS: readonly AiProviderMeta[] = [
  {
    id: "openrouter",
    label: "OpenRouter",
    defaultBaseUrl: "https://openrouter.ai/api/v1",
    defaultModel: "openai/gpt-4o-mini",
    placeholderKey: "sk-or-v1-...",
    requiresKey: true,
  },
  {
    id: "openai",
    label: "OpenAI",
    defaultBaseUrl: "https://api.openai.com/v1",
    defaultModel: "gpt-4o-mini",
    placeholderKey: "sk-...",
    requiresKey: true,
  },
  {
    id: "gemini",
    label: "Google Gemini",
    defaultBaseUrl: "https://generativelanguage.googleapis.com/v1beta",
    defaultModel: "gemini-2.5-flash",
    placeholderKey: "AIzaSy...",
    requiresKey: true,
  },
  {
    id: "anthropic",
    label: "Anthropic Claude",
    defaultBaseUrl: "https://api.anthropic.com/v1",
    defaultModel: "claude-3-5-haiku-latest",
    placeholderKey: "sk-ant-...",
    requiresKey: true,
  },
  {
    id: "custom",
    label: "Custom / Ollama (OpenAI-compatível)",
    defaultBaseUrl: "http://localhost:11434/v1",
    defaultModel: "llama3.1",
    placeholderKey: "Opcional para Ollama local",
    requiresKey: false,
  },
] as const;

export const AI_SETTINGS_STORAGE_KEY = "tlc.ai-settings";

export interface AiSettings {
  enabled: boolean;
  provider: AiProviderId;
  apiKey: string;
  model: string;
  baseUrl: string;
}

export const DEFAULT_AI_SETTINGS: AiSettings = {
  enabled: false,
  provider: "openrouter",
  apiKey: "",
  model: "",
  baseUrl: "",
};

export function getProviderMeta(id: AiProviderId): AiProviderMeta {
  return AI_PROVIDERS.find((p) => p.id === id) ?? AI_PROVIDERS[0]!;
}

export function isAiConfigured(settings: AiSettings): boolean {
  if (!settings.enabled) return false;
  const meta = getProviderMeta(settings.provider);
  if (meta.requiresKey && !settings.apiKey.trim()) return false;
  return true;
}

export function loadAiSettings(): AiSettings {
  try {
    const raw = localStorage.getItem(AI_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_AI_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AiSettings>;
    const validProvider = AI_PROVIDERS.some((p) => p.id === parsed.provider)
      ? (parsed.provider as AiProviderId)
      : "openrouter";
    return {
      enabled: Boolean(parsed.enabled),
      provider: validProvider,
      apiKey: typeof parsed.apiKey === "string" ? parsed.apiKey.trim() : "",
      model: typeof parsed.model === "string" ? parsed.model.trim() : "",
      baseUrl: typeof parsed.baseUrl === "string" ? parsed.baseUrl.trim() : "",
    };
  } catch {
    return { ...DEFAULT_AI_SETTINGS };
  }
}

export function saveAiSettings(settings: AiSettings): void {
  try {
    localStorage.setItem(AI_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota errors
  }
}

export interface AiCompletionRequest {
  system: string;
  prompt: string;
  temperature?: number;
  maxTokens?: number;
}

interface OpenAiCompatResponse {
  choices?: Array<{ message?: { content?: string | null } }>;
  error?: { message?: string };
}

interface GeminiResponse {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  error?: { message?: string };
}

interface AnthropicResponse {
  content?: Array<{ type?: string; text?: string }>;
  error?: { message?: string };
}

export async function callAiModel(
  settings: AiSettings,
  req: AiCompletionRequest,
): Promise<string> {
  const meta = getProviderMeta(settings.provider);
  const apiKey = settings.apiKey.trim();
  if (meta.requiresKey && !apiKey) {
    throw new Error(`Informe a chave de API do provedor ${meta.label} em APIs -> Modelos de IA.`);
  }

  const baseUrl = (settings.baseUrl.trim() || meta.defaultBaseUrl).replace(/\/+$/, "");
  const model = settings.model.trim() || meta.defaultModel;
  const temperature = req.temperature ?? 0.4;
  const maxTokens = req.maxTokens ?? 900;

  if (settings.provider === "gemini") {
    const url = `${baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: req.system }] },
        contents: [{ role: "user", parts: [{ text: req.prompt }] }],
        generationConfig: { temperature, maxOutputTokens: maxTokens },
      }),
    });
    const data = (await res.json()) as GeminiResponse;
    if (!res.ok) {
      throw new Error(data.error?.message ?? `Gemini HTTP ${res.status}`);
    }
    const text =
      data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? "")
        .join("")
        .trim() ?? "";
    if (!text) throw new Error("Resposta vazia do modelo Gemini.");
    return text;
  }

  if (settings.provider === "anthropic") {
    const res = await fetch(`${baseUrl}/messages`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
        "anthropic-dangerous-direct-browser-access": "true",
      },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        temperature,
        system: req.system,
        messages: [{ role: "user", content: req.prompt }],
      }),
    });
    const data = (await res.json()) as AnthropicResponse;
    if (!res.ok) {
      throw new Error(data.error?.message ?? `Anthropic HTTP ${res.status}`);
    }
    const text =
      data.content
        ?.filter((c) => c.type === "text")
        .map((c) => c.text ?? "")
        .join("")
        .trim() ?? "";
    if (!text) throw new Error("Resposta vazia do modelo Anthropic.");
    return text;
  }

  // OpenRouter, OpenAI, Custom / Ollama (OpenAI Chat Completions format)
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (apiKey) {
    headers["Authorization"] = `Bearer ${apiKey}`;
  }
  if (settings.provider === "openrouter") {
    headers["X-Title"] = "TheLeadColectron";
  }

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model,
      temperature,
      max_tokens: maxTokens,
      messages: [
        { role: "system", content: req.system },
        { role: "user", content: req.prompt },
      ],
    }),
  });

  const data = (await res.json()) as OpenAiCompatResponse;
  if (!res.ok) {
    throw new Error(data.error?.message ?? `${meta.label} HTTP ${res.status}`);
  }
  const text = data.choices?.[0]?.message?.content?.trim() ?? "";
  if (!text) throw new Error(`Resposta vazia do provedor ${meta.label}.`);
  return text;
}

export async function testAiProvider(
  settings: AiSettings,
): Promise<{ ok: boolean; message: string }> {
  try {
    const reply = await callAiModel(
      { ...settings, enabled: true },
      {
        system: "Responda em português de forma curta.",
        prompt: 'Responda apenas com "Conexão OK" e o nome curto do modelo.',
        temperature: 0,
        maxTokens: 40,
      },
    );
    return { ok: true, message: reply.slice(0, 120) };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Falha ao conectar ao modelo de IA.";
    return { ok: false, message: msg };
  }
}

export interface LeadPitchDraft {
  whatsappMessage: string;
  emailSubject: string;
  emailBody: string;
  diagnosticBullets: string[];
  generatedByAi: boolean;
}

export function buildFreeOutreachTemplate(
  lead: Lead,
  profile: ScoreProfile,
  audit?: LeadAuditSummary | null,
): LeadPitchDraft {
  const { score, reasons } = computeLeadScore(lead, profile);
  const bullets: string[] = [];

  if (!lead.site) {
    bullets.push("Negócio sem site próprio identificado — perde buscas orgânicas no Google.");
  } else if (audit && audit.performance !== null && audit.performance < 65) {
    bullets.push(
      `Site atual com performance mobile de ${audit.performance}/100 no Lighthouse — oportunidade clara de redesign rápido.`,
    );
  } else if (audit && !audit.isHttps) {
    bullets.push("Site atual sem HTTPS seguro — prejudica confiança e ranqueamento no Google.");
  }

  if (!lead.instagram) {
    bullets.push("Perfil de Instagram não vinculado nos diretórios locais — chance de fortalecer presença social.");
  }
  if (lead.nota !== null && lead.avaliacoes !== null) {
    bullets.push(`Boa base reputacional (${lead.nota.toFixed(1)}★ com ${lead.avaliacoes} avaliações) pronta para converter mais tráfego.`);
  }
  if (bullets.length === 0) {
    bullets.push(`Lead qualificado (Score ${score}/100: ${reasons.slice(0, 3).join(", ")}).`);
  }

  const hook = !lead.site
    ? `reparei que a ${lead.nome} ainda não possui um site próprio estruturado para captar clientes no Google`
    : audit && audit.performance !== null && audit.performance < 65
      ? `fiz uma análise rápida do site da ${lead.nome} e notei que a velocidade mobile está em ${audit.performance}/100, o que costuma fazer visitantes desistirem antes do contato`
      : `analisei a presença digital da ${lead.nome} na região e identifiquei oportunidades práticas para gerar mais contatos qualificados`;

  const whatsappMessage = [
    `Olá, equipe da ${lead.nome}! Tudo bem?`,
    `Estava pesquisando negócios de destaque na região e ${hook}.`,
    `Preparei um mini diagnóstico gratuito com 3 melhorias rápidas de design e captação para vocês. Posso te enviar por aqui?`,
  ].join("\n\n");

  const emailSubject = !lead.site
    ? `Ideia rápida para aumentar os contatos da ${lead.nome}`
    : `Mini diagnóstico digital para ${lead.nome}`;

  const emailBody = [
    `Olá, equipe da ${lead.nome},`,
    "",
    `Encontrei o perfil de vocês ao mapear empresas da região e ${hook}.`,
    "",
    "Principais pontos observados:",
    ...bullets.map((b) => `- ${b}`),
    "",
    "Se fizer sentido, posso compartilhar um diagnóstico visual rápido (sem compromisso) mostrando como melhorar a conversão da presença digital de vocês.",
    "",
    "Abraço,",
  ].join("\n");

  return {
    whatsappMessage,
    emailSubject,
    emailBody,
    diagnosticBullets: bullets,
    generatedByAi: false,
  };
}

export async function generateAiLeadPitch(
  settings: AiSettings,
  lead: Lead,
  competitors: Lead[],
  profile: ScoreProfile,
  audit?: LeadAuditSummary | null,
): Promise<LeadPitchDraft> {
  const { score, reasons } = computeLeadScore(lead, profile);
  const compSummary = competitors
    .slice(0, 4)
    .map(
      (c) =>
        `${c.nome} (site: ${c.site ? "sim" : "não"}, IG: ${c.instagram ? "sim" : "não"}, nota: ${c.nota ?? "n/d"})`,
    )
    .join("; ");

  const auditSummary = audit
    ? `Lighthouse Mobile — Performance: ${audit.performance ?? "n/d"}, SEO: ${audit.seo ?? "n/d"}, Acessibilidade: ${audit.accessibility ?? "n/d"}, HTTPS: ${audit.isHttps ? "sim" : "não"}, Principais alertas: ${audit.topIssues.map((i) => i.title).join(", ") || "nenhum"}`
    : "Sem auditoria Lighthouse executada ainda.";

  const system =
    "Você é um estrategista sênior de marketing e design digital escrevendo abordagens consultivas, humanas e objetivas em português do Brasil. Retorne APENAS JSON válido sem markdown.";

  const prompt = `Analise este lead de prospecção e gere um JSON estrito com as chaves:
- "diagnosticBullets": array com 3 strings curtas (máx 110 chars cada) apontando lacunas digitais reais
- "whatsappMessage": mensagem curta e natural para WhatsApp (máx 420 chars, sem spam)
- "emailSubject": assunto direto para e-mail (máx 70 chars)
- "emailBody": corpo de e-mail consultivo (máx 750 chars)

Dados do lead:
- Nome: ${lead.nome}
- Categoria: ${lead.categoria}
- Endereço: ${lead.endereco}
- Site: ${lead.site ?? "Não possui"}
- Instagram: ${lead.instagram ?? "Não encontrado"}
- Telefone: ${lead.telefone ?? "Não informado"}
- Nota Google: ${lead.nota ?? "n/d"} (${lead.avaliacoes ?? 0} avaliações)
- Score (${profile}): ${score}/100 (${reasons.join(", ")})
- Auditoria do site: ${auditSummary}
- Concorrentes locais próximos: ${compSummary || "Não informados"}`;

  const raw = await callAiModel(settings, { system, prompt, temperature: 0.5, maxTokens: 900 });
  const jsonText = raw.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
  const parsed = JSON.parse(jsonText) as Partial<LeadPitchDraft>;

  return {
    diagnosticBullets:
      Array.isArray(parsed.diagnosticBullets) && parsed.diagnosticBullets.length > 0
        ? parsed.diagnosticBullets.map(String).slice(0, 5)
        : buildFreeOutreachTemplate(lead, profile, audit).diagnosticBullets,
    whatsappMessage:
      typeof parsed.whatsappMessage === "string" && parsed.whatsappMessage.trim()
        ? parsed.whatsappMessage.trim()
        : buildFreeOutreachTemplate(lead, profile, audit).whatsappMessage,
    emailSubject:
      typeof parsed.emailSubject === "string" && parsed.emailSubject.trim()
        ? parsed.emailSubject.trim()
        : buildFreeOutreachTemplate(lead, profile, audit).emailSubject,
    emailBody:
      typeof parsed.emailBody === "string" && parsed.emailBody.trim()
        ? parsed.emailBody.trim()
        : buildFreeOutreachTemplate(lead, profile, audit).emailBody,
    generatedByAi: true,
  };
}
