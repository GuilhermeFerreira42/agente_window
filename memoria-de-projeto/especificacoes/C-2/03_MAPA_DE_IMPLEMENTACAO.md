# 03 — Mapa do código e reuso em b478587

Inspeção dirigida em 16/11/2026. Caminhos relativos ao repositório; números de linha são pistas desta base, não contrato estável. Revalidar se HEAD mudar. Fatos de código abaixo não equivalem a provas novas de comportamento executado durante a preparação da SPEC.

| Peça atual | Fato verificado / responsabilidade | Encaminhamento |
|---|---|---|
| `platform/apps/workbench-v2/src/components/SessionLanding.tsx` | Textarea rows=1, seletor Chat/Pasta e caminho manual reais; pills Agente/Auto e Copilot fixos; callbacks demonstrativos para modo/modelo/contexto/voz | Manter host de landing fino; substituir demonstração por apresentação compartilhada e estado efetivo |
| `src/hooks/useLandingSubmission.ts` | Draft/lock/pending, callback assíncrono, limpa só quando resultado não é false; erro preserva texto | Reusar e testar; evoluir ACK/handoff sem limpeza antecipada |
| `src/components/ChatInput.tsx` | Catálogo carregarEstado, tokens pair, modos, permissões, resize, IME e ditado/metadata de anexos legados | Extrair apresentação/seleção/altura de forma incremental; não copiar o componente de mais de mil linhas para a landing nem criar dois catálogos |
| `src/App.tsx:1418` | Cria UUID/sessão, persiste, muda seleção e agenda handleSend com setTimeout | Extrair coordenação de criação/primeiro envio para dono testável; preservar o contrato C-1, trocar handoff temporal por dados/ACK explícitos |
| `src/App.tsx:1928,2081` | Modo/permissão por chat; envio default Auto e modo derivado do estado; histórico/persistência/run já existentes | Adaptar portas para snapshot explícito do primeiro envio; não adicionar regras ou mapas paralelos no App |
| `src/App.tsx:2431` | Landing chama toasts mock para controles | Wiring mínimo do novo dono; retirar mocks desta superfície |
| `src/bairros/2-inteligencia/casas/provedores/{index,contract}.ts` | Porta carregarEstado/ItemCatalogoModelo; providerId/modelId/protocol/label | Reusar barrel e API; nenhum segredo ou segundo cadastro no composer |
| `src/bairros/2-inteligencia/casas/agir/ui/client/preparacao.ts` | Preparação modo → permissão → instrução em Pasta; Chat ask-only sem permissão de pasta | Consumir exclusivamente pelo barrel público de Agir; não importar este interno de outro módulo |
| `src/bairros/2-inteligencia/casas/agir/server/rotas.ts` | Autoridade de raiz/modo/permissão; Chat força ask e tools vazio | Preservar; negativos de forja continuam obrigatórios |
| `src/services/sessions/sessionsClient.ts` | persistSession, validateSessionWorkspace, pickSessionWorkspace, listSessionWorkspaceDirectories, createSessionWorktree | Reusar portas e fila atuais; sem segundo serviço de sessão ou bypass de publicação |
| `src/services/sessions/{useSessionPersistence,sessionWriteQueue,sessionRecovery}.ts` | Fila/revisões/recovery já homologados/testados em seus perímetros | Regressão; não refatorar por estética nem reimplementar no novo host |
| `src/components/TopBar/WorkspaceSwitcher.tsx` | Combobox de pastas existente com API real | Reusar comportamento por contrato adequado; não transferir autoridade de sessão para controle visual |
| `src/styles/app.css` | Regras session-landing e chat-input, tokens do tema | Extrair só estilo do composer tocado se necessário; não reorganizar CSS global sem relação |
| `src/components/SessionSidebar.tsx` | Cabeçalho, árvore, ações e atalhos de Personalizações; render agrupa por session.workspace | Reorganizar apresentação conforme 08; Personalizações na entrada superior, mesmo modal; não criar outro gerenciador |
| `src/domain/sessionsList.ts` | placeSession/buckets, quickChats por flag legada e workspace por label; filtros/ordenação puros | Projeção Chat/workspace canônicos e identidade de raiz original, sem fundir basenames nem inferir modalidade por flag |
| `src/domain/{sessionsManagement,sectionOrder,sessionState}.ts` | Identidades/ações, ordem de grupos e discriminação de contexto existentes | Reusar invariantes e metadados; não mudar raiz por drag/drop nem migrar legados para obter aparência |
| `e2e/c1_correcoes.spec.ts` e `platform/scripts/e2e-c1.ps1` | Backend/HTTP fixture real, perfil próprio, seis provas existentes | Reusar harness por função compartilhada se necessário; novos casos C-2 devem testar app real, não só callbacks |

Todos os caminhos `src/...` e `e2e/...` da tabela são relativos a `platform/apps/workbench-v2/`.

## Divisão recomendada, sem arquitetura paralela

- Apresentação comum pequena (textarea/toolbar/seletores) em componentes/hooks de UI já usados por ChatInput e landing. Não colocar preferências de provedores no Bairro 1.
- Dono de draft/seleção e coordenação inicial: extrair hook/módulo de composição focal próximo da landing, com contrato e testes; depende das portas atuais de sessões/Agir e recebe integrações do shell por injeção. Um controlador resolve transições, não é outro repositório nem runtime.
- Catálogo/decodificação da seleção extraídos de ChatInput quando forem compartilhados; a regra do par exato fica única. Tipos e API server-side continuam nas Casas.
- App mantém somente montagem, callbacks e ligação dos donos. Ele pode receber adaptações de props, mas não novas regras/locks/efeitos de fetch. Extrair o handler da landing com responsabilidade real. **Linha final do App não deve exceder 2889; objetivo é diminuir responsabilidade, sem minificar/remover comentários para fabricar redução.** Justificar diff e donos, além da contagem.

Não é necessário alcançar a meta histórica de App com 200 linhas nesta microfatia. Não mover todos os fluxos de sessão/Agir/editor de uma vez. Se um novo helper exigir importar abaixo do barrel de outra Casa, corrigir o contrato público mínimo em vez de ampliar allowlist do teste de fronteira.

## Testes/arquivos exigidos na entrega

Acrescentar `src/__tests__/c2Composer.test.tsx`, `src/__tests__/c2PrimeiroEnvio.test.tsx`, `src/__tests__/c2Arquitetura.test.ts`, `src/__tests__/c2SessaoLateral.test.tsx` e `e2e/c2_centro.spec.ts`, além dos testes existentes afetados. Os nomes tornam coleta/preflight reproduzíveis; não impõem nomes de componentes de produção. A arquitetura da fixture deve usar integrações reais dos módulos, com mocks apenas nos limites SO/HTTP/persistência em falhas controladas. Não inserir endpoint de debug em produção.

Fornecer `platform/scripts/e2e-c2.ps1` e equivalente shell por composição com o launcher/runtime atual, usando porta 5212 ou outra explicitamente acordada se já ocupada, processo próprio e perfil curto. Não usar o processo pessoal em 5174. O runner do pacote espera os nomes acima e recusa ausentes; não substituí-los por arquivos vazios para passar preflight.
