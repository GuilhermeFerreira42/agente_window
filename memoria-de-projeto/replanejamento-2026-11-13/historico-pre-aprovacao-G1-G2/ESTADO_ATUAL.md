# Estado atual — trabalho operacional

13/11/2026 · base do produto `6753cb6d015ce37d6b660a40200a12051a928d5b` · branch `arena`. Substitui o ponto de retomada da E1, preservado em `ESTADO_E1_ENTREGA_2026-11-12.md`.

## Objetivo e autorização

Nova frente autorizada: investigar persistência, inventariar a tela central e Configurações, produzir SPECs e planejamento A–G. A prioridade expressa agora é persistência → tela central → Configurações unificadas → discussão futura ainda não definida → extensibilidade. Esta rodada NÃO autoriza implementação, edição dos canônicos, dependências novas, operações destrutivas ou migração de dados reais. Resultados da investigação ficam em `replanejamento-2026-11-13/`.

Decisões novas já expressas: Chat sem pasta e workspace são imutáveis; uploads workspace em `uploads/` e preservados ao excluir conversa; Chat usa área privada por conversa no diretório de dados existente e limpa anexos exclusivos na exclusão, não no arquivo; Configurações será modal unificado grande inicialmente expandido, reaproveitando telas/serviços; centro inspirado no VS Code 1.145/1.146 sem ambientes remotos. Confrontar canônicos e propor formalização, sem apagá-los.

Investigação **concluída**: pedido anexado lido integralmente; nove hashes canônicos idênticos à leitura integral registrada na E0, com releitura dirigida das decisões/contratos relevantes; branch/HEAD/árvore conferidos. Dois vídeos locais do proprietário recebidos e analisados visualmente com transcrição automática local auxiliar. Referência VS Code 1.146 fixada em `69047191fc427f2f92828279aae1d90d8eeda7ab`, igual ao About do vídeo. Sete fontes externas baixadas somente na área operacional; nenhuma instalação.

Entregues A–G, SPEC P de persistência e manifesto/índice em `replanejamento-2026-11-13/`, entrada `00_LEIA_PRIMEIRO.md`. Plano P-A/P-B/P-C → C-1/C-2/C-3a/C-3b → U-1, com gates humanos, discussão posterior sem conteúdo inventado e E1 adiada. G1 (protocolo durável/compatibilidade) e G2 (recorte inicial de anexos) são as únicas escolhas adicionais destacadas para avaliação; as regras funcionais do proprietário não foram reabertas.

Provas desta rodada: 13/13 testes existentes de cliente/recuperação e quatro sondas novas externas passaram com Node fixado 26.13.0. Sondas demonstram comportamento atual com rede/browser sintéticos, não correções: autosave retido após 500, cópia duplicável se GET pós-save falha, reenvio de sessão inalterada e ausência de barreira no cliente para PUT depois de DELETE. Não reproduzida a causa exata da falha nos dados pessoais; nenhum banco/perfil pessoal lido ou alterado. Primeira tentativa de TEMP e configuração inicial do harness falharam antes de testar; logs preservados, excluídos dos 17 aprovados. Sem build ou suíte global.

**Ponto de parada atual:** entrega documental concluída; aguardar revisão e autorização expressa do proprietário para formalizar canônicos e implementar uma entrega por vez. Não iniciar P-A, E1 ou outra fatia automaticamente. Código e nove canônicos intactos, mesma base Git; 34 entradas de fonte do produto e sete da referência no índice. Provas/limites completos em A e no manifesto.

## Entrega técnica anterior — preservada, extensibilidade adiada

Confronto C01–C28 concluído em `COMPARACAO_E0_COMPLEMENTAR.md`; especificação em `ESPECIFICACAO_E1_CANDIDATA.md`. Leitura integral do complementar e do pedido anexado; reconferência dos fluxos relevantes do código e aproveitamento da E0 documentada e dos registros operacionais anteriores. A fonte de verdade é código vigente confrontado com canônicos, não qualquer dos relatórios.

Propostas centrais: mesma Personalizações; IDs com raiz canônica para skills de projeto; preferências revisionadas e transacionais no SQLite existente via porta; estado legado preservado sem inventar procedência; política aplicada ao anúncio e despacho; reuso das autoridades nativas e preservação das ferramentas/consentimentos de memória.

**A1–A5 pendentes de avaliação:** persistência SQLite/downgrade, precedência global/local, tratamento do legado/API antiga, revogação em andamento/skills alteradas, gestão humana no painel existente. Nada disso está implementado ou homologado.

## Validação e consolidação da entrega anterior (12/11)

Validação estática: nove hashes canônicos e as 23 fontes de código do manifesto E0 reconferidos sem divergência; base Git preservada e árvore do produto limpa. Manifesto adicional em `MANIFESTO_E1.json`. Nenhum teste/build/modelo do produto foi executado nesta etapa. Os resultados antigos da Arena Operacional continuam históricos.

Unificação autorizada **concluída**: acervo movido para `memoria-de-projeto/arena-operacional`, com junction no caminho anterior para compatibilidade. Inventário e SHA-256 antes/depois coincidem integralmente: 38.412 arquivos, 8.140 subdiretórios, 2.426.740.026 bytes. Conferir `CONSOLIDACAO_OPERACIONAL.md` e `VERIFICACAO_CONSOLIDACAO.json`. Incluídos todos os arquivos, inclusive perfis/logs/binários; sem deduplicação ou sobrescrita de históricos. `COMECE_AQUI.md` é a entrada única desta memória operacional; diários/estados antigos permanecem históricos, sem valer como novas ordens.

## Retomada

Extensibilidade E0/E1 permanece preservada e **adiada**, sem aprovação presumida de A1–A5. O pedido novo autoriza a investigação/especificação descrita acima, não sua implementação. Não usar D140 ou instruções antigas de execução autônoma para ultrapassar os limites atuais. Após entregar A–G, aguardar revisão/autorização explícita para formalizar canônicos e implementar. Não iniciar E1/E2.

M1–M8/MC1 permanecem separados e sujeitos ao aceite humano próprio. Memória operacional não cria requisitos funcionais no Agent Window.
