**Vigente após c6206a8 · [Segunda auditoria Windows](especificacoes/EVOLUCAO-CHAT/auditoria-windows/segunda-auditoria/README.md).** A Arena já executou a primeira rodada. Partir de candidato/entrada-chats-interface em c6206a8 ou descendente conferido. Priorizar N12 e N01–N11 e revisar N13–N22 e lacunas adicionais. A prova adicional falhou em 11 das 16 verificações. Não voltar a 48e25a8.

## 30/12/2026 · Próximo passo da Arena

[Abrir a auditoria de 43 cenários](especificacoes/EVOLUCAO-CHAT/auditoria-windows/README.md). Usar o produto em `candidato/entrada-chats-interface@48e25a8` ou descendente confirmado. Começar pela faixa do título e pergunta do trecho. Codex analisou e publicou o estado local anterior. A implementação e as provas da nova rodada ficam com a Arena. Sem merge ou aceite. Os registros anteriores abaixo são históricos para esta frente.

**Preparação em 28/12/2026 — evolução do chat.** O [pacote de SPECs candidatas](especificacoes/EVOLUCAO-CHAT/COMECE_AQUI.md) reúne a pesquisa de três agentes e o mapa de integração de arquivos, chats, aparência e multiagente no monolito existente. Aguardando revisão das decisões de produto. Estado detalhado em [Estado atual](ESTADO_ATUAL.md). Nenhuma implementação autorizada por este registro.

# Memória do projeto — como retomar

> **Documento vivo — atualizado em 28/12/2026 (saneamento documental).** Estado vigente abaixo. Os **documentos canônicos do Agente Window** (repositório do produto, branch `arena`) são a fonte oficial: estado em `docs/03`, planejamento em `docs/06`, histórico em `docs/07`, aceites humanos em `docs/08` e provas em `docs/09`. Esta memória referencia, não duplica; em caso de divergência, valem os canônicos. Detalhes de cada rodada: [estado atual](ESTADO_ATUAL.md) (registro vigente recente) e [`arquivo_morto/ESTADO_ATUAL_HISTORICO_2026-11_12.md`](arquivo_morto/ESTADO_ATUAL_HISTORICO_2026-11_12.md) / [`arquivo_morto/COMECE_AQUI_HISTORICO.md`](arquivo_morto/COMECE_AQUI_HISTORICO.md) (histórico encerrado).

## Estado vigente — 28/12/2026

**Exclusão R1–R7 aceita no Windows (24/12/2026) e integrada à `arena`** (merge `cd7b221`, registrado pelo proprietário), **publicada no repositório oficial** — a revisão `1997cb9` registra essa entrega. O saneamento e a regra do App foram publicados depois em `5945287` no produto e `9da670d` na memória. Essas são revisões de referência das entregas. O aceite é **específico** dessa exclusão: não encerra as pendências gerais da S12 nem homologa o conjunto.

**S12 integrada à `arena`; homologação final e aceite humano geral continuam em aberto** — incluindo a evidência de Lixeira nativa do Windows e a ressalva de cobertura de “Parar após Continuar”. A MM-I segue pausada (busca sem horário e lote misto reprovados no teste real); a MM-O depende de decisão do proprietário. Estado e roteiro: [estado atual](ESTADO_ATUAL.md) e canônicos `03`/`08`/`09` do produto.

**Regra do `App.tsx` (ajustada em 28/12/2026):** o `App.tsx` pode crescer para conectar módulos; a contagem de linhas é **indicador para revisão**, nunca autorização baseada exclusivamente em um teto fixo. Regras de negócio, estado de domínio, persistência e efeitos com lógica pertencem aos módulos responsáveis. **Critério de revisão:** *“Ao retirar um módulo, devem restar no `App.tsx` apenas as ligações e a montagem que precisam ser removidas.”* A regra vive nos canônicos do produto (`docs/04 §1` regra 3 e `04 §2.2`; registro em `docs/09`); a [skill Preservar pontos de composição](../skills/preservar-pontos-de-composicao/SKILL.md) orienta como mexer em pontos de composição e foi alinhada na mesma rodada.

**Próxima ação:** preservar o aceite específico e retomar as pendências gerais anteriores da S12, sob decisão do proprietário; nada foi executado automaticamente e as exclusões antigas do perfil real permanecem fora de escopo.

## Plano do saneamento (referência)

O [plano integral do saneamento do síndico](especificacoes/SANEAMENTO/PLANO_SANEAMENTO_SINDICO.md) reúne o diagnóstico e as subfatias S0–S12 — executadas e integradas à `arena` em 24/12/2026. As SPECs e missões de execução em `especificacoes/SANEAMENTO/` ficam como referência histórica; o estado e o aceite estão nos canônicos do produto.

Os [documentos canônicos do Agente Window](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/01%20-%20COMECE%20AQUI.md) ficam no repositório do produto. Em um clone separado ou sem acesso ao GitHub, abra o diretório `docs` no checkout do Agente Window.

- [Estado atual e decisões recentes](ESTADO_ATUAL.md)
- [Pré-homologação em vídeo com Playwright (skill)](../SKILL%28pre-homologacao-video-playwright%29.md)
- [Especificação do saneamento](especificacoes/SANEAMENTO/ESPECIFICACAO.md)
- [Registro de continuação do saneamento](especificacoes/SANEAMENTO/CONTINUACAO.md)
- [Inventário R1–R15](especificacoes/SANEAMENTO/INVENTARIO-APPTSX.md)
- [Documentação canônica do Agente Window](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/01%20-%20COMECE%20AQUI.md)
- [Índice de testes e entregas anteriores](arquivo_morto/INDICE.md)

O [acervo operacional restaurado](arena-operacional/) contém evidências e arquivos de recuperação do ambiente antigo da Arena. As fontes `e0-fontes` não fazem parte da branch da memória. Neste ambiente Windows, elas foram localizadas na cópia antiga em `old/memoria-de-projeto/e0-fontes`. Em outro ambiente, consulte o [índice de evidências E0](EVIDENCIAS_E0.md) para localizar as fontes pelas referências registradas.

A referência portátil do VS Code foi removida na limpeza. O [registro canônico dos testes](https://github.com/GuilhermeFerreira42/agente_window/blob/arena/docs/09%20-%20TESTES%20E%20AMBIENTE.md) preserva a revisão e os resultados. O manifesto de consolidação descreve o acervo original, anterior à remoção.
