# TheLeadColectron — MCP Server & Agent Skills

Este repositório inclui dois recursos **agent-native** inspirados no `open-seo`, totalmente isolados da SPA estática (sem impactar o build do GitHub Pages):

## 1. Agent Skills (`skills/`)

Playbooks prontos em formato `SKILL.md`:
- `skills/lead-prospecting/SKILL.md` — Coleta, normalização e priorização de leads locais por score.
- `skills/lead-site-audit/SKILL.md` — Auditoria Lighthouse (PageSpeed) traduzida em argumento de venda.
- `skills/local-competitor-pitch/SKILL.md` — Comparativo *head-to-head* com concorrentes locais e geração de pitch.

## 2. Servidor MCP Local (`mcp/`)

Servidor leve em TypeScript usando transporte `stdio` (`@modelcontextprotocol/sdk`).

### Instalação local

```bash
cd mcp
npm install
npm run start
```

### Ferramentas expostas

| Tool | Descrição | APIs usadas |
|---|---|---|
| `search_leads` | Busca leads reais por nicho, UF, cidade e raio com pontuação imediata | OpenStreetMap (grátis) + Google Places (opcional) |
| `score_leads` | Normaliza, deduplica e pontua leads (`opportunity` / `completeness`) | Local |
| `audit_lead_site` | Executa Site Audit Lighthouse (Performance, SEO, Acessibilidade, HTTPS) | Google PageSpeed Insights v5 (grátis) |
| `generate_local_keywords` | Gera ideias de palavras-chave locais | Heurística gratuita + DataForSEO (opcional) |
| `compare_local_competitors` | Compara um lead alvo contra os líderes locais | Local |

### Configuração em clientes MCP (Claude Code, Cursor, Codex, Antigravity)

```json
{
  "mcpServers": {
    "theleadcolectron": {
      "command": "npx",
      "args": ["tsx", "/caminho/para/TheLeadColectron-demo-/mcp/src/index.ts"],
      "env": {
        "GOOGLE_PLACES_API_KEY": "",
        "PAGESPEED_API_KEY": "",
        "DATAFORSEO_LOGIN": "",
        "DATAFORSEO_PASSWORD": ""
      }
    }
  }
}
```

Todas as variáveis de ambiente são **opcionais**: sem nenhuma chave configurada, o servidor já funciona integralmente com OpenStreetMap + PageSpeed Insights + heurísticas locais gratuitas.
