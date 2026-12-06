from pathlib import Path
import json, hashlib, shutil, re, subprocess, zipfile

ROOT=Path('C:/Users/Usuario/Desktop/arena')
REPO=ROOT/'agente_window'
PACK=ROOT/'memoria-de-projeto/especificacoes/C-3a'
PACK.mkdir(parents=True,exist_ok=True)
BASE='3a78ca0500236752393ab822c72b03017b6cef11'
def put(name,text):
    p=PACK/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(text.strip()+'\n',encoding='utf-8')
def js(name,obj): put(name,json.dumps(obj,ensure_ascii=False,indent=2))

put('00_LEIA_PRIMEIRO.md',r'''
# C-3a — pacote de especificação para a Arena

Preparado em 18/11/2026. **Especificação candidata à execução, não implementação nem homologação.** O proprietário autorizou preparar este pacote. A Arena começa a implementação somente quando ele a autorizar. Não iniciar C-3b, U-1, MM-I ou MM-O por consequência.

Base examinada: `3a78ca0500236752393ab822c72b03017b6cef11`, branch `0f2e5de2-agente-window`. A C-2 está tecnicamente encerrada; este pacote não atribui aceite humano ausente. P-A/P-B/P-C e C-1 são infraestrutura a preservar. MM-0 fornece contratos, não upload. M1–M8/MC1 e memória operacional continuam separados.

## Ordem de leitura

1. No checkout atual: `AGENTS.md`, canônicos 01 → 02 → 03, depois 04/05/06/08/09 pertinentes. São nove canônicos; não criar um décimo.
2. [SPEC](01_SPEC_C_3A.md), [contratos](02_CONTRATOS_E_ESTADOS.md), [mapa com evidências](03_MAPA_E_EVIDENCIAS.md).
3. [matriz de aceite](04_MATRIZ_DE_ACEITE.md), [validação Debian/Windows](05_VALIDACAO_DEBIAN_WINDOWS.md), [execução e autorrevisão](06_EXECUCAO_E_AUTORREVISAO.md).
4. [roteiro e entrega](07_ROTEIRO_E_ENTREGA.md), [fronteira com C-3b](08_FRONTEIRA_C3B.md), [fontes](REFERENCIAS.md).

Entregar somente C-3a: receber bytes reais de qualquer formato, guardar com segurança, vincular à conversa e reabrir offline. **Armazenado não significa compreendido pelo modelo.** Nenhum player, geração, OCR, extração ou novo codec de provedor é obrigatório aqui.

As decisões G1/G2 vigentes já substituem a antiga restrição UTF-8/16 MiB. Não usar o arquivo morto como norma. Este pacote detalha essa direção; não autoriza alterar segurança, arquitetura ou escopo aprovado. Divergência nova material deve ser registrada antes da implementação afetada; escolhas técnicas internas e correções no escopo são autônomas.

Os scripts desta pasta são instrumentos de validação **futura**, não testes implementados do produto. Na preparação, só sua sintaxe e recusa de implementação ausente são verificáveis. Logs verdes da implementação ainda precisam ser produzidos pela Arena. `MANIFESTO.json` permite conferir a transferência do pacote.

Pare na entrega para homologação humana. Não faça merge nem declare aceite; commit/push somente no ref expressamente autorizado pelo proprietário. Não use dados reais nem encerre o servidor do usuário na 5174.
''')

put('01_SPEC_C_3A.md',r'''
# SPEC C-3a — recepção e persistência universal de anexos

## Resultado observável e limites

Na landing e na conversa existente, o usuário escolhe arquivos reais, vê o que será transferido, confirma o envio, acompanha progresso/erro e encontra os mesmos bytes ao reabrir offline. Funciona em Chat sem pasta e em conversa de workspace. Arquivos já pertencentes ao projeto podem ser referenciados por seleção interna explícita. Não se cria workspace para acomodar Chat.

Esta fatia não promete que a IA leia imagem, PDF, áudio, vídeo ou formato binário; isso depende de codecs e capacidade efetiva, implementados progressivamente em MM-I. Não implementa geração MM-O, players C-3b, configuração unificada U-1, novas permissões, extração automática, nuvem, deduplicação global ou runtime externo. Ações mínimas baixar/consultar estado do upload são necessárias para provar integridade, sem antecipar renderização multimodal.

## Requisitos normativos

**R01 — seleção real e rascunho.** Reutilizar chips, remoção, diálogo, teclado e drop do composer existente; habilitar o `+` da landing somente com o fluxo real. `File` é transitório, mantido por dono próprio do draft, com texto e seleção estável ao abrir Provedores, fechar menus ou retentar. Nome/id não substituem bytes. Remover `workspaceFiles` demonstrativo do fluxo funcional. Não transformar caminho digitado em leitura de arquivo. Mostrar “ainda não enviado”. Antes de descartar arquivos não enviados, avisar; fechamento abrupto pode perder o File do browser e deve ser informado. Nunca serializar File/base64 em localStorage.

**R02 — contexto e primeiro envio.** Fixar modalidade/raiz antes da transferência, pela criação idempotente C-2. Criar sessão confirmada, admitir upload, receber/publicar, persistir mensagem com referências prontas e só então considerar chamada de IA. Anexo sem texto é entrada válida; título seguro deriva do nome do primeiro arquivo, sem texto sintético enviado ao modelo. Duplo clique, troca de contexto e resposta atrasada não mudam o dono. Conversas existentes seguem a mesma preparação assíncrona, não o contrato `onSend: void` que apaga imediatamente o draft.

**R03 — armazenamento.** Workspace: `<workspaceRoot original>/uploads/<uuid>-<nomeSeguro>`, nunca worktree temporário. Informar que integra o projeto e pode aparecer no Git; não alterar `.gitignore`. Chat: `getAppDir()/uploads/chats/<sid>/<cid>/<artifactId>/<nomeSeguro>`, nunca cwd/workspace. Criar diretórios somente após ação de envio, sem copiar originais externos desnecessariamente. Originais selecionados pelo browser são sempre cópias. Referência interna explícita no Explorer exige resolução e fingerprint no servidor dentro da raiz real.

**R04 — uma fonte de contratos e ownership.** Reutilizar `ArtefatoMultimodal`/partes MM-0 e a projeção P30. DTO pronto exige bytes contados e SHA-256 calculado no servidor. Locator físico, transferências e vínculo artefato→sessão/chat ficam no mesmo SQLite por porta própria; blobs ficam no disco. Migração somente aditiva, preservando FKs, tabelas legadas, journal, revisões, ACKs e tombstones. Não criar banco/store/runtime concorrente ou importar privados de outra Casa. O App apenas conecta portas.

**R05 — transferência limitada e passiva.** Stream binário com backpressure, cancelamento e contagem efetiva; não carregar todo o arquivo em Buffer/JSON/base64. Não confiar em Content-Length ou MIME. Qualquer formato é armazenável sem execução, descompactação ou navegação ativa. Definir política local finita de bytes por transferência, quota, reserva de disco, concorrência e prazo de abandono. Valores são escolhas técnicas justificadas por ensaio da Arena, registrados na entrega antes de habilitar a UI; não restaurar limite geral de 16 MiB nem inventar suporte do provedor. Política ausente/inválida bloqueia admissão explicitamente. Limite de JSON é separado do limite binário.

**R06 — publicação e recuperação.** Staging exclusivo no mesmo volume, reservado para a tentativa; contar/hash durante stream, verificar arquivo completo, gravar intenção durável antes de publicação, publicar sem substituir destino e finalizar ledger em transação curta. Nenhum “pronto” antes de bytes íntegros e registro consultável. Há reconciliação após crash nos pontos descritos em 02. Usar a fila de sessão existente nos trechos críticos de admissão/finalização/exclusão; stream fora de transação SQLite e sem bloquear a fila durante a transferência. Revalidar lifecycle antes de publicar. Nenhum `VITEST` bypass. Não transplantar o rename que substitui JSONL para arquivos do usuário.

**R07 — idempotência e conflitos.** `uploadId`/identidade de tentativa estável por dono. Retry de resposta perdida retorna o mesmo artefato/recibo, sem segundo arquivo. Mesmo ID com metadados ou conteúdo incompatíveis retorna conflito. Reenvio completo de stream interrompido é suficiente; retomada por offsets não é exigida. A mensagem continua usando `expectedRevision`/`mutationId` P-A: upload pronto não equivale a ACK da mensagem, nem atualiza sua revisão por efeito colateral. Resolver CAS não substitui silenciosamente conversa ou artefato.

**R08 — fronteira de segurança.** Endpoints herdam bind local, Host/Origin e proteção de chamadas do servidor existente, sem exceção de upload/download. Validar ownership/session/chat/lifecycle e tipos em toda operação; ID opaco não concede acesso cruzado. Nome Unicode normal é aceito; traversal, absoluto, ADS, reservados Windows, separadores, controles e finais ambíguos são recusados com erro claro. Verificar pais, links/junctions e raiz canônica; impedir escape e recusar referência não comprovada. Download por ID, nunca por path livre. Sem executar HTML/SVG/JS/documentos; `attachment`, `nosniff`, cache privado sem reutilização indevida. Os limites de filesystem/TOCTOU D121 devem ser declarados; não alegar sandbox contra processo hostil do mesmo usuário.

**R09 — persistência e leitura.** Transcript/recovery/histórico preservam ID e metadados seguros aditivos; nunca bytes, paths físicos, tokens ou URLs temporárias como fonte durável. Anexo legado só com nome/id é exibido como legado sem bytes verificáveis; não inventar arquivo nem realizar busca pelo nome. Reabertura valida dono e disponibilidade; arquivo ausente/corrompido/alterado ganha estado honesto sem impedir conversas sadias. Referência de projeto modificada exige atualização explícita antes de usar, preservando o registro antigo.

**R10 — envio ao modelo.** Nome textual de arquivo não prova interpretação. Sem codec e capacidade demonstrados, anexar/guardar continua possível, mas o item aparece “armazenado; não enviado ao modelo”. Havendo texto, bloquear a chamada até opção explícita de continuar sem aquele conteúdo; então enviar só o texto, registrando os itens excluídos. Anexo sem texto pode ser guardado como mensagem sem disparar run fictício. Nunca enviar bytes por fallback, trocar provedor/modelo ou conceder tools ao Chat. Reutilizar avaliador MM-0; suporte desconhecido não é disponível. Preparar a porta para MM-I sem implementar novo adapter.

**R11 — falha parcial e cancelamento.** Se um segundo upload falhar, o primeiro pronto permanece com identidade estável, visível como salvo sem mensagem; o draft e os pendentes continuam recuperáveis enquanto o browser existir. Retry não duplica o pronto. Cancelar limpa somente parciais próprios, não upload final do projeto. Ready privado pertence ao chat criado, mesmo se mensagem falha; permitir reencontrá-lo após F5 como salvo ainda sem mensagem. Falha do modelo após ACK não desfaz mensagem/arquivo. Nunca afirmar que arquivo chegou ao modelo quando só chegou ao armazenamento.

**R12 — ciclo de vida.** Arquivar preserva tudo. Excluir sessão/chat limpa somente blobs privados finais exclusivos pela Lixeira existente e plano durável retomável; falha não anuncia exclusão concluída. Registrar plano antes de apagar catálogo/FKs que provam ownership. Uploads/referências do projeto e originais externos sobrevivem à exclusão de conversa/worktree. Stream concorrente não publica após tombstone. Múltiplos vínculos legítimos impedem remoção prematura. Não oferecer exclusão permanente nem limpar Lixeira do SO. Stages abandonados têm limpeza própria, limitada à área/identidades do journal.

**R13 — cópia/recuperação.** Snapshot local com IDs não é autorização para reatribuir anexos. Antes do ACK da cópia, servidor materializa arquivos privados independentes ou referência de projeto legitimamente validada, com tentativa idempotente e prova do contexto origem/destino. Fonte excluída/ausente exige estado indisponível e ação explícita de reenviar arquivo/continuar sem ele; não ressuscitar origem nem declarar recuperação completa. Texto recuperado segue P-A/P-C; não bloquear toda a recuperação textual por um anexo indisponível. Não usar grants M/MC1 para autorizar blobs.

**R14 — entrega e regressão.** Matriz T01–T36 e jornadas E01–E10 devem ter provas executáveis, incluindo bytes reais, endpoints reais, morte de processo e testes negativos. Linux verde não é prova Windows. A entrega traz comparação nominal baseline/current no mesmo ambiente, tipos/build/lint e capturas nos temas/viewport C-2. Não aumentar responsabilidade de `App.tsx`; apresentar delta e donos extraídos. Parar para homologação; nenhuma fase seguinte automática.

## Aceite e decisões técnicas

Uma etapa só passa quando sua prova da matriz passa no caminho real. Mock de I/O é útil para falhas determinísticas, mas não substitui integração de disco/SQLite/HTTP e processo novo. Lixeira é testada por adapter seguro em fixture; Windows real é gate separado. Nenhum total histórico de testes serve como baseline atual.

A Arena escolhe nomes internos, layout aditivo de tabelas, primitiva de publicação suportada, valores medidos da política e extrações mínimas por D140, documentando justificativas. Não precisa devolver essas escolhas rotineiras ao dono. Mudança de destino de armazenamento, permissão, perda de compatibilidade, transferência automática ao modelo ou retenção distinta é mudança de produto e não está autorizada por esta SPEC.
''')

put('02_CONTRATOS_E_ESTADOS.md',r'''
# Contratos operacionais propostos

Requisitos normativos; nomes internos podem melhorar sem mudar semântica. Tipos neutros continuam no barrel `domain/multimodal`. DTO de transporte é projeção, não segunda definição de artefato.

## Portas e endpoints

Namespace `S=/api/sessions/:sid/chats/:cid`; códigos de erro estruturados `{code, message, retryable, uploadId?, artifactId?}` sem path privado/stack/segredo.

| Operação | Contrato mínimo |
|---|---|
| POST `S/attachments/uploads` | JSON pequeno `{uploadId, name, declaredBytes?, mime?}`. Dono derivado da URL + catálogo validado; IDs/metadados validados. Admite reserva limitada. 201 nova / 200 replay igual. Retorna tentativa/estado e política aplicável; nada pronto ainda. |
| PUT `S/attachments/uploads/:uploadId/content` | Corpo binário bruto, stream contado. O nome não viaja em path. Uma transmissão ativa por tentativa; rejeitar concorrente. Fechamento completo valida e publica; 201/200 com artefato pronto e recibo estável. Truncamento/limite/hash divergente jamais 2xx pronto. |
| GET `S/attachments/uploads/:uploadId` | Estado/recibo para ACK perdido e retomada; resposta não expõe locator. Tentativa parcial é reiniciável inteira; não exigir ranges. |
| DELETE `S/attachments/uploads/:uploadId` | Cancelamento idempotente da transferência/stage próprio. Se pronto, retornar estado pronto sem apagar upload final. |
| POST `S/attachments/references` | `{referenceId, relativePath}` a partir de seleção explícita Explorer interno; servidor resolve raiz/fingerprint e registra. Caminho externo, link de escape e dono diferente recusados. Não aceitar `File.name` como prova. |
| GET `S/attachments` | Lista somente do dono, inclusive prontos ainda sem mensagem e falhas úteis, com estados seguros; viabiliza F5 após falha parcial. |
| GET `S/attachments/:artifactId` | Metadados/estado por dono. `?download=1` devolve bytes por locator validado com Content-Disposition seguro; variante de rota pode ser separada, mantendo as mesmas guardas. |
| persistência de mensagem existente | Continua protocolo P-A, incluindo CAS/ACK. Aceita partes/referências aditivas; resolve todos IDs no servidor, recusa item não pronto/escopo alheio. Não aceita DTO pronto forjado pelo cliente. |
| POST `S/attachments/recovery/prepare` | Após gesto humano da recuperação, valida destino e origem/revisão/contexto e retorna plano opaco curto de cópia. Não lê um path entregue pelo snapshot. |
| POST `S/attachments/recovery/confirm` | `{recoveryId, token}` ligado a origem, destino, tentativa e conjunto de itens. Revalida lifecycle, materializa cópias privadas independentes e retorna mapa oldId→newId + indisponíveis. Token não amplia permissão fora deste plano. Retry consulta recibo mesmo após consumo, sem duplicar. |

Preparar recuperação só quando a sessão de origem existe e pertence ao contexto permitido pela recuperação atual do produto; negar projeto diferente. Se origem já excluída, não emitir token de leitura: texto pode ser recuperado e anexos recebem indisponibilidade até reenvio humano explícito. Não é compartilhamento genérico entre chats. Plano expirado é refeito por gesto/estado existente, nunca por conteúdo do modelo. Não registrar tokens em transcript/logs. Toda operação integra a mesma proteção HTTP já existente; isolar handlers não remove as guardas do plugin.

## Identidades, estado e dados

`uploadId` é opaco, limitado, único por `(sid,cid,uploadId)` e imutavelmente associado ao pedido. `artifactId` é opaco gerado no servidor; um mesmo replay retorna o mesmo ID. `mutationId` pertence à publicação da mensagem, não ao upload. `expectedRevision` é a revisão da conversa/sessão segundo P-A, não relógio de disco. Upload pronto não altera a revisão da conversa; enviar mensagem passa por CAS normal.

Ledger interno mínimo: dono/contexto original, artefato, papel MM-0, modo `copy|reference`, locator validado, fingerprint, bytes/hash, metadados seguros, tentativa e estado, etapa da publicação, reserva, data/expiração, vínculo(s) de mensagem e estado de limpeza. Store privado e referências compartilham porta, não obrigação de bytes idênticos. Não fazer cascades que eliminem evidência antes da limpeza. Relógio ajuda expiração, não substitui identidade/revisão/hash.

Estados internos: `admitido → recebendo → preparado → publicado → pronto`; `falhou|cancelado` com diagnóstico/limpeza; `cleanup_pending` na exclusão. Projeção pública usa estados já previstos no contrato MM-0, adicionando estado da transferência em DTO separado; não inventar enum incompatível nem declarar `pronto` durante `publicado` sem catálogo. UI distingue selecionado, transferindo, salvo sem mensagem, anexado à mensagem, não enviado ao modelo e indisponível. Mensagem pronta resolve referência à fotografia verificada do artefato; referência mutável exige revalidação no uso.

## Publicação, concorrência e crash

1. Sob a fila existente, conferir dono, contexto, tombstone, ID e reservar quota/disco; salvar tentativa. Liberar fila.
2. Receber stream em stage exclusivo próprio **no volume do destino**; aplicar backpressure, contagem incremental e cancelamento. Fechar/sincronizar segundo capacidades do SO. Nunca transação SQLite aberta durante stream.
3. Reentrar na fila; revalidar lifecycle, quota, pais/destino, bytes/hash e gravar intenção durável de publicação. Nome final já determinado; não retarget após colisão silenciosa.
4. Publicar com visibilidade de conteúdo completo e sem sobrescrever destino existente. Estudar `link(stage,final)` no mesmo volume com semântica comprovada, ou solução equivalente testada. Volume sem primitiva adequada retorna erro de capacidade de storage, sem fallback para rename que substitui nem copy parcial visível como pronto. Arquivo estrangeiro que apareceu no destino nunca é removido por compensação.
5. Transação curta finaliza metadados/estado/recibo e libera reserva; stage remanescente tem limpeza própria. ACK pronto só após sucesso. Vínculo e ACK da mensagem são etapa posterior P-A, em transação/protocolo do dono atual.

| Interrupção | Reconciliação exigida em processo novo |
|---|---|
| Antes de stage ou com stream incompleto | Não anunciar pronto; cancelar/expirar tentativa, limpar só parcial próprio e liberar reserva. |
| Stage completo sem intenção durável | Não adivinhar ownership por nome. Limpeza/retentativa pelo registro de tentativa; nenhum arquivo pronto órfão invisível. |
| Intenção preparada, destino ausente | Verificar stage/hash/ownership/tombstone e publicar/finalizar de maneira idempotente. |
| Destino já publicado, commit/ACK ausente | Conferir identidade/hash de destino com intenção; finalizar mesmo artefato sem copiar de novo. |
| Stage ausente/corrompido e destino íntegro da intenção | Finalizar pelo destino comprovado; stage ausente sozinho não prova fracasso. |
| Destino divergente ou dono excluído | Não sobrescrever/remover bytes alheios nem enviar ao modelo; diagnóstico durável/limpeza segura. |
| Mensagem falhou após arquivo pronto | Reencontrar salvo sem mensagem; retry da mesma tentativa reutiliza artefato e CAS da mensagem. |

Esse protocolo de anexos se integra à mesma infraestrutura, mas não afirma que transação SQLite torna filesystem atômico. Registrar journal/reserva no SQLite existente e reconciliar explicitamente. Não duplicar o journal P-B para transcripts nem alterar os ACKs legados. Falhas de energia absoluta, flush de diretório e filesystem não suportado têm garantia distinta de SIGKILL; evidenciar o que foi efetivamente testado.

## Política mensurada e erros

Configuração local validada define `maxUploadBytes`, quota privada/projeto aplicável, reserva mínima livre, concorrência e abandono. Exigir valores inteiros finitos, teste das bordas e ensaio com pelo menos um binário de 64 MiB numa política de teste que o permita — 64 MiB é fixture positiva, não teto de produto. Admissão considera espaço livre menos reserva e transferências admitidas; atualizar contagem durante stream para tamanho desconhecido/mentiroso e também impor limite absoluto. Quota/reservas duráveis sobrevivem reinício e são reconciliadas. Falha de medição/política é recusa honesta, não ilimitado. Memória cresce com buffers limitados, não com o arquivo inteiro; registrar RSS de ensaio comparativo.

HTTP: 400 nome/DTO inválido; 403 dono/contexto não permitido; 404 artefato ausente sem enumerar donos; 409 identidade divergente, referência mudou ou artefato ainda não pronto; 410 dono excluído conforme P-C; 413 bytes/quota excedidos; 507 espaço insuficiente quando reconhecido; 503 catálogo/política/storage indisponível; 500 falha inesperada sem vazamento. Transferência abortada usa diagnóstico consultável; não precisa resposta a socket já fechado. Estabilizar codes em testes e UI. Falhas individuais não viram lista vazia nem impedem carregar outras conversas.

## Lixeira e recuperação

Plano durável de exclusão enumera privados exclusivos antes de cascade; serializa com publicação. Não usar o caminho do DTO. Reutilizar `moverParaLixeira` através de porta/adapter compartilhado correto (extração mínima se necessário), não import privado de Agir. Falha deixa limpeza pendente retomável e bytes preservados; conclusão só depois do plano completo. Não usar exclusão permanente de arquivo final como fallback. Stages nunca publicados são temporários próprios e podem ser descartados após prova de identidade.

Regras de referência impedem apagar arquivo com vínculo vivo; primeira versão sem dedup global. Copiar para novo Chat privado materializa bytes independentes; workspace continua arquivo do projeto e não é apagado pela cópia. Vínculo só pode ser criado pelo serviço validado, nunca porque o browser forneceu `artifactId`. Reconciliação de recuperação também trata cópia pronta/ACK perdido sem duplicar e preserva a separação de tombstones.
''')

sources={
'src/types.ts':['export interface Attachment','attachments?:'],
'src/components/ChatInput.tsx':['createLocalAttachment','workspaceFiles','const handleSubmit'],
'src/App.tsx':['const handleSend','Arquivos anexados:'],
'src/domain/projecaoTranscript.ts':['projetarMensagemPersistida','attachments:'],
'src/domain/primeiroEnvio.ts':['publicar:'],
'src/hooks/useLandingSubmission.ts':['export function'],
'src/domain/multimodal/contrato.ts':['export type ArtefatoMultimodal','artifactId:'],
'src/server/session-persistence/index.ts':['function withSessionPersistenceQueue','async function saveSession'],
'src/server/session-persistence/database.ts':['function getDatabase'],
'src/server/session-persistence/paths.ts':['function getAppDir'],
'src/server/session-persistence/deletions.ts':['function executarLimpezaDelecao'],
'src/bairros/2-inteligencia/casas/agir/server/lixeira.ts':['function moverParaLixeira'],
}
inventory=[]
for rel,terms in sources.items():
 p=REPO/'platform/apps/workbench-v2'/rel
 raw=p.read_bytes();lines=raw.decode('utf-8-sig').splitlines()
 hits=[{'term':t,'lines':[i+1 for i,l in enumerate(lines) if t in l]} for t in terms]
 inventory.append({'path':p.relative_to(REPO).as_posix(),'sha256':hashlib.sha256(raw).hexdigest(),'anchors':hits})
js('BASE_CODIGO.json',{'date':'2026-11-18','commit':BASE,'branch':'0f2e5de2-agente-window','files':inventory})
put('03_MAPA_E_EVIDENCIAS.md',r'''
# Investigação focada e mapa de responsabilidades

**Fatos verificados** na revisão indicada em `BASE_CODIGO.json` (hash e linhas de âncoras). As propostas abaixo não são funcionalidades implementadas. Conferir novamente no HEAD da Arena antes de editar; havendo alterações posteriores, atualizar a análise e a baseline da entrega.

| Dono atual / evidência | Fato e lacuna | Reutilização / evolução recomendada |
|---|---|---|
| `src/types.ts`, Attachment | Só `id`, `name`, `kind`; `ChatMessage` carrega esses chips. | Projeção aditiva do contrato MM-0 + compatibilidade explícita de legado. |
| `src/components/ChatInput.tsx`, createLocalAttachment | Cria metadata de File; não transfere bytes. `workspaceFiles` é catálogo demonstrativo. Submit limpa após callback void. | Manter UI/teclado, extrair dono de draft/File e coordenação awaitable; catálogo real pela porta do Explorer. |
| `src/App.tsx`, handleSend/Arquivos anexados | Acrescenta nomes ao texto; isso não entrega conteúdo ao modelo. | App conecta coordenador; não implementa stream, hash, segurança ou retries. |
| `src/domain/primeiroEnvio.ts` e `useLandingSubmission` | Criação inicial idempotente e draft/controlador existem. | Estender pipeline por porta de anexos antes da mensagem/run; não segunda criação de sessão. |
| `src/domain/projecaoTranscript.ts` | Projeção reduz anexo aos campos legados. | Alterar projeção/restauração/recovery/digest juntos; tipos novos sozinhos se perderiam no F5. |
| `src/domain/multimodal/*` | MM-0 é contrato/validação/capacidade puro, sem I/O. | Única base de DTOs/partes; manter pura. Locators ficam no serviço de servidor. |
| `src/server/session-persistence/index.ts` | API/filas, CAS e publicação P-B existem; fila de sessão é privada. | Extrair seam de serialização pertencente ao módulo se necessário; integrar handlers protegidos, sem ciclo importando index. |
| `database.ts`, `paths.ts`, `writeIntents.ts`, `transcripts.ts` | SQLite, getAppDir, journal e writer do transcript já existem. | Mesmo banco/ciclo; tabelas de anexos aditivas. Writer de substituição JSONL não é publicação sem overwrite de upload. |
| `deletions.ts`, executarLimpezaDelecao | P-C limpa transcript e catálogo com tombstone; ainda não tem plano de blobs. | Capturar plano de privados antes da cascade, integrar retry e fila. Não alterar semântica de arquivos do projeto. |
| `agir/server/lixeira.ts`, moverParaLixeira | Adapter Linux/Windows e testes já existem em dono privado de Agir. | Expor porta compartilhada mínima adequada; import privado cruzado é vedado. Não reinventar Lixeira. |

Paths acima relativos a `platform/apps/workbench-v2/`. Âncoras reproduzíveis e SHA em [BASE_CODIGO.json](BASE_CODIGO.json); referências de linhas são evidência da base, não garantia para HEAD futuro.

## Novos componentes necessários (proposta, não código pronto)

- Serviço servidor de anexos sob o dono de persistência: política/admissão, catálogo e tentativas, armazenamento/paths, reconciliação, handlers, plano de limpeza e cópia. Separar módulos por responsabilidade; usar barrels/portas sem Casa importar privado de outra Casa.
- Coordenador cliente de transferências com máquina de estados, tentativa estável, cancelamento e consulta após resposta perdida; dono transitório de File no draft; projeção de chips e avisos.
- Integrações mínimas em composer/landing, primeiro envio, publicação de mensagem, restore/recovery e exclusão. Sem criar segunda interface de Personalizações/Provedores ou monolito substituto do App.
- Extensão aditiva P30 e migração do ledger. O ledger resolve ownership do produto; não é o programa de memória entre chats.

## Riscos e hipóteses a provar

**Hipóteses técnicas, ainda não verificadas:** primitiva sem overwrite no filesystem do usuário; orçamento de memória/disco e valores padrão; fechamento concorrente de stream/exclusão; comportamento do adapter Lixeira na plataforma final. Validar com fixtures reais e registrar limitações de volume/OS. Não prometer atomicidade de energia por teste SIGKILL.

**Riscos concretos:** limpar draft cedo; ledger apagado por cascade antes de limpar blob; stage em volume diferente; File selecionado sem bytes no F5; referência alterada após seleção; retry duplicando upload ou modelo; acoplar anexos ao prompt como nomes; snapshots locais forjando ownership; vazamento de path via DTO/log; falso sucesso quando storage pronto mas run não recebeu mídia.

Não há necessidade demonstrada de framework, MCP, plugin, Ruflo ou runtime externo para C-3a. MM-0 + APIs Node + SQLite + portas atuais bastam como direção; escolhas finais devem ser medidas no próprio projeto. A dívida C1-EXCLUSAO-01 permanece registrada, sem declaração de correção indireta.
''')

cases=[
('01','R01','File real preservado ao abrir Provedores/remount; remover chip não altera original.'),
('02','R02','Primeiro envio somente com anexo cria uma sessão, título seguro e mensagem sem run fictício.'),
('03','R02/R07','Duplo clique/resposta atrasada/contexto trocado: um dono fixo, sem sessão/worktree/upload duplicado.'),
('04','R03','Workspace grava sob raiz original/uploads; excluir worktree preserva bytes, não escreve na raiz temporária.'),
('05','R03','Chat privado reabre offline com hash/bytes iguais; nunca adquire cwd/root/tools.'),
('06','R03/R08','Browser File sempre copia; referência Explorer explícita resolve servidor, sem catálogo estático.'),
('07','R05','Binário desconhecido, NUL e arquivo 64 MiB aceitos com política suficiente; sem executar/extrair.'),
('08','R05','Content-Length mentiroso/ausente, chunk excedente e quota concorrente: recusa limitada, reserva correta.'),
('09','R05','Política ausente/inválida, disco cheio/medição falha: sem pronto, sem stream infinito ou vazamento.'),
('10','R08','Unicode válido aceita; traversal/absoluto/reservados/ADS/controles/trailing dot recusam sem escrita fora.'),
('11','R06/R08','Colisão e substituição de destino durante publicação preservam todos bytes anteriores.'),
('12','R08','Links/junctions nos pais/referência e troca controlada de pai recusam escape; Windows real complementa.'),
('13','R08','Todos endpoints GET/PUT/POST/DELETE rejeitam dono diferente e bypass de Host/Origin; sem enumeração.'),
('14','R06','Crash após admissão e durante stream: sem pronto, limpeza só própria e reserva reconciliada.'),
('15','R06','Crash stage completo/antes intenção e intenção antes publicação: resultado honesto/retry sem duplicar.'),
('16','R06','Crash após publicação/antes commit ou ACK: novo processo finaliza artefato único com bytes corretos.'),
('17','R06','Stage sumido/corrompido com destino íntegro finaliza; destino divergente nunca sobrescreve.'),
('18','R07','ACK perdido/retry devolve mesmo ID; uploadId com metadata/conteúdo diferente é conflito.'),
('19','R07','CAS de mensagem e mutationId preservados; nenhum ACK de mensagem por upload; conflito não perde draft.'),
('20','R09','F5/restart mantém partes/metadados via P30; sem bytes/base64/locator/token em JSONL/localStorage.'),
('21','R09','Legado metadata-only exibe indisponibilidade honesta sem criar/buscar arquivo por nome.'),
('22','R09','Referência removida/alterada: revalidação impede uso; atualização explícita sem retarget silencioso.'),
('23','R10','Sem codec/capacidade, não envia arquivo/nome disfarçado; texto requer escolha explícita de exclusão.'),
('24','R10','Texto normal/Google e NVIDIA simulados preservados, Chat tools=[]; storage independe de rede/IA.'),
('25','R11','Segundo upload falha: primeiro permanece, draft retido, retry usa IDs; F5 lista pronto sem mensagem.'),
('26','R11','Cancelar stream/fechar draft não apaga final de projeto; estágio próprio limpo com diagnóstico.'),
('27','R12','Arquivar preserva; excluir sessão/worktree nunca limpa upload final/referência/original do projeto.'),
('28','R12','Excluir chat interno limpa só privados exclusivos; falha Lixeira preserva e retry conclui sem cascade precoce.'),
('29','R12','Exclusão versus upload em voo: tombstone impede publicação tardia; outro dono/vínculo vivo preservado.'),
('30','R13','Cópia/recuperação privada materializa independente; replay/ACK perdido não duplica.'),
('31','R13','Snapshot forjado, origem excluída/projeto diferente não concedem bytes; recuperar texto é possível com diagnóstico.'),
('32','R04','Migração de banco legado preserva FKs/journal/ACK/dados; erro de migração não marca schema pronto.'),
('33','R08','Download por ID escopado, headers seguros; HTML/SVG não executa, MIME spoof sem privilégio.'),
('34','R01/R14','UI teclado/foco/Enter/IME, claro/escuro e 800x600 sem corte; + funcional e controles futuros honestos.'),
('35','R04/R14','Imports/portas respeitados; App só wiring, MM-0 puro, editor humano funciona sem IA.'),
('36','R05/R14','Streaming medido com buffers limitados, cancelamento/concurrency/expiração; testes não usam dados reais.'),
]
rows='\n'.join(f'| C3A-T{n} | {r} | {s} |' for n,r,s in cases)
put('04_MATRIZ_DE_ACEITE.md',r'''
# Matriz de aceite executável

Cada ID abaixo deve aparecer no título de pelo menos um teste **executado e aprovado**, não apenas describe/comment/TODO. Um teste pode gerar parametrizações, mas não concentrar todos IDs em assert genérico. Todos IDs são portáveis; casos Windows reais complementam T10/T12/T16/T28, não são substituídos por `platform:win32` simulado. Arquivos exigidos em `PLANO_DE_VALIDACAO.json` são alvos novos; se mudar nomes, atualizar SPEC e plano junto, sem remover cobertura. Regressões existentes também são obrigatórias.

| ID | Requisito | Prova mínima |
|---|---|---|
'''+rows+r'''

## Jornadas browser obrigatórias (E2E sem provedor pago)

Fixture de servidor real, disco/SQLite temporários, browser com File real; transporte de IA controlado e declarado como simulado. Não mockar o endpoint de upload no teste que afirma provar armazenamento. Injetar falhas/gates em fronteiras explícitas e aguardar estado observável, sem sleeps para ganhar corrida.

| Jornada (título E2E) | Prova |
|---|---|
| C3A-E01 | Landing Chat, só arquivo, bytes reais, F5/offline, download com hash igual, nenhum workspace/run inventado. |
| C3A-E02 | Landing Pasta, arquivo+texto, confirmação de não enviar ao modelo sem codec, upload na raiz original e draft correto. |
| C3A-E03 | Composer existente, múltiplos Files, remoção, drag/drop real e seleção Explorer distinta; sem catálogo demo. |
| C3A-E04 | Falha do segundo upload, pronto sem mensagem, retry e F5; sem segundo arquivo nem perda do texto. |
| C3A-E05 | Stream cancelado e ACK perdido, duplo submit; reconsulta e retry estáveis, nenhum POST/run duplicado. |
| C3A-E06 | Arquivar/reabrir/excluir Chat; falha Lixeira controlada e retentativa; workspace upload sobrevive. |
| C3A-E07 | Referência alterada/ausente e ID alheio: aviso específico sem acesso ou execução indevidos. |
| C3A-E08 | Cópia recuperada, fonte viva e fonte tombstoned; cópia privada independente ou anexo indisponível honesto. |
| C3A-E09 | Provedores/remount, teclado, temas, 800x600 e largura desktop: draft preservado e nenhum corte. |
| C3A-E10 | Texto sem anexos, modelo explícito/Auto/modos e Chat sem tools; regressões C-1/C-2 preservadas. |

Evidências de crash precisam incluir morte real de filho com fronteira assinada, confirmação de saída específica da plataforma e reconciliação em processo **novo**; spy/rechamada de função no mesmo processo não basta para T14–T17. Não exigir SIGSTOP no Windows. Pelo menos uma prova cobre publicação antes do commit, outra intenção antes da publicação. Testes unitários cobrem todas demais fronteiras com falha injetada.

Gate Windows real: NTFS/local, Unicode/reservados/ADS, junction quando disponível, bloqueio/permissão de arquivo, morte de processo e Lixeira adapter em fixture. Ausência de privilégio para symlink deve gerar pendência explícita ou usar junction disponível; não transformar skip em prova. A homologação humana é adicional.
''')

newtests=[f'src/server/session-persistence/attachments/{n}.test.ts' for n in ['policy','store','routes','recovery','lifecycle']]+[f'src/__tests__/{n}.test.tsx' for n in ['c3aDraft','c3aSend','c3aCompatibility','c3aArchitecture']]
regressions=['src/__tests__/ChatInput.test.tsx','src/__tests__/SessionLanding.test.tsx','src/services/sessions/sessionsClient.test.ts','src/services/sessions/sessionRecovery.test.ts','src/server/session-persistence/deletions.test.ts','src/server/session-persistence/publicacaoRecuperavel.test.ts','src/server/session-persistence/sessionContext.test.ts','src/server/session-persistence/reinicioProcessoPb.test.ts']
js('PLANO_DE_VALIDACAO.json',{'version':1,'base':BASE,'newTests':newtests,'regressions':regressions,'requiredCriteria':[f'C3A-T{n:02}' for n in range(1,37)],'e2eSpec':'e2e/c3a_anexos.spec.ts','requiredJourneys':[f'C3A-E{n:02}' for n in range(1,11)]})
put('05_VALIDACAO_DEBIAN_WINDOWS.md',r'''
# Validação Debian e Windows — sem dados reais

O runner principal é Node puro e funciona nos dois sistemas. `.sh` e `.ps1` apenas o chamam. Usar Node/npm exatos de `platform/runtime.json` (base: 26.13.0/11.20.0) e dependências nativas reconstruídas para esse runtime. Não copiar node_modules de outro SO nem inicializar framework. Não contornar ABI ou OOM mudando código de produto.

## O que o runner faz

`VALIDAR_C3A.mjs` modos `preflight`, `baseline`, `foco`, `ampla`. Usa CLI local do Vitest, argv sem shell, perfil descartável externo novo por execução, hook test-profile existente, paths de dados desviados e ambiente de credenciais removido. Não instala dependências, não altera branch, não cria worktree nem faz limpeza recursiva. Logs/JSON ficam em `--out` externo, que deve ser novo. Não executa provedores reais. **O runner não homologa nem substitui E2E/build/lint/análise de qualidade.**

- preflight: runtime, arquivos exigidos e spec E2E; implementação ausente reprova. Antes de implementar, essa reprovação é esperada.
- baseline: exige HEAD exatamente na revisão base do plano e árvore rastreada limpa; roda ampla e guarda falhas/skips nominais. Pode terminar com código 1 pelas falhas registradas, sem ocultá-las.
- foco: exige arquivos novos e antigos, roda perímetro e recusa critério T ausente, falho ou pulado.
- ampla: exige JSON de baseline e metadados do próprio runner, mesmo Node/SO/arquitetura, base do plano; compara falhas e skips nominais, registra novas/resolvidas. Novas falhas ou novos skips reprovam; antigas não são “corrigidas” no escopo por conveniência. Falha de infraestrutura/nenhum teste coletado também reprova.

## Comandos equivalentes

Em Debian, `node` abaixo é o executável canônico ativado pelo inicializador do projeto; no Windows pode usar o caminho explícito `platform/.runtime/node-v26.13.0-win-x64/node.exe`. Substitua REPO/PACOTE/SAIDA por caminhos absolutos da máquina, sem copiar paths de outro SO. Saídas e worktrees ficam fora do repo; nomes curtos sem `.cache`, `node_modules`, `dist`, `out` ou outro segmento ignorado pelo watcher.

```sh
node /PACOTE/VALIDAR_C3A.mjs --repo /REPO --mode preflight --out /home/user/c3a-preflight
node /PACOTE/VALIDAR_C3A.mjs --repo /BASELINE --mode baseline --out /home/user/c3a-base
node /PACOTE/VALIDAR_C3A.mjs --repo /REPO --mode foco --out /home/user/c3a-foco
node /PACOTE/VALIDAR_C3A.mjs --repo /REPO --mode ampla --baseline-json /home/user/c3a-base/vitest.json --out /home/user/c3a-ampla
```

```powershell
& 'C:/CAMINHO/node.exe' 'C:/PACOTE/VALIDAR_C3A.mjs' --repo 'C:/REPO' --mode foco --out 'C:/Users/Usuario/c3a-foco'
```

Antes de alterar a implementação, a Arena cria worktree isolada na base do plano, prepara dependências pelo procedimento vigente do projeto e coleta baseline ampla/lint. `git worktree add --detach <externo> <base>` é sugestão de operação da Arena autorizada a implementar, não comando executado nesta preparação. Não mover/apagar checkout do usuário ou reaproveitar dados reais. Se a base mudou legitimamente, reconcilie o pacote e registre novo SHA antes de comparar.

## Gates adicionais obrigatórios da implementação

1. Typecheck e build pelos scripts reais do workspace. Lint JSON baseline/current comparando path/regra/posição normalizados; não só total. Registrar versões e flags idênticas. Build pode precisar limite de heap declarado; não omitir OOM.
2. Runner E2E C-3a nos dois SOs a ser entregue pela Arena, reutilizando convenções de `platform/scripts/e2e-c1.*`/`e2e-c2.*`, porta isolada **5214**, bind 127.0.0.1, dados sintéticos, Chrome local/Playwright já instalado. Não usar 5174 nem matar processo alheio. Limpar somente filhos que criou e confirmar saída.
3. Executar E01–E10, C-1 e C-2 completos, sem retries que escondam flake; lista de jornadas e JSON/capturas como evidência. Não mockar filesystem/HTTP de upload nas jornadas que os provam. Validar presença e status dos dez IDs no relatório, não apenas exit 0.
4. Testes reais de kill/reinício, fronteiras controladas, reservas e bytes pós-reconciliação. Medição de stream/limites, disco cheio simulado e publicação divergente. Cobrir Windows real separadamente.
5. Comparação ampla nominal mesma base/ambiente. Falhas de base devem ser mostradas pelo nome e log, não “legadas” por alegação. Declarar diferenças Linux/Windows e skips. Nenhuma simulação de win32 substitui execução Windows.

Não há execução futura de C-3a validada neste pacote. O relatório de preparação informa apenas checks dos documentos e do runner. Gate não disponível fica **pendente**, nunca verde por ausência. Antes de aceitar, o proprietário recebe comando único de validação Windows preparado e testado pela Arena no que seu ambiente permitir, com dependências e esperados claros; não exigir que ele invente testes.
''')

put('06_EXECUCAO_E_AUTORREVISAO.md',r'''
# Mandato de execução para a Arena, após autorização

Implemente só C-3a. Trabalhe até concluir cada requisito e corrigir os defeitos encontrados no próprio escopo, sem devolver uma lista de problemas como entrega pronta. Limitação externa real deve vir com tentativa, evidência, impacto e gate pendente. Não pedir decisões internas rotineiras que D140 permite resolver.

1. Confira HEAD/árvore, leia pacote e canônicos, catalogue diferenças e tire baseline no runtime canônico. Preserve mudanças alheias e servidor do usuário. Não confunda operacional com memória do produto.
2. Faça desenho mínimo de portas/ownership/estados e registro de escolhas: publicação sem overwrite, migração aditiva, política medida e limpeza. Reaproveite o que existe. Atribua cada regra a dono; App só wiring, sem stream/hash/retry/autorização.
3. Escreva reproduções vermelhas de lacunas relevantes: File sem bytes, restore que perde campos, publicação divergente, download alheio, segundo upload falhando, tombstone concorrente e ACK perdido. Um ReferenceError por helper ausente não é prova de defeito do comportamento antigo; diferencie ausência de capacidade de regressão de correção.
4. Implemente verticalmente: domínio/projeções → ledger/migração/política → store/reconciliação → HTTP → cliente/draft/primeiro envio → lifecycle/cópia → browser. Teste caminhos reais enquanto integra, não somente no final. Não desligue protocolo com VITEST.
5. Autorrevise contra hipóteses adversas. Procure IDs alheios, JSON pronto forjado, Content-Length falso, filho morto antes/depois publish, stage ausente com final íntegro, parent/destino trocado, arquivo aberto no Windows, duplo submit, CAS conflitante, limpeza antes de cascade e referência viva. Teste o contrário das suposições usadas ao implementar.
6. Testes de falha podem injetar portas I/O, mas o mesmo pipeline deve ser exercitado sem mocks em disco/SQLite/HTTP e browser com bytes. Comparar hashes e contagem de arquivos/ACKs/runs, não apenas mensagem “sucesso”. Reabrir em processo novo. Não “isolar” fixture apagando o estado real que o teste deveria provar.
7. Execute todos gates e diff nominal da baseline. Corrija novas falhas dentro do escopo e repita o perímetro afetado. Não parar com 53/54 dizendo legado sem prova, nem diluir falha Windows em total Linux. Itens sem cobertura T/E bloqueiam entrega.
8. Confira aparência nos temas e viewports C-2; compare fluxo de anexos e botões com estado real. Não redesenhar a landing. Sem previews ativos/falsos, players ou funcionalidades futuras disfarçadas.
9. Atualize só canônicos pertinentes dentro do mandato de implementação, sem declarar aceite em 08; registre o necessário à retomada no Git e evidências grandes fora. Não manter estado essencial só na conversa da plataforma. Inclua pacote e roteiro transferíveis, nomes/paths relativos e manifesto.
10. Entregue conforme template, com código testado e pendências honestas; pare para homologação individual. Nenhum merge/avanço C-3b ou mudança de branch base por consequência. Commit/push apenas se autorizado no canal/ref de trabalho.

Não prometer zero defeitos. O objetivo é reduzir retrabalho por provas independentes, falhas exercitadas e critérios verificáveis antes da revisão do proprietário.
''')

put('07_ROTEIRO_E_ENTREGA.md',r'''
# Homologação e template de entrega

## Roteiro humano, apenas após gates técnicos

Usar perfil/arquivos descartáveis separados dos reais; a Arena fornece comando de inicialização isolada e como encerrar apenas esse processo. Não testar exclusão em documentos pessoais. Não há necessidade de cobrar API de IA para provar armazenamento.

1. Nova sessão Chat: escolher pequeno binário e arquivo de texto; conferir chips/estado. Abrir Provedores/voltar, conferir texto e Files. Remover um e enviar somente outro, sem texto. Ver estado guardado e não enviado ao modelo, sem pasta criada.
2. Recarregar e reabrir offline. Baixar e comparar hash com original; confirmar que o histórico não declara interpretação do conteúdo. Conferir arquivo pronto ainda sem mensagem na falha parcial preparada.
3. Workspace descartável: selecionar arquivo externo, confirmar destino uploads da raiz original. Escolher arquivo já no projeto pelo Explorer e conferir referência. Alterar essa referência externamente e pedir uso: deve exigir confirmação/atualização, sem ler alvo substituto silenciosamente.
4. Enviar dois arquivos com falha determinística no segundo (modo de teste fornecido, não falha artificial permanente no produto). Conferir texto e primeiro salvo; retry não duplica. Cancelar stream não apaga upload final nem original.
5. Texto + anexo sem codec: conferir explicação e escolha explícita de continuar só com texto. Texto sem anexo mantém seleção real do modelo e ferramentas do workspace. Chat continua sem ferramentas de projeto.
6. Arquivar/reabrir; excluir Chat com fixture de falha Lixeira, retry e sucesso. Arquivo final do projeto e original externo permanecem. Recuperação/cópia usa novo privado ou avisa fonte indisponível; não recupera bytes de dono excluído por ID do snapshot.
7. Temas claro/escuro, menus, teclado e 800x600. Reinício no meio da transferência segue roteiro técnico de kill preparado pela Arena e não envolve processo/dados reais.

Homologação é decisão expressa do proprietário, não consequência de testes verdes. Se algo divergir, registrar reprodução/log da fixture e devolver à Arena dentro do mesmo escopo.

## Template obrigatório da entrega da Arena

- SHA base/final, branch/ref/PR, árvore e arquivos alterados; nenhum merge implícito.
- Tabela R01–R14 → módulos donos → testes T01–T36/E01–E10 → evidência e resultado. Não usar “coberto” sem teste executado.
- Novos componentes versus reaproveitados; delta de App.tsx e regras que saíram/entraram. Se crescer, justificar apenas wiring e comprovar nenhuma regra nova concentrada.
- Layout/schema aditivo, compatibilidade legada, planos de crash/recovery/delete; destinos exatos conceituais e prova de ownership/sem overwrite.
- Política com valores finais, ensaio de tamanho >16 MiB, memória, disco/reservas e concorrência; limitações de volume/TOCTOU/energia e suporte real de cada SO.
- Resultados foco/ampla baseline/current, nomes de novas/antigas/resolvidas/puladas, tipos/build/lint nominal e E2Es C-1/C-2/C-3a. Versões e comandos reproduzíveis, logs sem segredos.
- Provas reais de bytes, HTTP/disco/SQLite, morte de processo e processo novo. Separar mock/fault injection de integração real e de chamada externa (não exigida).
- Lista do que **não** está disponível: codecs/envio multimodal, preview/players e geração, sem atribuir a C-3a entregas futuras.
- Runner Debian e Windows, comando único, requisitos, esperados, capturas, evidências portáveis com hash; ZIP sem node_modules/runtime/dados privados.
- Estado técnico: pronto para homologação / bloqueado com razão concreta. Homologação humana pendente até manifestação do dono. Próxima fase não iniciada.
''')

put('08_FRONTEIRA_C3B.md',r'''
# Contratos compartilhados com C-3b e fases futuras

Este arquivo alinha dependências; **não é pacote de execução C-3b**. Não implementar C-3b antecipadamente para concluir C-3a.

| C-3a entrega | C-3b detalha depois | MM-I/MM-O depois |
|---|---|---|
| Upload bytes de qualquer formato, privado/projeto, safe metadata, ownership/lifecycle/recovery | Partes/eventos de saída, artefatos gerados gerenciados, apresentação passiva imagem/áudio/vídeo/arquivo, Abrir/Salvar e persistência | Codecs/limites efetivos por API/modelo e entrada/saída multimodal de provedores. |
| Artefato MM-0 pronto com bytes/hash e ID escopado | Mesmo contrato/porta, origem modelo/run/parte e diretório gerenciado `getAppDir()/artifacts/...`, inclusive em workspace | Capacidade comprovada, sem inferir suporte pela modalidade ou branding. |
| Receber e baixar upload para verificar bytes; chips seguros, sem preview ativo | Players/preview passivo, codec ausente com download, retenção e proteção SSRF/URL | URL externa só por adapter controlado, política e materialização segura; nenhum fetch arbitrário nesta C-3a. |
| Mesmo SQLite/ownership/protocolo, sem rawpath no DTO | Reaproveitar serviços; novos produtores de artefatos, não segundo store | Publicar parte final de modelo sem exigir texto não vazio; normalização progressiva. |

C-3a deixa a porta suficientemente neutra para `origem:modelo` e `papelArmazenamento:gerado-gerenciado`, mas não habilita esses produtores. Cópia do usuário explicitamente salva no projeto pertence ao usuário e sobrevive à exclusão; artefato gerenciado exclusivo segue lifecycle. U-1 não precisa ser implementada para fornecer política técnica validada local desta entrega.

Após homologar C-3a, revisar código/decisões medidos e preparar SPEC executável C-3b. Evitar congelar hoje codecs/players/integrações ainda não verificados. Ordem geral permanece a aprovada, sem declarar funcionalidades existentes porque constam do planejamento.
''')

refs=ROOT/'memoria-de-projeto/replanejamento-2026-11-13'
for name in ['C_SPEC_TELA_CENTRAL_E_ANEXOS.md','F_PLANEJAMENTO_E_DEPENDENCIAS.md','G_DECISOES_E_FORMALIZACAO.md','H_SPEC_MULTIMODAL_E_CAPACIDADES.md']:
 shutil.copyfile(refs/name,PACK/('referencias/'+name)) if (PACK/'referencias').exists() else (PACK/'referencias').mkdir()
 # first iteration may have created the directory instead of copying
 if not (PACK/'referencias'/name).exists():shutil.copyfile(refs/name,PACK/'referencias'/name)
put('REFERENCIAS.md',r'''
# Fontes e precedência

1. Pedido vigente do proprietário: preparar investigação focada e SPEC C-3a/ZIP para Arena, sem implementar. Mandato atual prevalece sobre comandos antigos citados em material histórico.
2. Nove canônicos do checkout atual: contexto/arquitetura/decisões/testes/aceite. Ler originais; não congelar cópia integral de documentos que seguem mudando.
3. Planejamento G1/G2 vigente, cópias de referência deste pacote:
   - [C — Tela central e anexos](referencias/C_SPEC_TELA_CENTRAL_E_ANEXOS.md), §§6–9: destinos, protocolo, lifecycle e critérios C-T09–14/16.
   - [F — Dependências](referencias/F_PLANEJAMENTO_E_DEPENDENCIAS.md): recorte C-3a/C-3b e sequência.
   - [G — Decisões](referencias/G_DECISOES_E_FORMALIZACAO.md): aprovação G1/G2, não usar restrição histórica UTF-8/16 MiB.
   - [H — Multimodal](referencias/H_SPEC_MULTIMODAL_E_CAPACIDADES.md): contrato neutro, armazenamento separado de interpretação, capacidades conservadoras e limites.
4. [Código da base](BASE_CODIGO.json): SHA, arquivos e linhas de âncoras examinadas. Fato de implementação depende do código, não de promessa documental.
5. Fonte primária Node, consultada em 18/11/2026: [fs.copyFile](https://nodejs.org/api/fs.html#fscopyfilesrc-dest-mode-callback) não oferece publicação atômica; [fs.rename](https://nodejs.org/api/fs.html#fsrenameoldpath-newpath-callback) pode substituir destino. **Inferência de arquitetura:** o writer de substituição de JSONL não satisfaz sozinho publicação de upload sem sobrescrita. A primitiva final deve ser testada no volume/SO; a documentação consultada mostra v26.13.1, runtime do projeto permanece fixado em v26.13.0.

Não é necessária nova pesquisa ampla de frameworks para este recorte: os requisitos aprovados, MM-0 e serviços atuais oferecem o ponto de partida. Hipóteses de filesystem/quota estão explicitadas para ensaio da Arena, sem afirmar que foram implementadas. Cópias em referencias são material de origem; suas referências a caminhos externos ou documentos não incluídos não são entradas obrigatórias portáteis. Os nove documentos ativos do pacote 00–08 consolidam os requisitos para execução.
''')

print('Documentos e plano criados em',PACK)
