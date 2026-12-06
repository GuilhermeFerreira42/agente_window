# Evidências do replanejamento

13/11/2026 · base `6753cb6d015ce37d6b660a40200a12051a928d5b` · análise direcionada; fatos, hipóteses e decisões separados nos entregáveis.

Os nove canônicos têm os mesmos hashes da leitura integral registrada na E0. Essa leitura foi reaproveitada e as passagens relevantes relidas; não se afirma uma segunda releitura integral nesta rodada.

## P01

Cliente: revisões, conflitos, PUT/DELETE.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/services/sessions/sessionsClient.ts:57>) · SHA-256 `42e88cab112b41fc640ce381e8e2398e1c7f7bdebf879da7106f921e6f5b8119`.

## P02

Autosave, bloqueio e recuperação.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/services/sessions/useSessionPersistence.ts:30>) · SHA-256 `9163a1e588ee6fce474c3759a598e08e894b482d2bb4c402a81058656cb96e00`.

## P03

Cópia local e restauração de não salvos.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/services/sessions/sessionRecovery.ts:5>) · SHA-256 `d7d069bc181cdc3098389ac126a5de94044ce57d144093b1b8e9a71820a06c23`.

## P04

Avisos em inglês e único caminho de recuperação.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/services/sessions/SessionPersistenceNotice.tsx:10>) · SHA-256 `5230beaa5dec90d236b1bf9c7114f3cd35f521d424d878af757a377f3764d861`.

## P05

Fila e persistência catálogo/JSONL.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/index.ts:441>) · SHA-256 `3cc47c46f7fa674d8e9165b7d68729ae17a03a4f20e0349cdd0e09be87f469c0`.

## P06

Writer coordenado e leitura de JSONL.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/transcripts.ts:36>) · SHA-256 `86a7195207d0a9e7e9e6796a87afe776cc3580ecb6337e9535aa2b1a7ac3b8e5`.

## P07

SQLite existente, sessões/grants.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/database.ts:23>) · SHA-256 `fb213cfe97f2a43f51a295f9c68880db6d633b29b9bf5342219c09fa69a156b8`.

## P08

Diretório real de dados.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/paths.ts:34>) · SHA-256 `b4199f557a4d2594d71ec68f94109e12ee0bb003cd74cc720e91f486be0357df`.

## P09

Pastas recentes, realpath e seletor Windows.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/workspaces.ts:25>) · SHA-256 `b0985db3614c75feface85001dd098530f3179aafd8b8939fe149053e4e6a11e`.

## P10

Remoção de worktree gerenciado, distinto da pasta do usuário.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/worktrees.ts:92>) · SHA-256 `644a0fa526e56fcf6063d4f9f6d8ba98ffae7f338189109aa961726bba8ee487`.

## P11

Hidratação e erro somente no console.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/App.tsx:214>) · SHA-256 `97c3993141364e11bd8c56f3b6a377e0c1129840f86f3c6a241377f5a9a5f1d3`.

## P12

Exclusão no frontend e autosave concorrente.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/App.tsx:1448>) · SHA-256 `97c3993141364e11bd8c56f3b6a377e0c1129840f86f3c6a241377f5a9a5f1d3`.

## P13

Wiring demonstrativo da tela inicial.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/App.tsx:2274>) · SHA-256 `97c3993141364e11bd8c56f3b6a377e0c1129840f86f3c6a241377f5a9a5f1d3`.

## P14

Tela inicial e envio que limpa texto sem aguardar resultado.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/components/SessionLanding.tsx:19>) · SHA-256 `e51548e918caaf18e8d8cea44fa2f33043b330e139cff20ee1438a11eff411f3`.

## P15

Composer: catálogo real, metadados de anexos e expansão.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/components/ChatInput.tsx:175>) · SHA-256 `adee9801cc1744364098b01afb54e19e025dc9980b5c13c0f896c6ad8d6f54e8`.

## P16

Tipos de sessão e Attachment sem conteúdo/handle.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/types.ts:99>) · SHA-256 `a613290558d0f6d540a8ea35abfb99723d29be05c751e17b65865d50ea97ef73`.

## P17

Catálogo de pares habilitados e revalidação de alvo.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/provedores/server/providersRepo.ts:325>) · SHA-256 `989d21de05db228f37a6e7d90ca2faa2dc19ac6d060d57a0a2f319de78a27a04`.

## P18

Seleção exata Auto/explicita no backend.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/chatAlvo.ts:9>) · SHA-256 `5ec6b1b5ed53fce39291f987400df0b3c118fdea3b7ce6860ca4336cf13e48b5`.

## P19

Exigência atual de raiz e contexto server-side.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/agirContext.ts:12>) · SHA-256 `97841e07765788983253e640b0ef238b38877f03be1a87d2d4fda3fa703a0c20`.

## P20

Run, ferramentas, modos, permissões e cancelamento.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/agir/server/rotas.ts:793>) · SHA-256 `0f1acdb0eb5a57231b1868b54f0143af7aa1bf736e2adbed6e143dcde6b2e103`.

## P21

Teto e autoScroll globais.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/config/contract.ts:17>) · SHA-256 `8d9d14572663d16b64764c10b5ba3c22a1cd3ffadd8cea18c891fbf97a0f80d8`.

## P22

Persistência settings.json existente.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/config/server/repo.ts:58>) · SHA-256 `2253ab64fe302c4ddcf2881e3777b534de4e1936bca25806240f7586d195ac2c`.

## P23

Rascunho e salvar da Config atual.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/config/ui/ConfigView.tsx:14>) · SHA-256 `d4e125ea1f4041b32cc6b80233ee03216052930bbef73523134d0c08be99217a`.

## P24

Rotas Config existentes.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/config/server/rotas.ts:11>) · SHA-256 `d203f0589767d0efe5f32e59c0f4be8047a866c34db8714e58454d5b14b88912`.

## P25

Modal atual: portal, maximizar, inert e foco.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/personalizacoes/ui/PersonalizationsModal.tsx:7>) · SHA-256 `6c5deb911a26c89644e5ed2cc81e03ea50b88be03fc0d6688923b77829b51ca6`.

## P26

Tela funcional parcial de Personalizações.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/personalizacoes/ui/PersonalizacoesView.tsx:77>) · SHA-256 `9ec4e51c038297950944b31fffbbf40a9b2387dbdc1994969967add339ba21e7`.

## P27

Categorias reais/indisponíveis.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/personalizacoes/ui/sections.ts:2>) · SHA-256 `e84b3a8c2e0f54b4531d91fd3e2d8613774de5a0ec2c7a3a21ba8b87d48f9743`.

## P28

Menu de conta com identidade fictícia e entradas reais.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/components/Titlebar.tsx:81>) · SHA-256 `19138218c66d9a3cfe54e971cf4bccd2eeb50d41419be9396ac834226bd59a97`.

## P29

Estado de rota/visibilidade a preservar no modal.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/domain/customView.ts:18>) · SHA-256 `83935449efa2646b409aa885b1c39b3c182a09fda82a8b7c81694438256bb9af`.

## P30

Projeção segura: anexos só como metadados.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/domain/projecaoTranscript.ts:21>) · SHA-256 `57e3bddde70a5780195c4107111382c77d4aac18797ef518c29a5f3471c41565`.

## P31

Loop existente e guarda antes de executor.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/agir/server/agir.ts:34>) · SHA-256 `bb25d0f15779ec4976317562f6ccd9e385f7184911b8125b7cab04ca73c15cf5`.

## P32

Canal de conversa existente, sem executor de disco.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/conversa/server/rotas.ts:74>) · SHA-256 `66421de615527bba18227ab130f4e74a055906ddcf94ca59ae8eccbd498af850`.

## P33

Estilos atuais de altura da landing.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/styles/app.css:1349>) · SHA-256 `1c10eaf04b8e175e630672f36a1a118e855f3a10bcb8132a6ae7114c83b90366`.

## P34

Seletor que permite trocar pasta atual.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/components/TopBar/WorkspaceSwitcher.tsx:19>) · SHA-256 `388df86c9d20d022701bcc29d1ccbf6f0f0475f8919decbf6a20b396e14e1d2f`.

## MM01

Oito provedores e seus quatro protocolos atuais.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/provedores/descritores/nativos.ts:5>) · SHA-256 `d2fbaac493ab6db66048d8c1dffe48f5c2aeb4d624b88caeb4ac8a891ba2064f`.

## MM02

Contrato de mensagem atual orientado a texto.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/conversa/contract.ts:29>) · SHA-256 `bbaff8982bea4779b64e5bea414a25814e40ba87d0cb15b8b4a6c2f46e5a6a4a`.

## MM03

Rotas e representações atuais por protocolo.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/conversa/server/requisicao.ts:36>) · SHA-256 `3cde6ac9d28bd65ff2dfa4097ed0a1c4e96219d42f5449e4afe4fffabc7df19f`.

## MM04

Extração textual descarta partes não textuais.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/conversa/server/conversar.ts:98>) · SHA-256 `f707d92450902f2dac1ff0ec8a6eab302e0f59b0eda766464ce726693c18f27c`.

## MM05

Histórico texto/tools no loop existente.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/agir/server/dialogo.ts:14>) · SHA-256 `2602c522984797139b93ff16b74edd9e3f4929d938ab9a57b054efce5b7896ec`.

## MM06

Transporte e decoder do caminho Agir a evoluir.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/agir/server/vizinho.ts:28>) · SHA-256 `6c45cbf7a26058dfaccb94cb58b046e93feb6380962cefa7a4694b0a0f0af090`.

## MM07

Capacidade de contexto atual não declara modalidades.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/domain/capacidadeContexto.ts:6>) · SHA-256 `1952597c2765321674e1a4158c6b9defb2704772ec222d7ce9451642ea0e16c9`.

## MM08

Discovery atual de limites e destinos de pool.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/provedores/server/capacidades.ts:64>) · SHA-256 `b74b2f074af26baf41262d15e0b8eccb612912daa6c27870e5eb7e518cb4ca7c`.

## MM09

Markdown e chips não equivalem a artefato durável.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/components/ChatPanel.tsx:277>) · SHA-256 `5608bf600f2b6526617546aef2bf1f35162a2e2113694c1080f0e3a56cbf8599`.

## MM10

Preview existente e limite de reaproveitamento.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/components/ImagePreview.tsx:17>) · SHA-256 `b0da81388aaea588fd9395edb2daf8c480ff9233ee4c44ef3367dfa48202f0ea`.

## MM11

Regressão de ícones versus conteúdo de imagem.

[Fonte do produto](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/__tests__/iconLabels.test.ts:11>) · SHA-256 `2cea2cbd7cfbdb2ac4d62470d5456cc6ba2432c994528652dbb01dba99826873`.

## V01

newChatWidget.ts · VS Code 1.146.0, commit `69047191fc427f2f92828279aae1d90d8eeda7ab`.

[Fonte pública fixada](https://github.com/microsoft/vscode/blob/69047191fc427f2f92828279aae1d90d8eeda7ab/src/vs/workbench/contrib/sessions/browser/chat/newChatWidget.ts) · [cópia operacional](<C:/Users/Usuario/Desktop/arena/memoria-de-projeto/replanejamento-2026-11-13/fontes-vscode-1.146/newChatWidget.ts>) · SHA-256 `38f45f0db43a8581afcbfed01cf4a511f9de7c6292df6722b9da481e2c67d7f6`.

## V02

newChatComposerInput.ts · VS Code 1.146.0, commit `69047191fc427f2f92828279aae1d90d8eeda7ab`.

[Fonte pública fixada](https://github.com/microsoft/vscode/blob/69047191fc427f2f92828279aae1d90d8eeda7ab/src/vs/workbench/contrib/sessions/browser/chat/newChatComposerInput.ts) · [cópia operacional](<C:/Users/Usuario/Desktop/arena/memoria-de-projeto/replanejamento-2026-11-13/fontes-vscode-1.146/newChatComposerInput.ts>) · SHA-256 `4b3300204d0b452d2ce1a3f96042f36149ac717e3ab819a7162ed7bc65cd4e8c`.

## V03

newChatModelPicker.ts · VS Code 1.146.0, commit `69047191fc427f2f92828279aae1d90d8eeda7ab`.

[Fonte pública fixada](https://github.com/microsoft/vscode/blob/69047191fc427f2f92828279aae1d90d8eeda7ab/src/vs/workbench/contrib/sessions/browser/chat/newChatModelPicker.ts) · [cópia operacional](<C:/Users/Usuario/Desktop/arena/memoria-de-projeto/replanejamento-2026-11-13/fontes-vscode-1.146/newChatModelPicker.ts>) · SHA-256 `84d1e6620b53a373d0d63e44fa1cfd487107fc9a0ba16d85a8c409e7d420e2e1`.

## V04

sharedChatInputComposer.ts · VS Code 1.146.0, commit `69047191fc427f2f92828279aae1d90d8eeda7ab`.

[Fonte pública fixada](https://github.com/microsoft/vscode/blob/69047191fc427f2f92828279aae1d90d8eeda7ab/src/vs/workbench/contrib/sessions/browser/chat/sharedChatInputComposer.ts) · [cópia operacional](<C:/Users/Usuario/Desktop/arena/memoria-de-projeto/replanejamento-2026-11-13/fontes-vscode-1.146/sharedChatInputComposer.ts>) · SHA-256 `76a1cdf840439ba9b7e0479e7049ee085f375c92ddc8d329bead2a471eb2e901`.

## V05

sharedChatInputComposer.css · VS Code 1.146.0, commit `69047191fc427f2f92828279aae1d90d8eeda7ab`.

[Fonte pública fixada](https://github.com/microsoft/vscode/blob/69047191fc427f2f92828279aae1d90d8eeda7ab/src/vs/workbench/contrib/sessions/browser/chat/media/sharedChatInputComposer.css) · [cópia operacional](<C:/Users/Usuario/Desktop/arena/memoria-de-projeto/replanejamento-2026-11-13/fontes-vscode-1.146/sharedChatInputComposer.css>) · SHA-256 `a0a1b3c3a2bf492935147f9fee86f7c6486af541e8a134b791e19abab0d07c78`.

## V06

modelPicker.ts · VS Code 1.146.0, commit `69047191fc427f2f92828279aae1d90d8eeda7ab`.

[Fonte pública fixada](https://github.com/microsoft/vscode/blob/69047191fc427f2f92828279aae1d90d8eeda7ab/src/vs/sessions/contrib/chat/browser/modelPicker.ts) · [cópia operacional](<C:/Users/Usuario/Desktop/arena/memoria-de-projeto/replanejamento-2026-11-13/fontes-vscode-1.146/modelPicker.ts>) · SHA-256 `71dc447f29524d67a34a3d4310b60fda65937b6e0149faa1c2a32d7ccaf390d8`.

## V07

newSessionFolderQuickPickAction.ts · VS Code 1.146.0, commit `69047191fc427f2f92828279aae1d90d8eeda7ab`.

[Fonte pública fixada](https://github.com/microsoft/vscode/blob/69047191fc427f2f92828279aae1d90d8eeda7ab/src/vs/sessions/contrib/chat/browser/newSessionFolderQuickPickAction.ts) · [cópia operacional](<C:/Users/Usuario/Desktop/arena/memoria-de-projeto/replanejamento-2026-11-13/fontes-vscode-1.146/newSessionFolderQuickPickAction.ts>) · SHA-256 `7f04138f78e7c13dd126c4b5e5722e83d7e8893d23d618dd8bd7f1d370ff8c0f`.

## Fontes oficiais multimodais — revisão G1/G2

Pesquisa documental, sem credenciais, inferencia ou prova de deployment. Matriz e limites de cada conclusao em H; paginas mutaveis consultadas em 13/11/2026.

- [Documentacao oficial](https://developers.openai.com/api/docs/guides/images-vision)
- [Documentacao oficial](https://developers.openai.com/api/docs/guides/file-inputs)
- [Documentacao oficial](https://developers.openai.com/api/docs/guides/audio-chat-completions)
- [Documentacao oficial](https://developers.openai.com/api/docs/guides/image-generation)
- [Documentacao oficial](https://developers.openai.com/api/docs/guides/video-generation)
- [Documentacao oficial](https://platform.claude.com/docs/en/build-with-claude/vision)
- [Documentacao oficial](https://platform.claude.com/docs/en/build-with-claude/pdf-support)
- [Documentacao oficial](https://ai.google.dev/gemini-api/docs/video-understanding)
- [Documentacao oficial](https://ai.google.dev/gemini-api/docs/audio)
- [Documentacao oficial](https://ai.google.dev/gemini-api/docs/image-generation)
- [Documentacao oficial](https://ai.google.dev/gemini-api/docs/speech-generation)
- [Documentacao oficial](https://ai.google.dev/gemini-api/docs/video)
- [Documentacao oficial](https://docs.ollama.com/capabilities/vision)
- [Documentacao oficial](https://docs.api.nvidia.com/nim/reference/multimodal-apis)
- [Documentacao oficial](https://openrouter.ai/docs/guides/overview/multimodal/overview)
- [Documentacao oficial](https://api-docs.deepseek.com/api/create-chat-completion/)

## Mídia e provas anteriores

Vídeos originais preservados nos caminhos fornecidos; metadados/hashes no manifesto. Contatos e frames selecionados em `videos/`; transcrição automática local auxiliar. Pedido escrito consolidado prevalece sobre falas exploratórias.

Na investigacao anterior: 13 testes existentes em `testes-persistencia-cliente-tmp-isolado.log` e quatro sondas em `sondas-cliente-execucao.log`, fonte `sondas-cliente.test.tsx`. Nesta revisao documental G1/G2: zero novos testes do produto. Logs das tentativas de ambiente malsucedidas preservados. Nenhum servico/dado pessoal/codigo/canonico alterado.
