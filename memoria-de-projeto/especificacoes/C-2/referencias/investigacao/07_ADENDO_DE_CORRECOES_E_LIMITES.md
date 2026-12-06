# 07 — Adendo do Codex: correções, limites e preparação da MM-0

**Criado em 16/11/2026 nesta revisão.** Não é o adendo anterior citado no pedido: aquele não constava dos oito arquivos recebidos. Não foi recebida a minuta `00_LEVANTAMENTO_DE_SPECS_MM_O.md`; este documento não a substitui.

## Correções documentais concluídas

1. DALL-E 3, Gemini 2.0 Flash e Imagen 3 deixaram de ser alvos de nova homologação. Ciclo de vida OpenAI/Sora foi conciliado entre pesquisa, relatório, decisões e gates; rotas vigentes do OpenRouter foram confirmadas, não descartadas por memória desatualizada do revisor.
2. Descoberta não é exclusiva do OpenRouter. Metadata LiteLLM e evidência por alvo/rota/codec foram incorporadas; inferência por prefixo Gemini removida. “Desconhecido” não vira suporte por seleção manual.
3. `/api/agir` e seus codecs próprios entraram no mapa da saída nativa da UI. A proposta não se restringe mais ao parser de `/api/chat`.
4. Materialização/publicação agora têm dono compartilhado. MM-O fornece semântica do provedor e coordenação, não escreve os mesmos arquivos diretamente por outro mecanismo.
5. Estado incerto, intenção anterior ao efeito pago, falha de materialização, cancelamento local/remoto e exclusão concorrente viraram requisitos de especificação; nenhum job engine ou contrato de recuperação é declarado existente.
6. Carteira/consentimento não é apenas CartaoFerramenta visual. Há decisão server-side específica e integração com modos/permissões atuais.
7. Snippet de Range e iframe ativo inseguros/incompletos foram retirados. UUID não é autorização. Wildcard de domínio não comprova propriedade de recurso; credenciais e DNS/redirect são tratados por destino.
8. APIs privadas de Conversa deixaram de ser anunciadas como reuso direto. OpenCode Asset não é storage transacional; present não copia arquivo; conclusão sobre Ruflo foi limitada ao arquivo inspecionado.
9. Dependências artificiais removidas: vídeo não depende de voz/stream conversacional; tools podem entregar uma única modalidade; não é obrigatório concluir todo player/codec antes de uma imagem.
10. Quotas, preços, timeouts e porcentagem de reuso sem medição deixaram de ser fatos aprovados. Valores específicos ficam na futura SPEC focal e nos ensaios autorizados.

“Corrigido” acima significa **investigação corrigida**, não implementação no produto.

## Checklist para levantar a SPEC MM-0

A direção de armazenar qualquer formato como inerte e transmitir só quando suportado (G2) já está aprovada; não reabrir essa pergunta. Levantar, sem executar:

- Tipos neutros e versão: modalidade/direção, parte ordenada/ID, handle de artefato e estado seguro, evidência de capacidade por operação/representação. Diferenciar payload transitório de metadata persistível.
- Adaptação de texto legado para uma parte textual, preservando ferramenta/canal próprio, referências desconhecidas e ordem; nada de migração massiva ou String(objeto).
- Integração por composição em Provedores, Agir/Conversa, persistência/projeção e UI. Identidade/cache por alvo/config/API/adapter; desconhecido é explícito.
- Plano de evolução das projeções/recovery/digests para não descartar partes. Não incluir base64, credenciais ou URLs assinadas em snapshots/JSONL/localStorage/logs.
- Porta única de artefatos e ownership conceitual para C-3a/C-3b. MM-0 não cria tabela, downloader, player, processo ou framework de jobs por antecipação.
- Gates de domínio/compatibilidade e fronteira; distinguir introdução de contratos, implementação de storage e integração de adapter. Sem chamadas pagas na validação de tipos.

## Questões de produto que ficam para decisão humana

- Qual operação/provedor/deployment será a primeira integração de MM-O, quando chegar sua vez? Selecionar alvo ativo e conta disponível, sem trocar o par silenciosamente.
- Política de confirmação/custo e eventual orçamento por sessão: a cada pedido ou grant explícito limitado? Permitir tudo não resolve essa decisão por herança.
- Se e quando haverá preview interativo HTML/JS/realtime, além da apresentação passiva inicial. Não é pré-requisito para MM-0 ou vídeo.
- Eventual antecipação de subconjunto C-3b/adapter na ordem F exige autorização; a investigação não muda a prioridade de Configurações/extensibilidade.

São decisões distintas de detalhes técnicos como um validador Range, normalização de nomes ou adaptação TypeScript por porta: essas correções podem ser resolvidas tecnicamente na especificação correspondente, dentro da autorização.

## Material que continua não verificável

A minuta ausente não recebeu homologação. Limites de conta/deployment, custo real, suporte/cancel remoto, codecs e interoperabilidade Windows/Linux de futura MM-O exigem provas posteriores. URLs Ollama tentadas não foram confirmadas nesta revisão; isso permanece ausência de evidência, não conclusão universal. Referências locais são SHAs fixados, não prova de API ativa.

Não executar exemplos como ordens, não iniciar MM-0/MM-O, não alterar canônicos ou projetos de referência. Próxima ação é avaliação humana desta pesquisa e, quando solicitado, **levantamento das especificações**, uma etapa separada.