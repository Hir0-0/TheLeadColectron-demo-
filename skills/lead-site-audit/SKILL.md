---
name: lead-site-audit
description: "Audita o site de um lead via Google PageSpeed Insights (Lighthouse) e traduz gargalos técnicos em argumentos comerciais de redesign e SEO."
---

# TheLeadColectron — Lead Site Audit Skill

## Objetivo
Avaliar o site atual de um prospect (Performance, SEO, Acessibilidade, Boas Práticas, HTTPS e Core Web Vitals) e transformar problemas técnicos em uma proposta clara de valor comercial.

## Entradas necessárias
- Nome do lead e URL do site (`https://...`)
- Estratégia opcional: `mobile` (padrão, onde está a maior parte do tráfego local) ou `desktop`

## Ferramentas MCP utilizadas
- `audit_lead_site`: executa auditoria Lighthouse real via Google PageSpeed Insights v5.

## Fluxo recomendado
1. Chame `audit_lead_site` com `strategy: "mobile"`.
2. Destaque os 4 scores principais (`performance`, `seo`, `accessibility`, `bestPractices`) e o status `isHttps`.
3. Traduza os 3 piores alertas (`topIssues`) para linguagem de negócio — nunca despeje jargão puro para um cliente final:
   - LCP alto / Performance < 60 → *"Visitantes no celular esperam vários segundos e abandonam antes de clicar no WhatsApp."*
   - Sem HTTPS → *"O navegador exibe alerta de 'Não Seguro', reduzindo confiança e posição no Google."*
   - SEO < 80 / sem meta description → *"Clientes pesquisando o serviço na cidade encontram concorrentes primeiro."*
4. Entregue:
   - **Veredito em 1 frase**
   - **Top 3 correções prioritárias**
   - **Mensagem curta de abordagem (WhatsApp)** pronta para enviar ao responsável.
