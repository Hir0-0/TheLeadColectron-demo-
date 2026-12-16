---
name: lead-prospecting
description: "Coleta, normaliza, deduplica e qualifica leads locais por nicho e região usando o TheLeadColectron MCP (OpenStreetMap gratuito + Google Places opcional)."
---

# TheLeadColectron — Lead Prospecting Skill

## Objetivo
Encontrar empresas locais qualificadas para prospecção de design, sites e marketing digital em um nicho e região do Brasil, priorizando leads de alta oportunidade (contato direto ativo + lacuna digital).

## Entradas necessárias
- **Nicho**: `moda`, `alimentacao`, `beleza`, `fitness`, `pets`, `servicos`, `outros` ou `all`
- **Localização**: UF (`RJ`, `SP`, `MG`, etc.) e/ou cidade específica
- **Palavra-chave** (opcional): ex. `"clínica estética"`, `"barbearia"`, `"padaria artesanal"`
- **Perfil de Score**: `opportunity` (padrão — prioriza negócios com telefone/WhatsApp e sem site) ou `completeness`

## Ferramentas MCP utilizadas
1. `generate_local_keywords`: expanda variações comerciais do nicho na cidade antes de buscar.
2. `search_leads`: execute a coleta real por nicho/UF/cidade/raio (`compact`, `city` ou `metro`).
3. `score_leads`: reordene ou filtre os leads por `opportunity` ou `completeness`.

## Fluxo recomendado
1. Rode `search_leads` com os parâmetros informados pelo usuário.
2. Separe os leads em 3 grupos:
   - **Quentes (`score >= 70`)**: empresas com telefone/WhatsApp e sem site (ou site lento).
   - **Mornos (`45–69`)**: empresas com presença parcial.
   - **Frios (`< 45`)**: registros sem canal de contato direto.
3. Apresente uma tabela concisa com os Top 10 leads quentes contendo: Nome, Score, Telefone/WhatsApp, Site, Instagram e principal gatilho de abordagem.
4. Sugira o próximo passo: auditar os sites dos leads que já possuem domínio (`lead-site-audit`) ou montar um diagnóstico comparativo (`local-competitor-pitch`).
