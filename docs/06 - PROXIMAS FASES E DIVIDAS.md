## 28/12/2026 — Evolução do chat em especificação candidata

Preparação autorizada pelo proprietário, sem implementação. Base de código db46292; referência recente de estudo VS Code 1.151.1. Pacote na memória externa em especificacoes/EVOLUCAO-CHAT, com mapa do monolito e quatro SPECs. A sequência abaixo aguarda revisão e não reordena automaticamente a sequência vigente posterior deste documento.

| Entrega proposta | Donos e reuso | Gate antes de implementar |
|---|---|---|
| Entrada de arquivos | Compositor/rascunhos, porta pública do Explorer, transporte e catálogo de anexos | Chips/caminhos, artefatos privados, cópia externa e clipboard/navegador |
| Gerenciamento de chats | Domínio/coordenador, fila e publicação de sessão, JSONL e limpeza por chat | Principal/último chat, fechar durante execução e protocolo que impede ressurreição |
| Aparência/feedback | ChatPanel, cabeçalho/abas, tokens e ações locais | Finalidade dos votos/relato e comportamento aprovado das abas |
| Multiagente | Orquestração por portas no servidor, loop Agir, autoridade, provedores e persistência existentes | Ferramentas de filhos, modelo/contexto, concorrência, cancelamento e recuperação |

Achados por leitura — o Explorer principal e o compositor usam tipos de transferência diferentes; @ consulta lista estática; o guard de identidade antecede o ramo de referência sem ID; a landing já possui drop externo; abas comuns não têm fechamento/exclusão individual; o botão de texto Novo chat usa classe de 24×24px; feedback/report atualizam marcações locais; não foi encontrada orquestração pai/filho equivalente nos caminhos examinados.

Invariantes para todas as fatias — destino capturado por sessão/chat/execução; autoridade no servidor; mesma publicação e catálogo; nenhuma ampliação de acesso por gesto ou delegação; vizinhos preservados; Lixeira e provas de propriedade mantidas; App apenas liga portas; terminal/PTY e core/server do Explorer preservados. Comparação visual e reprodução dos gestos ainda não foram executadas.

As SPECs são candidatas. O esquema final de exclusão individual e o journal de delegação precisam de detalhamento contra todos os escritores antes da codificação. Multiagente é capacidade de orquestração distinta de MM-O. As pendências gerais da S12 e MM-I continuam com seus gates próprios.

# 06 - PROXIMAS FASES E DÍVIDAS

> **Documento vivo — atualizado em 28/12/2026 (saneamento documental).** Separa **planejamento vigente** (este arquivo), **estado** (`03`), **aceites** (`08`), **provas** (`09`) e **histórico** (`07` e `arquivo_morto/`). O registro integral do `06` anterior a 28/12/2026 está preservado, com destinos relativos dos links ajustados ao arquivamento, em [`arquivo_morto/06_PROXIMAS_FASES_HISTORICO_2026-11_12.md`](arquivo_morto/06_PROXIMAS_FASES_HISTORICO_2026-11_12.md).

## 24/12/2026 — Pendências após o aceite da exclusão R1–R7

A exclusão exercitada pelo proprietário foi aceita em 08. Permanecem a rotação/limitação do log exclusao.log e a revisão da apresentação do correlationId no painel de exclusões pendentes. O runtime instalado dentro de uma árvore com integridade baixa exige o procedimento de 09; o inicializador geral ainda não detecta automaticamente esse caso. Outras exclusões antigas do perfil permanecem preservadas. As pendências gerais da S12 mantêm seu escopo anterior.

## Pauta aberta — terminal e escrita externa no Chat sem projeto

O proprietário quer discutir posteriormente três mudanças no Chat sem projeto: disponibilizar um terminal interativo para digitação de comandos, permitir que o agente execute comandos e revisar a restrição de escrita à pasta privada da conversa. A tentativa de criar um arquivo no Desktop confirmou a fronteira atual. A discussão futura deve definir os destinos autorizados, as permissões e os testes de cada função. O aceite do CRUD na pasta privada está registrado em `08` e não autoriza essas mudanças.


## MM-I — SPEC de busca local de trechos sem horário

**Estado:** integração e matriz sintética disponíveis por caminho e por anexo com fonte de trabalho disponível. O comportamento real do modelo e o aceite humano no Windows continuam pendentes; limites e resultados no topo de `03` e `09`.

**Objetivo:** após autorização, manter panorama de nove quadros e localizar trechos candidatos com orçamento fixo, reusando resolução de fonte, zoom, provas de destino e recibos. Busca visual baixa resolução indica candidatos, não conclui cor/conteúdo; transcrição local com timestamps é evidência distinta de áudio enviado. Quadro efetivo deve ser vinculado à fonte e exposto pelo servidor, não convertido pela IA. Se não houver evidência, descrever cobertura e limitação.

**Escopo:** MP4 por caminho e por anexo; transições e amostras distribuídas, seleção informada por panorama para aparência, fala localizada sob demanda, teto de tempo/trechos/chamadas, cancelamento, fonte alterada, isolamento, Manual e Permitir tudo. Sem OCR, busca semântica, clipes nativos, terminal como conversor ou acesso a exclusões reais. Implementação: amostragem e busca local em `attachments`, integração e autorização em `agir`, eventos/recibos e UI, testes unitários e Playwright em produção com simulador que verifica quadro/tempo/representação.

**Critérios:** fixtures de apresentador, cena curta fora do panorama, detalhe ausente e fala fora das janelas iniciais; negativos de destino, alteração e cancelamento; F5/reinício; build/typecheck/lint e regressões. Ensaio simulado não comprova interpretação real. O checkpoint anterior `405d900` ainda não entrega esses critérios.

## MM-I — próximo gate depois da validação simulada

Os cenários sintéticos prioritários de Arena e a regressão determinística do hash foram executados; confira os limites e o único skip real em `09`. Cabe ao Codex validar no Windows/Nemotron os arquivos da pasta A, permissões e comportamento real antes do aceite humano. Não operar automaticamente as pendências reais de exclusão e não iniciar MM-O sem autorização. Os itens do checkpoint parcial imediatamente abaixo foram retestados; eles permanecem como histórico, não como descrição do placar atual.

## MM-I — dívida aberta após checkpoint parcial de sincronização

Faltam regressão determinística de publicação durante o hash em `rotas.test.ts`, diagnóstico da intermitência JPEG e da transcrição MP3, matriz de permissões Manual e modelo só texto, vídeo sem horário com detalhe fora do panorama e releitura após reinício no simulador. Há uma falha de cancelamento DELETE reproduzida no arquivo-base; investigar separadamente sem operar as pendências reais. Detalhes e placares na `09`. Depois, validação independente Windows/Nemotron e aceite do proprietário; não iniciar MM-O sem autorização.

## 03/12/2026 — Próximo passo da MM-I

O fluxo atualizado reabre a fonte na tarefa atual e informa o recorte processado. A jornada de dois turnos no roteiro Windows cobre o aceite. Preserve as regras de autorização atuais e as pendências reais de exclusão. A MM-O exige aceite da MM-I e autorização do proprietário.

## 03/12/2026 — MM-I: zoom temporal + panorama 3×3 para MP4 + leitura por caminho absoluto (D121)

**Entregas concluídas:**
1. **Zoom temporal e panorama 3×3 para MP4** — estendido `amostrasVideo.ts`:
   - **Modo panorama** (padrão): grade 3×3 com 9 quadros distribuídos uniformemente (10%, 20%... 90%), cada um 256×256, com timestamps legíveis e transcrição de áudio por trecho (intervalos ±6s). Legenda SVG com numeração 1-9.
   - **Modo zoom** (parâmetro `inicioSegundos`): busca quadro-chave anterior ao instante solicitado, decodifica a partir dele e seleciona quadro pelo PTS. Entrega quadro único em alta resolução (1024×1024) + transcrição do trecho ±6s. Validação de intervalo real e erro claro para valor inválido.
   - Parâmetro `inicioSegundos` adicionado à ferramenta `ler` (ex.: 73 para 1:13). A seleção temporal pode vir do usuário ou de um instante que o agente localizou no panorama.

2. **Segunda instância LiteLLM na porta 4001** — `meu-pool-4001` (Nemotron 3 Nano Omni 30B multimodal) rodando independentemente da porta 4000 (`meu-pool` / Nemotron 3 Ultra 550B). Configuração preservada: 4 chaves NVIDIA, balanceamento usage-based, capacidades vision/audio/video declaradas. Scripts criados: `multimodal-nemotron-3-nano-omni-30b-a3b-reasoning-4001.yaml` + `litellm_multimodal-nemotron-3-nano-omni-30b-a3b-reasoning-4001.ps1`.

3. **Provedor `meu-pool-4001` cadastrado no sistema** — descritor `openaiCompat4001` adicionado, configurado em `~/.agente_window/providers.json` apontando para `http://127.0.0.1:4001`. Comunicação confirmada com visão (PNG) e texto.

4. **Leitura de arquivo por caminho absoluto fora do workspace (D121)** — ajustado `rotas.ts`: `encaminharLeitura` aceita `caminhoPermitido` (dentro do workspace OU absoluto fora); `arquivoPrivadoDisponivel` permite arquivos fora do workspace quando explicitamente solicitados. Testado com vídeo local: extração de 3 quadros com timestamps + transcrição de áudio sincronizada, resposta em PT-BR.

5. **TypeScript config** — `ignoreDeprecations: "6.0"` no `tsconfig.app.json`.

**Validação:** ambas instâncias LiteLLM simultâneas e independentes; provedor original intacto; novo provedor funcional com multimodal; testes MM-I passando (propostaOriginais, agir, personalizacoes, provedores — 93 testes). Testes de território: 1 falha POSIX no Windows (comportamento esperado).

**Commits:** `370d841` (zoom temporal + panorama 3×3 + inicioSegundos), `d932747` (docs), `b11e6b8` (D121 + provedor 4001), `59b244b` (TS config), `939526e` (ajustes ferramentas MM-I), `0d471e9` (skills no repo principal).

**Próximo:** homologação humana MM-I no Windows (roteiro `VALIDACAO_MM-I_WINDOWS.md`); MM-O aguarda aceite.

---

## MM-I — arquivos grandes e cobertura de vídeo

O upload e o processamento têm limites independentes. A MM-I deve preservar o original em fluxo e usar envio por referência quando o provedor e a rota oferecerem esse recurso comprovado. Quando a rota não receber vídeo longo nativamente, a análise deve usar trechos ou quadros com marcação temporal e, quando solicitada, a transcrição da faixa de áudio. Confirme a representação e o destino antes de transmitir derivados. Mostre o intervalo e as representações efetivamente analisados. Um único quadro e o armazenamento íntegro de um arquivo grande, por si sós, não atendem ao critério de vídeo longo.

A primeira implementação analisa MP4 anexado acima de 64 MiB por busca em descritor com leitura limitada e prova visual. O vídeo longo compactado abaixo desse corte e a amostragem de vídeos grandes apontados por caminho ainda precisam de cobertura própria. A API de arquivo do provedor, os formatos e os limites precisam ser testados na rota efetiva. Mantenha o lote misto com PNG, áudio, vídeo e um formato incompatível na regressão.

## 02/12/2026 — Permitir tudo no Chat

O proprietário autorizou a opção **Permitir tudo** em conversas sem projeto. A tela inicial e o compositor usam a mesma seleção confirmada pelo servidor, vinculada à sessão e ao chat. Manual é o padrão. No modo Agente, **Permitir tudo** dispensa o cartão de leitura textual de um caminho externo explicitamente informado. Em Manual, essa leitura requer autorização individual. A leitura normal da pasta privada e os controles de anexos e mídia seguem suas regras próprias.

Reaproveitar o seletor, a autoridade e a revogação da Casa Agir. A confirmação do rascunho vale para o contexto e a raiz selecionados. Verificar o primeiro envio, a mudança Manual ↔ Permitir tudo, a troca de chat, a revogação e os limites de acesso. As ferramentas disponíveis no Chat continuam leitura, busca, listagem e anexos. A opção separada de exclusão automática continua própria das conversas com projeto.

## 02/12/2026 — MM-I, regras da continuação

- Na ferramenta de anexos, consultar o catálogo e a versão por atributos do sistema de arquivos. Pedir autorização para abrir e identificar uma fonte específica. Só depois calcular o hash dos bytes e propor a operação. A segunda autorização descreve o processamento, a representação que pode sair e o destino. A listagem, por trabalhar com metadados, mantém apenas a confirmação para apresentar a lista ao modelo.
- Para um MP4 indicado por caminho, dentro da raiz autorizada ou explicitamente indicado pelo proprietário, abrir após a primeira autorização. Oferecer o original quando a rota nativa estiver comprovada. Se a rota nativa não se aplicar e houver visão verificada, oferecer um quadro próximo à metade, com aviso explícito sobre a amostragem e a ausência de áudio. Confirmar a representação e o destino antes de extrair ou transmitir. Verificar contexto, identidade da rota e conteúdo da fonte antes do envio.
- Na exclusão incerta, concluir somente ao comprovar que a origem está ausente e que o destino registrado pela Lixeira corresponde à identidade gravada. Para um arquivo, conferir também o SHA-256. Registros sem evidência suficiente continuam pendentes. As duas ocorrências reais não fazem parte dos ensaios.
- O Explorer continua a materializar arquivos de trabalho legados quando acessado pela interface. Isso pode ler os blobs locais e recuperar movimentos, embora a ferramenta de listagem do agente consulte apenas metadados. A publicação de um upload prepara o trabalho do próprio item.
- A validação real com LiteLLM e a Lixeira do Windows pertence ao roteiro de homologação em `VALIDACAO_MM-I_WINDOWS.md`. O proprietário decide o aceite antes da MM-O. A preferência pelos pop-ups informativos fica para discutir quando houver pedido de mudança de fatia.

As entradas de implementação e as pendências abaixo registram o estado dos checkpoints anteriores.

## MM-I — continuação da segurança da listagem

A listagem não mais prepara arquivos privados ou recupera movimentos de projeto; fontes ainda não verificadas não são declaradas ausentes. Isto é apenas um pré-requisito: a autorização individual deve preceder a abertura/hash da fonte específica, com outra confirmação para o processamento ou envio, revalidação de contexto e de identidade e cobertura de recusa, cancelamento e replay. A leitura mediada e a extração deixam de sincronizar os outros anexos, mas o Explorer continua tendo sua própria sincronização e precisa ser considerado na fronteira de consentimento. Não homologar nem operar as pendências reais.

## MM-I — retorno adicional: vídeo e exclusão pendente

O proprietário autorizou correção autônoma de análise de vídeo no Agente e exclusão pendente, sem alteração de editor, permissões automáticas ou ditado. A entrega anterior não é aceite. A implementação local é parcial: ainda verificar a exigência de autorização antes de abrir conteúdo, a descoberta segura de arquivo de projeto sem vínculo de anexo e a possibilidade de resolução segura para planos antigos de efeito incerto. O Windows real não está disponível neste ambiente. Resultados em `09`; não operar nas entradas reais, não fazer push/merge nesta missão, não iniciar MM-O.

## MM-I — correções após o teste do proprietário (especificação histórica)

O registro abaixo preserva o mandato e as hipóteses anteriores à implementação, não um diagnóstico já comprovado. Os ajustes e a validação automatizada foram publicados até o checkpoint de código `76bd993`; o proprietário já pode realizar a homologação pelo roteiro Windows. O aceite continua pendente, as causas originais no Windows são desconhecidas e o aceite do proprietário precede a MM-O. Resultados e limites atuais em `03` e `09`.

### Visão por anexo e por caminho

- **Evidência.** O JPEG de 88,8 KB apareceu salvo com prévia, e a ferramenta para o mesmo arquivo existente retornou a recusa de planejamento. O seletor estava em Auto. Não há prova no print de que o provedor recebeu a imagem, de que era o mesmo perfil do teste técnico ou de que o tamanho causou a recusa.
- **Diagnóstico do código.** O envio inicial consulta a proposta em serviços de sessão (`envioVisao`), enquanto a leitura por caminho usa `PropostasOriginais.analisarArquivo` e `planejarMultimodalServidor`. Os dois dependem de capacidade efetiva. `verificarVisao` guarda a prova por até 30 minutos apenas no processo e exige, em gateway, descoberta e nova chamada fixada no ID do deployment. A ausência da prova, a negativa declarada, a falta de codec/plano e os limites acabam em mensagens genéricas. Os testes de sucesso anteriores incluem perfil Omni já aquecido e fixtures que inserem prova, por isso eles não cobrem um perfil frio.
- **Correção proposta.** Compartilhar a decisão de visão entre a proposta de anexo e a ferramenta por caminho. Separar motivos estáveis para modelo textual, prova ausente/expirada, rota que não permite fixação, formato, limite, arquivo ausente e falha do provedor. Na primeira mídia para uma rota que declara visão e ainda não tem prova válida, verificar somente uma imagem sintética pelo mesmo adapter, com limite de três chamadas por tentativa, espera limitada e deduplicação concorrente por identidade. Reusar prova vigente e manter a operação explícita em Configurações para revalidar. No caso de instalação com verificação remota desabilitada, ou erro, manter mídia local e indicar a ação correspondente com um aviso curto no anexo ou cartão. Documentar a política de verificação sintética, inclusive que ela pode gerar uma chamada ao enviar ou autorizar uma análise; jamais usar o arquivo real na sonda. Automaticamente, prosseguir apenas quando a mesma seleção efetiva, versão, autorização e destino comprovado ainda valerem. Depois de reinício, reconfirmar de modo transparente ou reutilizar evidência válida com identidade e prazo vinculados. Não habilitar troca silenciosa de deployment, contornar pin ou tratar metadado anunciado como prova.
- **Fluxo.** Um clique para anexos novos. Se o destino não aceitar, manter arquivo salvo e responder ao texto com aviso curto e correto. Na leitura por caminho, usar autorização única da ferramenta e resolver Auto para o mesmo destino da tarefa. O serviço informa a representação realmente transmitida; modelo incompatível, arquivo inexistente e imagem que foi transmitida mas não interpretada são três resultados distintos.
- **Reprodução sem credencial real.** Montar um simulador HTTP local OpenAI-compatible/LiteLLM com descoberta por deployment, streaming e tool calling. A sonda deve interpretar um detalhe dos bytes recebidos, retornar o cabeçalho de deployment e exigir o pin e fallback desligado na segunda chamada. O JPEG da tarefa carrega outro marcador, ausente do prompt. Verificar MIME, bytes ou hash da representação entregue, ordem sonda→transmissão, chamada de ferramenta e resposta final. Para o teste principal, usar cache frio e o adapter de produção sem injetar prova. Repetir em Auto e seleção explícita, JPG de pequeno porte anexado e via caminho com espaços ou vírgulas, no chat comum e com projeto. Incluir modelo textual, troca de modelo, restart, prova expirada, pin rejeitado, negativa de capacidade, autorização recusada e arquivo ausente. Em cenário bloqueado, provar que o JPEG real ficou fora de toda chamada. Manter regressões de WAV, MP4, PDF, ZIP, F5, download e Explorer. Um provedor real fica para a rodada do proprietário.

### Exclusão pendente no Windows

- **Evidência.** Consulta somente leitura ao banco do perfil padrão encontrou duas exclusões em `limpeza_pendente`, ambas com a árvore privada em `movendo` e sem destino gravado. As duas origens ainda existem e batem com a identidade registrada. A falha está na etapa da árvore privada ou em sua confirmação; a causa da recusa do Windows ainda não está demonstrada. O aviso genérico do carregamento não distingue esse estado.
- **Correção proposta.** Em `limpezaExplorer`, validar a identidade da origem no momento da operação e fornecer o callback de validação ao adapter da Lixeira. Persistir um motivo sanitizado e uma classificação retentável/efeito incerto. Se a mesma origem continua presente e a Lixeira confirma que nenhum movimento aconteceu, voltar a um estado retentável e guardar o motivo diagnóstico. Se a origem sumiu após início, reconciliar apenas um destino comprovado por identidade e evidência da operação; se não houver prova, manter pendente com mensagem acionável. Não inferir ausência a partir de erro de permissão ou I/O. Em `deletions` e no carregamento de sessões, expor a fase e a causa sanitizada após F5 e permitir retomar os registros antigos sem reset. Rastrear a saída real do adaptador IFileOperation em perfil descartável. Se a falha persistir, corrigir no ponto em que foi reproduzida. Preservar o tombstone, o original até confirmação, a contenção de escopo e a proibição de exclusão permanente como fallback.
- **Teste.** Simular uma recusa com origem intacta, reiniciar, retomar e confirmar a exclusão com a porta da Lixeira injetada. Cobrir origem movida e destino confirmado, ACK perdido sem destino comprovado, erro de leitura, reinício, segundo clique idempotente, sessão vizinha e arquivos do projeto intactos. No Playwright de produção, confirmar que o aviso continua com causa após falha e desaparece após conclusão. Rodar IFileOperation real somente em Windows com arquivos descartáveis se o ambiente permitir; registrar essa validação separadamente da simulação.

### Entrega integrada

Executar typecheck, lint dirigido, build e Playwright com servidor de produção, modelos sintéticos e perfis descartáveis. Atualizar as jornadas antigas que ainda aguardam a caixa ou os diálogos removidos, preservando as asserções de cancelamento, autorização, recibos e isolamento. Investigar falhas novas, registrar as comprovadamente anteriores e publicar o checkpoint final na branch de trabalho. Continuar durante falhas recuperáveis sem pedir aprovações intermediárias ou enviar checkpoints como entrega. Se um bloqueio externo permanecer após tentativas permitidas, concluir o restante do escopo e registrar o bloqueio exato e a menor intervenção necessária. Atualizar 03, 07, 08, 09 e o roteiro Windows com evidências e pendências. O proprietário fará uma única rodada de aceite. A MM-O aguarda esse aceite.

# Sequencia vigente ate a Fatia 16

**Mapa canônico consolidado em 19/11/2026, por solicitação do proprietário.** Este é o ponto de consulta da ordem e do objetivo das fatias; `03` indica o trabalho atual, `08` registra os aceites humanos e `09` as provas. Os números 13–20 continuam sendo a trilha original, mas **não descrevem sozinhos o planejamento atual**. As microfatias abaixo foram intercaladas antes da retomada da Fatia 16, sem renumerar a trilha antiga.

## MM-I — escopo vigente para a Arena

**1. Capacidades da rota.** Em Provedores, preencha imagem, áudio e vídeo com os metadados que a API declarar para aquele endpoint e modelo. Na ausência de informação confiável, permita que o usuário indique a capacidade manualmente. Use um catálogo incorporado apenas para modelos de identidade conhecida, quando a informação já estiver disponível no adapter. Guarde a origem da informação e trate ausência ou conflito não resolvido como desconhecido. Uma negativa explícita da rota e uma limitação do adapter bloqueiam o envio. Uma lista de nomes ou a palavra “multimodal” só identifica candidatos. Um alias de pool precisa de capacidade declarada para a rota efetiva ou para todos os destinos elegíveis. Invalide a decisão quando mudar a rota ou a configuração que a sustenta.

**2. Envio e bloqueio.** Anexar guarda o original e o disponibiliza no Explorer. Quando o usuário pedir o uso do anexo, permita o envio dos itens compatíveis com a capacidade, o formato e o adapter. Continue aplicando os limites locais e limites declarados pelo provedor quando disponíveis. Indique o motivo junto ao chat se a capacidade for desconhecida, a modalidade ou codec forem incompatíveis, ou um limite for excedido. O anexo continua acessível. Em lote misto, identifique os itens bloqueados antes da decisão e ofereça enviar apenas os itens elegíveis ou seguir só com o texto por escolha do usuário. Preserve confirmação, revalidação no servidor, recibos e nova decisão em retentativas. Reaproveite as guardas de contexto e isolamento existentes.

**3. Adapters e ferramentas.** Reaproveite o transporte acrescentado pela Arena e valide os formatos confirmados para o Nemotron via LiteLLM: PNG com `image_url`, WAV com `input_audio` e MP4 H.264 com `video_url`. Preserve o contrato dos outros destinos. Preparar uma imagem compatível faz parte do envio autorizado quando o adapter comporta essa operação. Transcrição, extração de texto do PDF, inspeção de ZIP e quadro de vídeo são ferramentas para tarefas que peçam esse processamento. Evite sondear a cada envio ou escolher uma alternativa automaticamente após um bloqueio. A capacidade declarada não estabelece máximos remotos.

**4. Entrega integrada.** No simulador, cubra capacidades declaradas, configuração manual, metadados ausentes, troca de rota, envio direto, formatos bloqueados e alternativas pedidas. Exercite landing, chat, anexos anteriores, lotes, cancelamento, retentativa, isolamento, F5 e reinício. Rode typecheck, build, testes focados, regressões e Playwright de produção. Atualize `03`, `07`, `09` e o roteiro Windows. Publique na branch do PR #1 e avance entre etapas sem pedir aprovação de checkpoint. O proprietário homologa em uma única rodada com seu LiteLLM real. O aceite antecede merge e MM-O.


## Como ler a sequência

Antecedentes: Fatia 13 (terminal para o agente), MICRO-FATIA DELETE, Fatias 14 e 15; o programa M1–M8/MC1 é uma frente distinta de memória do produto. As Fatias 14/15 têm aceite informado registrado em `08`/D186; M1–M8/MC1 continuam com homologação humana própria pendente. O replanejamento de 13/11 introduziu persistência, centro, multimodalidade e configurações antes de retomar extensibilidade e a Fatia 16. A skill de memória operacional **não é** uma fatia nem requisito funcional desse programa.

| Ordem de referência | Fatia | Objetivo | Situação confirmada nesta consolidação |
| --- | --- | --- | --- |
| 1 | **P-A — gravação e recuperação** | CAS/revisões, mutationId/ACK, fila de saves e rascunhos preservados em falhas/conflitos. | Concluída tecnicamente; homologação humana confirmada pelo proprietário. |
| 2 | **P-B — publicação recuperável** | Manter JSONL e catálogo SQLite coerentes após interrupção; reconciliar intenções e diagnosticar sessões indisponíveis. | Concluída tecnicamente e validada no Windows; não foi localizado aceite humano explícito próprio em 08. Não inferir aceite pela P-C. |
| 3 | **P-C — exclusão segura** | Exclusão idempotente, tombstone e limpeza retomável, sem gravação tardia recriar a conversa. | Homologada pelo proprietário em 15/11. |
| 4 | **C-1 — Chat e workspace imutáveis** | Separar Chat sem pasta de conversa com pasta real; preservar a raiz original e o alcance das ferramentas. | Homologada em 16/11. C1-EXCLUSAO-01 corrigida e validada pelo proprietário em 24/11. |
| 5 | **MM-0 — base multimodal neutra** | Contratos de mensagens/partes/artefatos/capacidades, avaliação conservadora e compatibilidade com texto. | Homologada em 16/11. Não implementa codecs nem geração por si só. |
| 6 | **C-2 — tela inicial e seletores reais** | Composer inicial, modelo/provedor exatos, modos/permissões, Chat/pastas recentes, estado e navegação coerentes. | Implementação encerrada e publicada, com validação Windows; registro de 17/11 ainda distingue encerramento técnico de aceite humano final não explicitado em 08. Não reabrir implementação nem conceder aceite por consequência da C-3a. |
| 7 | **C-3a — anexar, armazenar e baixar** | Upload de qualquer formato em Chat/Pasta, identidade/recuperação/lifecycle, download e cópia explícita em `uploads/` do projeto. | Homologada em 19/11, incluindo nome original com sufixo em colisão e opção de cópia na tela inicial. |
| 8 | **C-3b — apresentar conteúdo e respostas multimodais** | Partes/eventos de saída, artefatos gerenciados, apresentação passiva de imagem/áudio/vídeo/arquivo, Abrir/Salvar/reabrir e retenção, usando a mesma porta C-3a. | Homologada pelo proprietário em 23/11/2026. O aceite manual e seus limites estão no documento 08. |
| 9 | **U-1 — Configurações unificadas** | Reunir Configurações, Provedores e Personalizações reais no modal aprovado, reutilizando views e seus donos. | Homologada em 24/11. A padronização dos diálogos, chamada U-2 na entrega da Arena, foi homologada junto. |
| 10 | **MM-I — entrada multimodal por adapter** | Usar anexos conforme a capacidade da rota e oferecer ferramentas de análise sob demanda. | Pausada com aceite em aberto. Busca automática e lote misto reprovados no teste real. Ver `09` e o [roteiro de retomada](VALIDACAO_MM-I_WINDOWS.md). |
| 10a | **Saneamento Arquitetural do Condomínio Modular** | Separar seleção, operações de sessão, layout e execução no `App.tsx`. | T1–T12 integradas; aceite funcional confirmado para `arena@51e0d8b`. A S12 já estava integrada na base `fa9bdaa`; o merge `cd7b221` acrescentou a correção de exclusão R1–R7. A MM-I segue pausada; a MM-O depende de decisão do proprietário. |
| 11 | **MM-O — saída multimodal por adapter** | Publicar arquivos gerados na resposta e em **Resultados** no Explorer da conversa, com prévia e download. | Depois do saneamento, da deliberação do proprietário sobre a MM-I e de autorização própria. |
| 12 | **Discussão futura reservada pelo proprietário** | Reavaliar prioridade antes da retomada da extensibilidade. | Conteúdo e resultado ainda não definidos. Não inventar requisito nem pular a discussão por autonomia técnica. |
| 13 | **E0 → E1–E6 — extensibilidade** | Retomar investigação/recortes de agentes personalizados, skills, instruções, hooks, MCP, plugins, instalações, configurações e permissões na estrutura existente. | E0 tem investigação externa; E1–E6 são propostas a reavaliar e especificar, não arquitetura definitiva nem implementação autorizada. Ruflo permanece integração opcional, não runtime obrigatório. |
| 14 | **Fatia 16 — Terminal 2.0** | Retomar o plano original: paridade visual/comportamental do terminal, posicionamento/painéis, sessões preservadas e dívidas do terminal conforme SPEC própria. | Adiada até as prioridades anteriores serem tratadas e o proprietário confirmar a retomada. Não confundir com a Fatia 13 (terminal para o agente). |

**Dependências e prioridade:** P-A → P-B → P-C → C-1 → MM-0 → C-2 → C-3a → C-3b. Depois vêm a U-1 e a padronização dos diálogos, já homologadas. O saneamento arquitetural já estava integrado na base `fa9bdaa`; a MM-I está pausada e a MM-O depende de decisão do proprietário. MM-I/MM-O são subentregas progressivas com autorização/homologação individual; as posições da tabela não exigem concluir todas as modalidades/codecs para retomar extensibilidade. A discussão reservada vem após o centro/Configurações e antes da eventual retomada E1–E6; sua relação com cada subentrega MM-I/MM-O depende da priorização do proprietário, sem reordenamento automático. As setas C-3b→U-1 e U-1→discussão representam prioridade, não acoplamento técnico entre módulos.

**O que já existe não precisa ser reinventado:** persistência/fila/SQLite/JSONL, contratos MM-0, UI Personalizações e porta de artefatos C-3a são bases de reaproveitamento. A partir da C-3b, preparar uma SPEC executável por vez contra o código real, com critérios de aceite, testes Debian/Windows e parada para homologação. Não criar segundo store/composer, runtime externo obrigatório ou novas responsabilidades de domínio no App.

## Ajuste adiado — retorno de foco nos diálogos

A padronização dos diálogos foi homologada. Ao cancelar **Permitir tudo** no chat pelo teclado, o foco se perde após fechar o menu. O proprietário decidiu adiar esse ajuste para uma revisão futura do chat. O aceite consta em `08`.

**Avisos informativos de anexos.** A revisão dos pop-ups foi adiada pelo proprietário. Retomar a pendência na próxima conversa sobre avanço de fatia para decidir onde encaixá-la. As confirmações de envio de conteúdo ao provedor continuam aplicáveis.


## MM-I — plano de execução

**Referência histórica de 25/11/2026.** Leia os recortes abaixo junto com o escopo vigente da MM-I no topo deste documento. O proprietário faz uma única homologação manual no Windows usando seu pool real, depois da entrega integrada.

1. **Imagens.** Aceitar PNG, JPEG e WebP, incluindo capturas maiores que 1024 pixels. Separar os limites de admissão dos limites do pedido ao modelo. Validar os bytes, manter o original para prévia e download e, quando necessário, produzir em memória uma versão proporcional e compatível. Preservar o detalhe legível e a transparência quando o formato de saída permitir. Usar a lógica de normalização do DeepSeek Harness como referência e manter o fluxo existente de prova do destino e consentimento. Exibir o motivo quando o arquivo só puder ser armazenado.
2. **Explorer da conversa.** Usar a árvore normal do Explorer, com raiz privada persistente no Chat sem pasta e a pasta selecionada na criação para conversas com projeto. Neste último caso, os novos uploads entram em `uploads/`. As ferramentas de anexos leem a versão de trabalho atual, e a mensagem aponta para a cópia histórica verificada. Chats privados mostram apenas seus próprios arquivos. Conversas do mesmo projeto compartilham sua árvore. O acesso autorizado a caminhos externos continua disponível conforme as permissões existentes.
3. **Inspeção de arquivos.** Dar ao agente leitura dos anexos da conversa mediante a solicitação do usuário. No ZIP, permitir listar entradas e extrair itens selecionados para uma área privada de trabalho. Limitar expansão, quantidade de entradas e leitura, e confinar a extração à área autorizada. Para texto/documentos, áudio e vídeo, usar suporte comprovado do modelo ou ferramentas locais. Identificar a representação usada, como texto extraído, transcrição ou quadro selecionado. A entrega inclui um caminho funcional de áudio e outro de vídeo. Os demais arquivos ficam disponíveis pelo Explorer e pelo download da mensagem, com motivo visível quando a análise estiver indisponível. Aplicar as permissões vigentes e exigir confirmação antes de enviar conteúdo ao provedor.
4. **Validação e entrega.** Playwright com servidor real do aplicativo, dados descartáveis e provedor simulado. Cobrir PNG/JPEG existentes, WebP, captura maior que 1024 pixels, preservação do original pelo download, consentimento e cancelamento, duas conversas que não acessam os anexos uma da outra, troca de conversa e F5, Chat sem pasta e projeto, ZIP com texto/imagem/vídeo e extração confinada, documento, áudio e vídeo com caminhos suportados e fallback explícito. Rodar também checagem de tipos, build e regressões de anexos. Entregar commits na branch de trabalho, evidências, formatos efetivamente cobertos, limitações e roteiro único de homologação no Windows. A MM-O começa depois, com sua própria autorização.

**Recorte LiteLLM.** Para PNG/JPEG em Perguntar, manter o alias escolhido no aplicativo e verificar visão com uma imagem sintética. O adaptador deve descobrir o destino efetivo do alias, provar visão com uma nova imagem nesse destino fixo e desabilitar fallback e retentativa do gateway no envio de imagens. Mudança da configuração ou do destino invalida o consentimento. O caminho direto e o envio de texto preservam o comportamento existente. Critérios: pin aplicado também no envio real, resposta de outro destino recusada, alias sem prova oferece texto e confirmação separada preservada na tela inicial e no chat. Validar com simulador e com o pool autorizado usando apenas arquivos sintéticos.

**Ditado do microfone (26/11/2026).** Em Configurações → Geral, a escolha persistida no navegador é entre o reconhecimento do próprio navegador (padrão existente, sujeito ao serviço do navegador) e o Parakeet Ultra local. O resultado entra no rascunho para revisão e envio manual. O Parakeet recebe gravações de até 30 segundos e prepara o modelo no primeiro uso em um cache local validado por tamanho e SHA-256. Os pesos são baixados do catálogo de referência do Handy e ficam fora do Git. Os anexos de áudio continuam no fluxo de inspeção sob demanda com Whisper. A distribuição do Python para esse fluxo de anexos permanece pendente.

**Ajustes de ditado discutidos para a Arena (implementação a autorizar).**

1. Durante a gravação, mostrar dentro do compositor um indicador visual animado, com **Parar** e **Cancelar** visíveis. Uma onda ou medidor pode reagir ao áudio quando o modo disponibilizar o nível do microfone. Usar o estilo do Agente Window e indicar com clareza quando o microfone estiver ativo.
2. Durante a transcrição, trocar o indicador de gravação por uma animação de processamento e o rótulo **Transcrevendo…**. Acompanhar separadamente a espera pelo primeiro download do Parakeet quando aplicável. Preservar o rascunho ao cancelar e inserir o texto final para revisão e envio manual nos dois modos.
3. Corrigir a repetição de palavras e frases no navegador. Reproduzir no Windows com o reconhecimento real e testar eventos sucessivos, resultados parciais sobrepostos e trechos finais. Cada trecho confirmado entra uma vez, preservando repetições realmente faladas. Usar o Parakeet que passou no teste manual como regressão para gravação, transcrição e cancelamento.

**Decisão em aberto.** O ditado da tela inicial está desabilitado. A captura menciona esse ponto sem confirmar a inclusão no escopo. Alinhar com o proprietário antes de adicioná-lo ao pedido para a Arena.

Primeira entrega: adicionar análise de **PNG e JPEG** com pergunta de texto, na tela inicial e em conversas existentes, usando um adaptador de uma rota já integrada. O servidor confere os bytes do anexo publicado pela C-3a, sua titularidade, os limites e a capacidade do par provedor/modelo efetivamente selecionado. A interface distingue arquivo salvo de arquivo enviado ao modelo. Em alvo ou formato incompatível, o usuário pode conservar o anexo e autorizar seguir sem aquela mídia.

O pacote operacional anterior na memória do projeto, `especificacoes/MM-I/MM-I_ARENA.zip`, detalha o recorte inicial. A conexão direta com a API oficial da OpenAI e o LiteLLM podem ser verificados sob o protocolo `openai-chat`. Os limites da primeira implementação são dois arquivos, 4 MiB por arquivo, 6 MiB somados, 1024 pixels por lado, 9 MiB no corpo codificado e uma transmissão de visão em andamento. A entrega integrada acima passa a reger o desenvolvimento e o momento da homologação.

## Suficiência e proveniência

Esta tabela resume o replanejamento do proprietário de 13/11 e suas entregas posteriores, confrontadas com `03`/`08`/`09`, sem inferir implementação por existência de uma SPEC. O detalhamento e as evidências externas ficam em `memoria-de-projeto/replanejamento-2026-11-13/` (F/H/C/E), `especificacoes/C-3a/` e nas entregas de cada microfatia. **Quem recebe apenas este repositório já consegue recuperar ordem, propósito, situação e próxima preparação.** Os pacotes externos continuam necessários para executar os critérios detalhados que ainda não foram consolidados em SPEC da próxima fatia; sua ausência não autoriza inventá-los.

Esta consolidação não cria aceite humano para P-B/C-2/M1–M8/MC1, não invalida entregas posteriores já autorizadas pelo proprietário e não autoriza implementar ou fazer merge de outra fatia.


---

## Onde está o histórico

Planejamento e fotografias de rodadas encerradas (saneamento arquitetural S0–S12, C-3a, C-2, MM-0, skill de mapa e as SPECs de execução consumidas) estão preservados, com ajustes nos destinos relativos dos links, em [`arquivo_morto/06_PROXIMAS_FASES_HISTORICO_2026-11_12.md`](arquivo_morto/06_PROXIMAS_FASES_HISTORICO_2026-11_12.md). As decisões e evidências lá registradas continuam válidas como histórico; o planejamento a executar é o deste arquivo.
