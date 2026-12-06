# 02 — Contratos e transições do primeiro envio

As formas abaixo expressam invariantes, não ordenam criar outro domínio paralelo. Reusar tipos de Session, SelecaoModelo, ModoAgir, NivelPermissaoAgir e ports atuais. Nomes internos novos podem variar, mas testes/entrega devem mapear seu dono e evitar duplicação.

## Um snapshot por tentativa lógica

O envio admitido captura texto, modalidade, pasta validada quando houver, SelecaoModelo exata, modo/permissão efetivos, geração do draft e identidade estável da criação. Esse snapshot não contém chave, headers ou payload de mídia. Controle assíncrono lê esse snapshot, não a sessão anteriormente ativa nem estado React de renderização anterior.

Durante criação/ACK/preparação, desabilitar mutação dos controles envolvidos ou isolar uma nova geração de draft sem contaminar a tentativa em voo. A opção mínima desta C-2 é bloquear o draft/controles enquanto a tentativa é pendente, com motivo visível. Picker já em andamento recusa envio honestamente e preserva texto. Dois eventos síncronos de submit têm um único admitido antes do próximo render.

Não passar pelo App um token de modelo e depois chamar handleSend com o argumento default Auto. Não setar modeByChat e imediatamente depender do closure de iniciarAgirReal para o primeiro modo. O par, modo e permissão devem chegar ao pedido efetivo demonstravelmente. Capturar o primeiro HTTP do provider fixture é a prova final; um mock do onChangeModel ou onSubmit sozinho é insuficiente.

## Fases observáveis e propriedade do draft

| Fase | Fato necessário | Conduta |
|---|---|---|
| editando | Sem efeito admitido | Texto/controles editáveis; cancelamento do picker não cria sessão |
| validando/criando | Uma tentativa estável; contexto ainda sem ACK | Draft preservado, bloqueio de duplicação; erro mantém texto e escolha |
| sessão confirmada | Identidade/contexto persistidos | Registrar alvo da tentativa; falhas posteriores não devem criar outra sessão automaticamente |
| mensagem admitida | Mensagem publicada pelo fluxo P, não apenas renderizada | Ownership passa do draft ao chat; só então pode limpar o draft inicial e mostrar a conversa |
| preparando/executando | Modo/permissão/instrução confirmados segundo Agir, mensagem durável | Exatamente um efeito remoto por envio humano; Parar usa contrato atual |
| erro antes da mensagem | Nenhuma mensagem confirmada | Conservar draft ou recuperação equivalente visível; retentar na sessão já confirmada quando existente |
| erro após a mensagem | Mensagem já pertence ao chat | Conservar conteúdo/erro no chat; não recolocar em paralelo como envio novo nem reenviar automaticamente |

Não introduzir segundo journal/catálogo para estes estados. A identidade de tentativa vive no dono do fluxo de criação; persistência continua P-A/P-B/P-C. ACK perdido/estado incerto exige consultar/reconciliar as portas existentes antes de criar de novo ou chamar o modelo. Não afirmar garantia de idempotência remota de provedor que não a oferece; retry de uma chamada possivelmente executada requer ação humana informada, nunca geração paga silenciosa.

## Contrato de aceitação

useLandingSubmission já bloqueia submit concorrente e conserva texto até retorno do callback. Não enfraquecê-lo para limpar antecipadamente. Se o contrato de retorno precisar distinguir recusa, sessão confirmada e mensagem admitida, evoluir esse contrato no dono do fluxo e seus consumidores, com adaptação compatível e teste de falha. Uma Promise resolvida pela criação isolada não prova que o texto já está durável. Erro precisa de feedback explícito; catch vazio não pode esconder falha sem aviso de outro dono.

Após admissão, propagar seleção para a chave real sessionId/chatId no armazenamento de preferências atual. Restauro F5 segue model-by-chat e mode-by-chat existentes; nenhum modelo/raiz da conversa anterior deve vazar. Permissões continuam efêmeras e server-side; não serializar allow-all ou concessão de exclusão para restaurá-las após reinício.

## Autoridade e cancelamento

Preparação de Agir existente é a porta de modo/permissão/instrução; servidor continua autoridade sobre contexto imutável e enum válido. Em Chat, ask/manual/tools vazio, sem criar executores de disco/comando. No transporte OpenAI, tools vazio não configura tool_choice; no Gemini nativo, nenhum grupo vazio. Não remover ferramentas de Pasta para mascarar erro de modelo.

Seleção removida, catálogo desatualizado ou falha em preparar modo/permissão: erro visível e nenhum run. Nenhum fallback para Auto/NVIDIA/Gemini por iniciativa do cliente. Parar cancela somente o fluxo pertinente, preservando efeitos já confirmados; não encerrar terminal humano. Eventos tardios pertencem à geração/run original, não podem alterar novo draft, outro chat ou sessão excluída.

## APIs e dados

Não criar endpoint específico de C-2 se as portas atuais cobrem o caso. Mudança aditiva estritamente necessária precisa de justificativa e negativos de autorização. Não receber raiz/modo/modelo de UI como autorização para ferramentas. Não alterar semântica CAS, mutationId/expectedRevision, ACK, tombstone, JSONL, origem MC1 ou storage multimodal. Se a correção de handoff exigir maior alteração no pipeline de persistência, provar a necessidade e conter no dono atual; não criar um caminho de gravação alternativo.

## Precedência focal

Na C-2, estes contratos atualizam a candidata C geral quanto a Chat ask-only, Configurações ainda nas superfícies atuais e inexistência de anexos funcionais. Esses recortes preservam o código homologado e evitam puxar U-1/C-3. Nenhum trecho de referência histórica que mencione Copilot, fallback workspace-local, permissões persistentes ou mock se torna requisito por estar incluído no ZIP.

## Projeção lateral autorizada na v2

O desenho em 08 acrescenta apresentação lateral à C-2: é projeção da MESMA coleção de Session/NestedChat, não outra fonte de dados. Contexto canônico e raiz original determinam a categoria; IDs de sessão/chat determinam ações. Títulos/labels não determinam identidade nem autorização. Alterar grupo visual, arrastar, filtrar ou ordenar não relinka a raiz, não transforma Chat em workspace e não concede grants. Um drop incompatível deve ser recusado ou oferecer iniciar outra conversa, nunca converter a existente. Nova projeção após save/recovery/delete preserva o lifecycle P e não ressuscita IDs excluídos.
