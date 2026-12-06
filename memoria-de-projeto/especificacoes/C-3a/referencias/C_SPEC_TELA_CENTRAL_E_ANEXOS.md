# C — SPEC da tela central, modalidade e anexos

13/11/2026 · base `6753cb6d015ce37d6b660a40200a12051a928d5b`. Substitui: nenhuma SPEC vigente sem aprovação; mudanças canônicas propostas em [G](G_DECISOES_E_FORMALIZACAO.md). **Candidata, sem implementação/homologação.**

**Revisão G1/G2 aprovada funcionalmente pelo proprietário:** G1 com condições de preservação/validação sintética; G2 substitui o recorte geral UTF-8/16 MiB por entrada/saída multimodal progressiva. Contratos, matriz e fontes em [H](H_SPEC_MULTIMODAL_E_CAPACIDADES.md). A revisão anterior foi preservada em `historico-pre-aprovacao-G1-G2/`. Aprovação de direção não autoriza implementar ou editar canônicos nesta rodada.

## 1. Objetivo e escopo

O usuário deve iniciar uma conversa Chat sem pasta ou uma conversa na pasta local escolhida, com mensagem, modo, permissão e modelo efetivos. Todos os controles apresentados como disponíveis produzem seu efeito real. Reusar componentes/serviços; modificar somente centro e integrações indispensáveis, incluindo proteção do seletor de pasta de conversa já criada e entrada do modal.

Não reconstruir workbench, Explorer, terminal, abas, login ou runtimes. Sem cloud/WSL/SSH/ambiente remoto; sem agentes personalizados, MCP, hooks, plugins ou E1. A referência visual é o centro do VS Code 1.146 fornecido em vídeo, confrontado com V01–V07; laterais continuam sob as referências/contratos atuais.

## 2. Vocabulário e decisões já fechadas

`Session` atual é o contêiner da lista lateral; `NestedChat` é um chat interno. A modalidade é da sessão e é herdada por todos os chats internos. Anexos pertencem à combinação sessão/chat; excluir sessão alcança seus chats, arquivar não remove seus dados. Não inventar um segundo sistema de conversas.

Decisões do proprietário: modalidade e pasta originais são imutáveis depois da criação; Chat não recebe raiz implícita; upload workspace vai a `uploads` do projeto e sobrevive à exclusão da conversa; Chat usa armazenamento privado da aplicação e limpa somente anexos exclusivos ao excluir; anexo não autoriza pasta de origem. Estas escolhas não são perguntas reabertas nesta SPEC.

## 3. Contexto autoritativo e compatibilidade

Contrato candidato, projetado pelo servidor a partir do catálogo:

```ts
type ContextoSessao =
  | { tipo: 'chat' }
  | { tipo: 'workspace'; workspaceRoot: string; runtimeRoot: string }
type NovaConversa = {
  creationId: string // idempotência; UUID, uma tentativa lógica
  contexto: { tipo:'chat' } | { tipo:'workspace'; path:string }
}
type SelecaoModelo = { tipo:'auto' }
  | { tipo:'explicita'; providerId:string; modelId:string }
```

`workspaceRoot` é a pasta escolhida/original canônica; `runtimeRoot` coincide nas novas conversas locais diretas. Em worktree legado, runtimeRoot é o diretório ativo gerenciado existente e workspaceRoot conserva a origem. Ambos ficam vinculados na criação/migração, sem troca posterior. Novas conversas desta entrega não criam worktree por default nem oferecem novo controle de isolamento.

O catálogo SQLite existente ganha modalidade explícita e campos nulos coerentes para Chat. A migração candidata remove a obrigação de `workspace_path NOT NULL` para Chat com CHECK de coerência, preservando IDs/metadata; DTO passa a representar ausência real por union/null, não `''`, `repoRoot`, `cwd`, diretório de uploads ou nome `workspace-local`. JSON de sessão e coluna persistida precisam coincidir; o catálogo é autoridade. Não usar `isQuickChat`, título, slug ou ausência de proveniência MC1 para inferir modalidade de segurança.

Legados com pasta já persistida continuam workspace na mesma pasta. Não converter `workspace-local` em Chat pelo rótulo: ele pode ter sido criado pelo fallback antigo para uma pasta real. Registros ambíguos/inconsistentes são diagnosticados, sem reatribuição automática ou nova concessão de acesso. Backups/migração/rollback em fixture seguem SPEC P. Proposta estrutural de modalidade está explícita para aprovação, não executada agora.

POST de criação resolve a pasta no servidor, confere diretório/realpath e registra o vínculo. PUT de sessão, change-workspace, novas abas/chats e requests de execução **não podem** convertê-lo. `/api/session/change-workspace` para sessão criada retorna 409 `session_context_immutable`, mesmo se chamado diretamente. UI oferece “Iniciar outra conversa nesta pasta”; o caminho da conversa atual não muda. Repetir a mesma raiz pode devolver estado atual como no-op, jamais relink.

Na landing ainda não criada, a seleção é rascunho e pode mudar; picker cancelado não grava contexto. Primeira criação confirmada fixa o vínculo; se o envio posterior falhar, retentar reutiliza a sessão criada. Mudar de contexto depois exige outro rascunho/ID, com aviso para preservar ou descartar a tentativa anterior. UUID substitui colisão por `Date.now` na identidade nova.

## 4. Execução Chat sem filesystem implícito

Evoluir o resolvedor atual para retornar modalidade discriminada; consumidores que exigem pasta devem pedir **contexto workspace**, não tratar ausência como erro a corrigir com uma raiz inventada. Nenhuma rota de tool pode tomar path/modelo/modo do payload como autoridade adicional.

Recomendação de integração: manter o canal de execução/run/eventos/cancelamento de Agir e seu provedor/loop existentes, com ramo Chat sem executores de disco/comando. Não criar segundo runtime usando uma API de conversa paralela só para contornar o resolvedor. Casa Conversa/vizinho/protocolos existentes continuam disponíveis como mecanismos de chamada, não nova autoridade de sessão.

Para Chat: não construir `criarExecutoresReais` ou `criarExecutorComando` com raiz vazia; anúncio de ferramentas de workspace é vazio e despacho recusa `ler/listar/buscar/criar/escrever/excluir/executar`, inclusive chamadas forjadas/retomadas e `Permitir tudo`. Não é suficiente omitir do anúncio. Uma referência textual como `C:\...` continua texto. O upload só dá acesso ao próprio anexo validado por identidade, sem ferramenta de listar sua pasta original.

O editor/terminal do Bairro 1 conserva capacidades humanas independentes; a IA de um Chat não herda o workspace global do Explorer ou um PTY aberto. Na conversa Chat, não montar FS/Git automaticamente usando `repoRoot`. Ação humana de escolher pasta a partir de sessão criada inicia nova conversa/rascunho, sem alterar a atual. Não reescrever o core do Explorer para implementar esta regra; adequar a fiação e as portas de contexto.

Histórico próprio, persistência e métricas M1/M2 continuam por identidade de sessão/chat. Os adaptadores de checkpoint/busca do chat que hoje exigem raiz precisam receber escopo de conversa separado do escopo de projeto, sem raiz falsa. M5 de projeto e MC1 entre chats de projeto permanecem indisponíveis em Chat nesta entrega, com motivo; nenhum consentimento é ampliado ou migrado por essa mudança. Preservar operações já suportadas em workspace e seus testes. A entrega Chat só fecha quando controles de memória exibidos nela forem funcionais ou honestamente indisponíveis; não deixar botões que falhem por falta de raiz.

Skills v1 já configuradas podem continuar sendo resolvidas pelo compositor no escopo de usuário quando sua seleção manual for suportada; `raizProjeto:null` não descobre skills de outra pasta. Isso não permite ler arquivos locais arbitrários, instalar skills ou antecipar extensibilidade. Todo acesso a preferências internas do aplicativo é distinto de tool de filesystem concedida à LLM.

## 5. Layout e controles

### 5.1 Composição

Centro com título curto em PT-BR, seletor **Chat / pasta**, identificação real de modelo/provedor quando pertinente, input com toolbar e estados. Adaptar V01/V04: host atual decide criação/contexto; composer existente decide texto/anexos/pickers. Não copiar o seletor “This Computer/Cloud/WSL” ou o harness Copilot fixo do original.

Reusar o textarea do ChatInput e sua medição de `scrollHeight`; faixa inicial 50–200 px vem do comportamento já existente, não é medida de fidelidade 1.146. Cresce até o limite disponível do centro, depois rola internamente; em janela pequena a altura máxima não ultrapassa área útil. Tokens de tema atuais, sem cores hardcoded; nenhum novo `position:fixed`. Comparação futura em viewport equivalente ao vídeo, 1872×1080, e em janela reduzida. Não declarar equivalência pixel a pixel antes dessa prova.

### 5.2 Estados e envio

`rascunho → criando → anexando → pronto-para-executar → executando → concluído/erro/cancelado`, com resultado de persistência separado. Bloqueio de duplo submit na fronteira; texto/anexos só deixam o draft depois de mensagem admitida e salva. Enter envia, Shift+Enter insere linha; IME/composição não dispara envio prematuro. Somente anexos pode ser mensagem válida quando houver pelo menos um anexo pronto e suportado.

Erro de criação/upload/modelo não apaga texto, não gera sucesso simulado e não troca alvo. Persistir sessão/mensagem antes da chamada ao provedor, respeitando o gate atual de publicação pré-efeito. Arquivo armazenado mas não suportado pelo alvo exige aviso e escolha explícita para enviar sem seu conteúdo; não impedir armazenamento nem omitir silenciosamente. Cancelar upload aborta seu stream; Parar execução usa protocolo atual, com confirmação e efeitos parciais, sem interromper terminal humano. Retorno tardio de picker/envio de outra geração não altera o draft atual.

### 5.3 Modelos, modos e permissões

- Usar `carregarEstado`/catálogo da Casa Provedores, exatamente como ChatInput; pares por `providerId` + `modelId`, não label/modelo isolado. Catálogo local atualiza ao abrir menu/voltar de Provedores, preservando foco e seleção explícita.
- Auto resolve o padrão pelo serviço P18 no início da execução. Explícita continua explícita: removido/desabilitado/sem credencial → erro com ação de abrir Provedores, sem fallback. Disponibilidade desconhecida não é “online”; não testar todos os provedores automaticamente ao abrir a tela.
- Workspace usa Perguntar/Planejar/Editar/Agente com IDs/contratos atuais. Nome visível `Agente` é preservado; não criar quinto modo “Agir” nem agente personalizado por interpretação do texto.
- Em Chat, oferecer Perguntar e Planejar para diálogo sem tools; Editar/Agente que dependem de workspace ficam indisponíveis com motivo e opção de iniciar outra conversa com pasta. Recomendação de default Chat: Perguntar. Nenhum preset supera a ausência de workspace.
- Reusar Manual/Permitir tudo e seus avisos quando aplicáveis; não persistir autonomia, modificar DELETE/Lixeira, inventar perfis personalizados ou linguagem de política E1. Interativo é status do fluxo atual; não adicionar Autopilot ou controle que não tenha contrato backend.

### 5.4 Pastas, perfil e capacidades não disponíveis

Menu oferece Chat, recentes reais e Escolher pasta. Reutilizar P09 e GET de recentes. Seleção é validada novamente antes da criação; pasta inexistente/inacessível mantém seleção anterior/Chat e mostra motivo, sem cair no repositório. Native picker nulo é cancelamento; erro de plataforma pode abrir fallback manual existente. Capturar/restaurar elemento acionador, setas/Enter/Escape e foco após diálogo do SO; testar Windows real, não presumir que jsdom valida o seletor nativo.

Botão de perfil/menu não apresenta `Agente Dev/dev@agents.local` como conta real. Entradas existentes Configurações e Provedores encaminham ao modal unificado. Perfil/Conta/Sair sem serviço não podem anunciar ação concluída: indisponíveis ou retiradas, com indicação de aplicativo local sem conta quando necessária. Não implementar login/perfis para preencher esse espaço.

Microfone só é ativo se o ditado já existente estiver disponível/validado na plataforma; caso contrário, indisponível com motivo. Não implementar a pauta futura de voz nem prometer que SpeechRecognition funciona offline. Toda affordance deve ter ação real ou estado desabilitado explícito.

## 6. Anexos: armazenamento e autoridade

### 6.1 Contrato e destinos

```ts
type Anexo = {
  attachmentId: string
  sessionId: string; chatId: string
  nome: string; tamanho?: number; mediaType: string
  sha256?: string // obrigatório com tamanho confirmado quando pronto
  armazenamento: 'workspace-copy' | 'workspace-reference' | 'chat-private'
  estado: 'recebendo' | 'pronto' | 'falhou' | 'limpeza-pendente'
}
```

Esse DTO é projeção de entrada; o contrato neutro de partes/artefatos em H é a base comum, sem criar tipos/stores concorrentes. Tamanho/hash só podem ficar ausentes durante recebimento/falha; anúncio pronto exige ambos verificados. Metadados/ownership no SQLite atual por porta municipal; blob no disco. Transcript guarda ID e metadata segura, não bytes/base64 nem caminho arbitrário que o cliente possa reutilizar como autorização. Reusar projeção P30 de forma aditiva; não duplicar conteúdo no localStorage/recovery/logs. O servidor valida associação sessão/chat, lifecycle e recurso em todo upload/download/leitura/uso na mensagem. ID opaco conhecido não autoriza outra conversa.

Workspace: `<workspaceRoot>/uploads/<uuid>-<nomeSeguro>`. A raiz é a pasta original escolhida; em worktree legado, não o diretório temporário gerenciado. Isso garante que excluir worktree/conversa não remova uploads do projeto. Preservar originais externos e arquivos já presentes; upload não cria permissão para alterá-los. Informar que os arquivos passam a integrar o projeto e podem aparecer no Git; não editar `.gitignore` automaticamente.

Chat: `getAppDir()/uploads/chats/<sessionId>/<chatId>/<attachmentId>/<nomeSeguro>`. Reutilizar a função real P08 e seu desvio de teste; não criar outra convenção `.agent-window`. Esse caminho é armazenamento interno, **nunca workspace, cwd de shell ou escopo de projeto**.

Quando o arquivo já está no workspace, usar referência apenas se vier de seleção explícita pelo Explorer/picker interno real e for resolvido no servidor dentro da raiz canônica. Browser File não prova caminho original; nome/tamanho/hash não bastam para inferir localização. Arquivo selecionado pelo diálogo genérico do navegador é cópia administrada, mesmo que o usuário saiba que veio da mesma pasta. Remover catálogo estático `workspaceFiles` do caminho funcional.

Referências de workspace não são imutáveis: guardar fingerprint/digest e revalidar ao usar; arquivo removido/alterado demanda atualização explícita, não leitura silenciosa de outro alvo. Links/junctions que desviem do destino permitido são recusados pelo adapter de anexos. Isso não muda a política D121 das ferramentas gerais; é a fronteira específica de armazenamento/referência pedida nesta tarefa.

### 6.2 Transporte e publicação completos

Recomendação: endpoint binário de upload no namespace da sessão/chat existente, sem instalar multipart/framework: POST `/api/sessions/:sid/chats/:cid/attachments`, stream de um arquivo com metadata validada/ID de tentativa, usando backpressure das APIs Node. GET por attachmentId consulta ownership; não aceitar download por `path` livre. Referências do workspace usam endpoint JSON no mesmo namespace, com caminho relativo validado, nunca string de arquivo externa do modelo.

O recorte geral de **16 MiB foi substituído**, não aprovado como limite de upload. O teto JSON legado de sessão não se aplica automaticamente aos blobs. Política local de tamanho/quota/reserva de disco/transferências é obrigatória, com valores justificados por ensaio antes da ativação; representar separadamente restrições da API, do modelo e da codificação. Stream bruto evita custo base64 no armazenamento; contar bytes efetivos e reservar espaço, sem confiar em Content-Length ou permitir tamanho infinito. Detalhe do cálculo/admissão em H §5.

Sanear nome para componente Windows: basename único, sem separadores, `..`, ADS/colon, nomes reservados, trailing dots/spaces ou caracteres inválidos. Não usar nome recebido na montagem de diretórios. Rejeitar nome inválido com mensagem; preservar nome original apenas como label escapado. Limites adicionais de componente vêm do filesystem/validador Windows e devem ser testados, não inventados como política de produto.

Criar stage exclusivo administrado no mesmo volume, conferir destino real, limite e hash, finalizar/fechar e somente então publicar o nome final. Publicação deve recusar EEXIST sem substituir: candidato usar link exclusivo de arquivo regular preparado → nome final e depois retirar apenas o stage próprio, pelas APIs do SO; se o volume não suportar essa primitiva, falhar claramente antes de anunciar upload pronto, sem fallback que exponha arquivo parcial/sobrescreva existente. Provar em NTFS Windows e documentar suporte residual a outros volumes; alternativa portátil precisa prova equivalente antes de substituição.

`uploads` preexistente como junction/symlink ou destino incoerente é erro, não redirecionamento aceito. Revalidar antes de publicar, preservando os limites TOCTOU D121: não prometer sandbox contra processo hostil da mesma conta. Nenhum arquivo parcial recebe estado pronto nem é enviado ao modelo. Com transferência abortada/disco cheio/permissão negada, limpar apenas stage comprovadamente próprio ou registrar limpeza pendente; nunca glob recursivo em `uploads` para “consertar”.

SQLite e arquivo são recursos distintos: intenção/lifecycle do anexo, digest e estado pronto precisam de recuperação idempotente pelo mesmo repositório, compatível com SPEC P. Queda após arquivo final e antes do commit não implica novo upload em retry; reconciliar por tentativa/ID e bytes. Serializar publicação por destino e permitir que outras sessões continuem; primeira entrega pode transferir sequencialmente no lote para limitar IO sem escolher fila global paralela nova.

### 6.3 Consumo real pelo modelo e formatos universais

Aceitar e armazenar arquivos de qualquer formato, sem whitelist arbitrária de extensões: texto, documentos, imagens, áudio, vídeo, compactados, executáveis, binários e desconhecidos, observados limites/integridade/segurança/disco. Não executar, extrair ou interpretar automaticamente. Ausência de codec para IA não é motivo para recusar o armazenamento como bytes inertes.

O backend transmite somente anexo pronto/referência revalidada por codec e capacidade efetivos do par modelo/endpoint, como **dado da mensagem**, nunca instrução de sistema, grant ou tool definition. Capability profile distingue input/output, representações e restrições; o modelo receber apenas o nome não conta como envio do conteúdo. Sem suporte ou orçamento, conservar o arquivo e explicar limitação; não truncar, converter, trocar modelo/serviço ou usar tool genérica de filesystem no Chat para contornar. Enviar texto sem o anexo exige escolha explícita. Contratos neutros de partes/artefatos e adapters estão em H.

Bytes não são gravados no transcript como resultado transitório duplicado. O arquivo administrado permanece no destino aprovado; conteúdo enviado à chamada é transitório. A nova decisão de armazenamento explícito de upload é exceção estreita a D188, formalizada em G; não autoriza persistir shell/saídas ou anexos não enviados.

### 6.4 Respostas e artefatos multimodais

Aceitar partes de texto/imagem/áudio/vídeo/arquivo conforme o adapter e a API efetivos, inclusive resposta válida sem texto. Normalizar eventos, materializar bytes no storage e apresentar imagem/player/arquivo com ações reais Abrir/Salvar. Histórico referencia artefatos locais com origem, run/parte, modalidade, digest, estado e falhas; URL temporária não é persistência durável. Mídia sem codec de preview conserva download e motivo, sem conversão forçada a texto.

Gerados gerenciados ficam por padrão proposto em `getAppDir()/artifacts/<sessao>/<chat>/...`, mesmo em sessão workspace; cópia explicitamente salva no projeto pertence ao usuário e sobrevive à exclusão. Gerenciados permanecem enquanto a conversa existir/arquivada; excluir limpa somente exclusivos, respeitando referências e o mesmo lifecycle. Nunca apagar originais, uploads do projeto ou cópias salvas pelo usuário. H §§6–7 define SSRF/URLs, preview passivo, jobs, cancelamento e retenção. Implementação por subentregas, sem obrigar todos os adapters antes de concluir centro/Configurações.

### 6.5 Envio inicial, cancelamento e ciclo de vida

Antes do primeiro submit, `File` e texto ficam no draft do browser, rotulados como ainda não enviados. Ao enviar, criar sessão idempotente com contexto fixo, transferir/anexar, persistir mensagem com handles prontos e só então chamar modelo. Arquivos selecionados mas nunca enviados não têm garantia de sobreviver ao fechamento do browser; avisar se o usuário descartar o draft. Não criar um workspace para armazenar esses arquivos.

Se o segundo upload falhar depois de um arquivo de workspace já finalizado, o primeiro **permanece** no projeto e é mostrado como salvo sem mensagem enviada. Retentar reutiliza o ID; cancelar não apaga arquivo final do projeto. Limpar só parciais próprios. Em Chat, upload final pertence à conversa criada e permanece enquanto ela existir, ainda que a mensagem falhe; descarte explícito da conversa usa o lifecycle de exclusão.

Arquivar nunca limpa anexos. Excluir Chat remove anexos privados exclusivos depois de conferir ownership/referências, com limpeza retomável e resultado honesto. Reusar a política/adapter de Lixeira existente como recomendação para arquivos privados finais, sem criar opção de exclusão permanente; deixar claro que sair da aplicação não apaga a cópia que pode permanecer na Lixeira do SO. Stages próprios não publicados têm tratamento de temporário separado. Não adicionar perfil de exclusão permanente por causa de item futuro do menu.

Primeira entrega não faz deduplicação global ou compartilhamento automático de blob entre conversas. Se múltiplas referências legítimas existirem, consultar ledger e remover blob apenas quando não houver referências vivas. Recuperação/cópia de conversa é operação humana do servidor: materializar cópias privadas independentes ou referências legitimamente registradas antes de concluir; não transferir ownership só porque `attachmentId` apareceu em snapshot local. Workspace-copy/reference permanece no projeto em qualquer caso. Exclusão de chat interno limpa somente seus anexos exclusivos; exclusão de sessão percorre seus chats sob o mesmo plano, sem atingir outra sessão.

## 7. Portas, persistência e fiação mínima

| Dono atual | Evolução candidata |
|---|---|
| Domain/types/session state | Union de modalidade, draft inicial e estado de envio; compatibilidade legada explícita |
| Prefeitura/session-persistence | Criação/CAS/contexto imutável, armazenamento/ownership de anexos, resolução de escopo Chat versus projeto, endpoints atuais ampliados |
| Casa Agir/Conversa | Mesmo loop/provedores/SSE/cancelamento; executor de workspace ausente e bloqueio real em Chat; nenhum runtime novo |
| Provedores | Catálogo/seleção exata atuais; nenhuma duplicação de arquivo/configuração |
| SessionLanding/ChatInput | Extrair/reusar peças do composer por contrato; host cria sessão e confirma transições, não faz regra de autorização |
| App/shell | Wiring aditivo, picker/contexto, foco/entrada de Config; não concentrar repositório/upload/merge no App |
| Bairro 1 | Recebe presença/ausência de workspace pela porta existente; continua editor humano independente de IA |

Não precisa implementar a identidade/persistência genérica da E1 para isso. São contratos específicos de sessão/anexos e capacidades nativas existentes. Não importar a SPEC E1 pendente como autorização para migrar Personalizações ou implementar novas categorias.

## 8. Critérios verificáveis

| ID | Cenário e resultado exigido na implementação futura |
|---|---|
| C-T01 | Criar Chat com cwd/última pasta configurados: registro sem raiz e sem chamadas de FS/Git/shell; mensagem/restore funcionam. |
| C-T02 | POST/PUT/change-workspace forjados, chat interno novo e retomada não mudam modalidade/raiz; pasta diferente exige novo ID. |
| C-T03 | Legados preservam pasta/worktree/origens/consentimentos; rótulo workspace-local não vira Chat. |
| C-T04 | Chat com tool call forjada e Permitir tudo: anúncio vazio de tools de workspace e executor spy com zero chamadas. Caminho textual não é lido. |
| C-T05 | Recentes reais, inacessível/inexistente, picker nulo, erro nativo e retorno atrasado: estado/foco preservados, sem fallback repoRoot. |
| C-T06 | Texto cresce/recolhe até limite, rolagem interna, Enter/Shift+Enter/IME e janela pequena; falha/duplo submit não perde draft nem duplica sessão. |
| C-T07 | Par provider/model chega exato ao primeiro run; Auto distinto; remoção/desabilitação não escolhe substituto. Catálogo sem redes/credenciais não inventa disponibilidade. |
| C-T08 | Modos/permissões existentes funcionam em workspace; Chat não amplia capacidades; estado Interativo não sugere Autopilot. Parar preserva semântica atual. |
| C-T09 | Upload workspace com colisão, Unicode, nome reservado/traversal/ADS, link/junction, limite, cancelamento e disco cheio: nenhum overwrite/escape/arquivo parcial pronto. |
| C-T10 | Excluir conversa/worktree não remove upload final em workspaceRoot; referência existente não gera cópia desnecessária e não é apagada. |
| C-T11 | Chat privado: reabrir mantém conteúdo; arquivo não limpa; excluir limpa apenas o que é exclusivo, com falha de Lixeira e retry visíveis. Outro chat não lê handle alheio. |
| C-T12 | Qualquer formato é armazenado sem execução/extração; conteúdo só é transmitido com codec/capacidade efetivos. Falta de suporte limita interpretação, não recepção. Orçamento/limites têm mensagem honesta, sem omissão ou substituição de alvo. |
| C-T13 | Interrupção em cada etapa arquivo/metadata/mensagem, resposta perdida e retry não duplicam upload/cópia; parciais próprios são distinguíveis de dados do projeto. |
| C-T14 | Recuperação de conversa/anexo não concede acesso ao original externo, pasta de origem ou projeto diferente; compartilhamento conhecido impede remoção prematura. |
| C-T15 | Modal/menus: teclado, foco, labels, disabled/erro/loading e restauração; identidade fictícia/ações de conta não anunciam sucesso. |
| C-T16 | Persistência P-T, memória própria, M/MC1 em workspace, editor, Explorer e terminal humano sem regressão; dados privados nunca entram em fixtures. |
| C-T17 | Resposta somente de mídia não vira erro de texto vazio; partes/players/arquivos e Abrir/Salvar funcionam; reabertura offline preserva resultados prontos. |
| C-T18 | Artefato gerenciado exclusivo é limpo ao excluir, arquivar preserva, cópia salva no projeto/referência compartilhada permanece; URL/HTML/codec não confiável não executa ou vaza credenciais. |

Testes unitários de política e integração por endpoints com executores espiados; falhas de stream/publicação/CAS em fixtures. Comparação visual do centro com frames fornecidos em viewport equivalente, sem medir outras regiões como novo escopo. Homologação manual Windows: início Chat/pasta, recentes/cancelamento/foco, teclado/altura, modelo explícito/Auto, upload/reabrir/arquivar/excluir e preservação do original/projeto. Código verde não equivale a aceite humano.

## 9. Dependências e parada

SPEC P estabilizada antes de ativar novos fluxos. Modalidade/contexto seguro, contratos neutros e ledger/lifecycle precedem armazenamento universal. G1/G2 já têm aprovação de direção; não são perguntas pendentes. Adapters multimodais são progressivos e não bloqueiam simultaneamente a conclusão do centro ou Configurações; cada controle anuncia apenas suporte comprovado. Modal segue a prioridade do proprietário. Quebrar o trabalho conforme F/H, com homologação por entrega. **Aguardar autorização de implementação; não executar agora.**
