# Investigação Arquitetural da Fatia MM-O — Geração Multimodal
## 00 — Índice e Orientação de Pesquisa (Revisão Complementar)

**Data da Investigação Inicial:** 15/11/2026  
**Data da Revisão Complementar:** 15/11/2026  
**Status:** REVISÃO COMPLEMENTAR CONCLUÍDA — AGUARDA AVALIAÇÃO HUMANA  
**Escopo:** Estudo técnico e arquitetural aprofundado para a futura especificação da fatia **MM-O (Geração Multimodal)** do Agent Window.  
**Autorização:** Exclusivamente de investigação, pesquisa e complementação documental. **Zero código de produção, zero alteração documental canônica, zero modificação em arquivos da C-1, zero merge.**  
**Base do produto auditada:** `agente_window/platform/apps/workbench-v2/src` (branch `0f2e5de2-agente-window` limpa).

---

## 1. Motivação da Revisão Complementar

A investigação inicial da fatia MM-O passou por avaliação externa preliminar, que reconheceu o valor das descobertas, mas apontou lacunas técnicas a serem saneadas antes de qualquer especificação arquitetural:

1. **Aprofundamento da Descoberta de Capacidades:** Análise rigorosa e comparativa de como os provedores expõem (ou omitem) metadados sobre geração de imagens, áudio e vídeo em suas APIs (especialmente OpenRouter, Gemini, OpenAI, Ollama e LiteLLM).
2. **Correção de Dependências Entre Fatias:** Mapeamento preciso das fronteiras entre MM-O, MM-0, MM-I, C-3a e C-3b, eliminando qualquer sobreposição ou duplicação de componentes em armazenamento, persistência e apresentação de artefatos.
3. **Revisão da Falsa Dependência do Vídeo:** Correção da hipótese equivocada que atrelava a geração assíncrona de vídeo à implementação prévia de streaming multimodal conversacional.
4. **Revisão Crítica das Estratégias Arquiteturais:** Reavaliação neutra das três abordagens (Endpoints Dedicados, Stream Omnimodal e Ferramentas do Agente) e fundamentação técnica rigorosa da recomendação híbrida.
5. **Classificação Rigorosa das Evidências:** Distinção explícita entre recursos comprovados, experimentais, descontinuados e não verificados na data de novembro de 2026.

---

## 2. Mapa dos Documentos da Investigação

Os documentos desta investigação residem exclusivamente em `memoria-de-projeto/investigacoes/mm-o/`:

| Documento | Foco e Conteúdo |
|---|---|
| **[00_INDICE_E_ORIENTACAO.md](00_INDICE_E_ORIENTACAO.md)** | Índice, motivação da revisão complementar, taxonomia de evidências e orientações gerais. |
| **[01_ESTADO_ATUAL_E_REUSO.md](01_ESTADO_ATUAL_E_REUSO.md)** | Auditoria do código e contratos vigentes do Agent Window, mapeamento de lacunas e fronteira com C-3a/C-3b. |
| **[02_PESQUISA_EXTERNA_E_PROVEDORES.md](02_PESQUISA_EXTERNA_E_PROVEDORES.md)** | Estado das APIs em nov/2026, pesquisa detalhada de descoberta de capacidades (OpenRouter, Gemini, OpenAI, Ollama, LiteLLM) e classificação de suporte por provedor. |
| **[03_ANALISE_ARQUITETURAL_E_ALTERNATIVAS.md](03_ANALISE_ARQUITETURAL_E_ALTERNATIVAS.md)** | Reavaliação crítica das três estratégias, justificativa da arquitetura híbrida, fluxo de dados, streaming de mídia e entrega HTTP 206 Range. |
| **[04_SEGURANCA_LIMITES_E_CUSTOS.md](04_SEGURANCA_LIMITES_E_CUSTOS.md)** | Anti-SSRF rigoroso na materialização, prevenção de XSS em SVG/HTML, isolamento de sessões, cotas de disco e governança de custos unitários. |
| **[05_SEQUENCIA_DE_MICROFATIAS_E_GATES.md](05_SEQUENCIA_DE_MICROFATIAS_E_GATES.md)** | Decomposição revisada em microfatias independentes (MM-O.1 a MM-O.5), eliminação da falsa dependência do vídeo, critérios de pronto e matriz de dependências. |
| **[06_EVIDENCIAS_CODIGO_FONTE_REFERENCIA.md](06_EVIDENCIAS_CODIGO_FONTE_REFERENCIA.md)** | Auditoria estática nos repositórios locais (`opencode`, `qwen-code`, `deepseek-harness`, `vscode`, `ruflo`), matriz de reuso e correlação linha a linha. |
| **[RELATORIO_FINAL_INVESTIGACAO_MM_O.md](RELATORIO_FINAL_INVESTIGACAO_MM_O.md)** | Relatório consolidado para decisão humana, com resumo das correções, fontes, riscos abertos e parecer de maturidade para especificação. |

---

## 3. Taxonomia e Classificação das Evidências

Em cumprimento à skill `SKILL (investigar-especificar-entregar).md`:
- **Recurso Comprovado:** Verificado em documentação oficial atualizada, código-fonte público de referência ou teste de contrato, com rota, parâmetros e respostas mapeadas.
- **Recurso Experimental / Preview:** Disponibilizado pelo provedor sob flag de versão beta/preview, sujeito a quebras de contrato ou mudanças de rota.
- **Recurso Descontinuado:** Funcionalidade que existia historicamente mas foi deprecada ou removida das APIs oficiais.
- **Hipótese / Não Verificado:** Capacidade suposta ou não comprovada por ausência de metadados na API ou documentação oficial.
- **Decisão Aprovada:** Diretriz canônica formalmente fechada no projeto Agent Window (ex.: D68, D198, G1, G2).
