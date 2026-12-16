import { useState } from "react";
import {
  Bot,
  CheckCircle2,
  Copy,
  Loader2,
  MessageCircle,
  Sparkles,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import type { Lead } from "@/lib/leads";
import {
  buildFreeOutreachTemplate,
  generateAiLeadPitch,
  getProviderMeta,
  isAiConfigured,
} from "@/lib/aiProviders";
import { checkLeadAiVisibility } from "@/lib/aiVisibility";
import { useLeadStore } from "@/store/useLeadStore";

export function LeadAiDrawer({
  lead,
  competitors,
  onClose,
  onOpenApiSettings,
}: {
  lead: Lead;
  competitors: Lead[];
  onClose: () => void;
  onOpenApiSettings: () => void;
}) {
  const {
    aiSettings,
    scoreProfile,
    leadAudits,
    leadPitches,
    aiVisibilityMap,
    setLeadPitch,
    setAiVisibility,
  } = useLeadStore();

  const audit = leadAudits[lead.id] ?? lead.audit ?? null;
  const savedPitch = leadPitches[lead.id];
  const pitch = savedPitch ?? buildFreeOutreachTemplate(lead, scoreProfile, audit);
  const visibility = aiVisibilityMap[lead.id] ?? null;

  const [loadingPitch, setLoadingPitch] = useState(false);
  const [loadingVisibility, setLoadingVisibility] = useState(false);

  const aiReady = isAiConfigured(aiSettings);
  const providerLabel = getProviderMeta(aiSettings.provider).label;

  const handleGenerateAiPitch = async () => {
    if (!aiReady) {
      toast.info("Configure um provedor de IA em APIs → Modelos de IA para gerar abordagens personalizadas.");
      onOpenApiSettings();
      return;
    }
    setLoadingPitch(true);
    try {
      const next = await generateAiLeadPitch(aiSettings, lead, competitors, scoreProfile, audit);
      setLeadPitch(lead.id, next);
      toast.success(`Abordagem gerada via ${providerLabel}.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao gerar abordagem com IA.");
    } finally {
      setLoadingPitch(false);
    }
  };

  const handleCheckVisibility = async () => {
    if (!aiReady) {
      toast.info("Conecte qualquer modelo de IA em APIs → Modelos de IA para testar AI Visibility.");
      onOpenApiSettings();
      return;
    }
    setLoadingVisibility(true);
    try {
      const res = await checkLeadAiVisibility(aiSettings, lead, competitors);
      setAiVisibility(lead.id, res);
      toast.success("Checagem de AI Visibility concluída.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao verificar visibilidade em IA.");
    } finally {
      setLoadingVisibility(false);
    }
  };

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copiado.`);
    } catch {
      toast.error("Não foi possível copiar.");
    }
  };

  const whatsappDirectHref = lead.whatsapp
    ? `${lead.whatsapp}?text=${encodeURIComponent(pitch.whatsappMessage)}`
    : null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-background/80 backdrop-blur-sm">
      <div className="panel flex h-full w-full max-w-xl flex-col overflow-hidden border-l-2 border-gold">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <div className="flex items-center gap-2">
            <Bot className="h-4 w-4 text-gold" />
            <div>
              <h3 className="prompt mono text-xs font-bold uppercase tracking-[0.12em]">
                IA & Abordagem · {lead.nome}
              </h3>
              <p className="mono text-[11px] text-muted-foreground">
                {aiReady
                  ? `Modelo ativo: ${providerLabel} (${aiSettings.model || getProviderMeta(aiSettings.provider).defaultModel})`
                  : "Modo gratuito (templates locais) · Conecte qualquer IA em APIs"}
              </p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Fechar" className="text-muted-foreground hover:text-foreground">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5 text-sm">
          {/* Action bar */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={loadingPitch}
              onClick={() => void handleGenerateAiPitch()}
              className="btn-gold px-3 py-2 text-xs"
            >
              {loadingPitch ? (
                <Loader2 className="mr-1.5 inline h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="mr-1.5 inline h-3.5 w-3.5" />
              )}
              {pitch.generatedByAi ? "Regerar Pitch com IA" : "Personalizar Pitch com IA"}
            </button>

            <button
              type="button"
              disabled={loadingVisibility}
              onClick={() => void handleCheckVisibility()}
              className="btn-ghost-gold px-3 py-2 text-xs"
            >
              {loadingVisibility ? (
                <Loader2 className="mr-1.5 inline h-3.5 w-3.5 animate-spin" />
              ) : (
                <Bot className="mr-1.5 inline h-3.5 w-3.5" />
              )}
              Testar AI Visibility
            </button>

            {!aiReady && (
              <button
                type="button"
                onClick={onOpenApiSettings}
                className="mono border border-border px-3 py-2 text-[11px] uppercase text-muted-foreground hover:border-gold hover:text-gold"
              >
                Configurar IA
              </button>
            )}
          </div>

          {/* Diagnostic Bullets */}
          <div className="border border-border bg-surface-2 p-4">
            <p className="prompt mono mb-2 text-[11px] font-bold uppercase tracking-[0.12em] text-gold">
              Gatilhos de Diagnóstico ({pitch.generatedByAi ? "IA" : "Template gratuito"})
            </p>
            <ul className="list-disc space-y-1.5 pl-4 text-xs text-foreground">
              {pitch.diagnosticBullets.map((b, i) => (
                <li key={i}>{b}</li>
              ))}
            </ul>
          </div>

          {/* AI Visibility Result */}
          {visibility && (
            <div className="border border-gold bg-surface-2 p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="prompt mono text-[11px] font-bold uppercase tracking-[0.12em]">
                  AI Visibility · {visibility.providerLabel}
                </p>
                <span
                  className={`mono inline-flex items-center gap-1 border px-2 py-0.5 text-[10px] font-bold uppercase ${
                    visibility.mentioned
                      ? "border-[#54D930] bg-[#54D930]/20 text-[#1a1d18] dark:text-[#54D930]"
                      : "border-[#F25430] bg-[#F25430]/20 text-[#1a1d18] dark:text-[#F25430]"
                  }`}
                >
                  {visibility.mentioned ? (
                    <>
                      <CheckCircle2 className="h-3 w-3" /> Citada
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3 w-3" /> Não citada
                    </>
                  )}
                </span>
              </div>
              <p className="mono mt-2 text-[11px] text-muted-foreground">
                Prompt: &ldquo;{visibility.queryUsed}&rdquo;
              </p>
              <p className="mt-2 text-xs font-medium text-foreground">{visibility.pitchInsight}</p>
              {visibility.mentionedCompetitors.length > 0 && (
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Concorrentes citados: <strong>{visibility.mentionedCompetitors.join(", ")}</strong>
                </p>
              )}
              <details className="mt-2">
                <summary className="mono cursor-pointer text-[11px] text-gold">
                  Ver resposta completa do modelo
                </summary>
                <p className="mt-2 whitespace-pre-wrap border border-border bg-background p-2.5 text-xs text-muted-foreground">
                  {visibility.rawAnswer}
                </p>
              </details>
            </div>
          )}

          {/* WhatsApp Outreach */}
          <div className="border border-border bg-surface-2 p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="prompt mono text-[11px] font-bold uppercase tracking-[0.12em]">
                Mensagem WhatsApp
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void copyText(pitch.whatsappMessage, "Mensagem WhatsApp")}
                  className="mono border border-border px-2 py-1 text-[10px] uppercase hover:border-gold hover:text-gold"
                >
                  <Copy className="mr-1 inline h-3 w-3" />
                  Copiar
                </button>
                {whatsappDirectHref && (
                  <a
                    href={whatsappDirectHref}
                    target="_blank"
                    rel="noreferrer"
                    className="mono border border-[#54D930] bg-[#54D930]/20 px-2 py-1 text-[10px] font-bold uppercase text-[#1a1d18] hover:bg-[#54D930] hover:text-[#0a0d0a] dark:text-[#54D930]"
                  >
                    <MessageCircle className="mr-1 inline h-3 w-3" />
                    Abrir WA
                  </a>
                )}
              </div>
            </div>
            <pre className="whitespace-pre-wrap border border-border bg-background p-3 font-sans text-xs text-foreground">
              {pitch.whatsappMessage}
            </pre>
          </div>

          {/* Email Outreach */}
          <div className="border border-border bg-surface-2 p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="prompt mono text-[11px] font-bold uppercase tracking-[0.12em]">
                E-mail Comercial
              </p>
              <button
                type="button"
                onClick={() =>
                  void copyText(`Assunto: ${pitch.emailSubject}\n\n${pitch.emailBody}`, "E-mail")
                }
                className="mono border border-border px-2 py-1 text-[10px] uppercase hover:border-gold hover:text-gold"
              >
                <Copy className="mr-1 inline h-3 w-3" />
                Copiar
              </button>
            </div>
            <p className="mono mb-2 text-xs text-muted-foreground">
              Assunto: <strong className="text-foreground">{pitch.emailSubject}</strong>
            </p>
            <pre className="whitespace-pre-wrap border border-border bg-background p-3 font-sans text-xs text-foreground">
              {pitch.emailBody}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
