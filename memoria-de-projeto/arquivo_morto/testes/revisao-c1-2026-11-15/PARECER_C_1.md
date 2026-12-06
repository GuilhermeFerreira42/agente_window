# Revisão independente C-1 — 15/11/2026

**Resultado: REPROVADA para encerramento nesta rodada.** Não avançar à MM-0 antes de corrigir os três bloqueios reproduzidos abaixo e repetir os gates pertinentes.

## Perímetro e condições

HEAD `0c5dc0f29fdbfbff886f4c6938d6d478b4740e41`, implementação `d589179`, base `5720ca2`, branch `0f2e5de2-agente-window`. Referência: `../replanejamento-2026-11-13/C_SPEC_TELA_CENTRAL_E_ANEXOS.md` §§3–4 e critérios C-T01/03/04/16; SPEC P preservação e migração. Plano F delimita esta revisão a C-1, sem exigir as funcionalidades futuras de C-2/MM/anexos.

Windows, Node oficial 26.13.0 e SQLite 12.11.1 compatível por alias/preload externo. Todos os perfis HOME/DB/JSONL/configurações/TEMP são sintéticos e isolados, com caminho curto. Sem dados pessoais, credenciais reais ou provedor externo. O navegador Chrome real usa perfil novo, backend/Vite reais em loopback 5192 e uma resposta sintética preparada SOMENTE no endpoint final /api/agir; essa resposta não chegou a ser usada porque a pré-seleção de permissão falhou primeiro.

Não alterados fontes, canônicos ou Git. Somente scripts/provas operacionais nesta pasta. Servidor próprio 5192 encerrado. Duas instâncias sintéticas foram usadas sequencialmente; o resultado final de navegador parte de banco novo. Não declarado teste de diálogo nativo do Windows: os testes entregues simulam o picker.

## C1-R1 — Migração quebra referências de tabelas filhas (P1)

**Arquivo:** `src/server/session-persistence/database.ts`, rebuild C-1 em getDatabase.

A migração desliga foreign_keys e renomeia sessions para sessions_legacy_c1, recria sessions e remove a temporária. No SQLite usado, desligar foreign_keys sozinho NÃO impede que ALTER TABLE RENAME reescreva referências das tabelas filhas. A suposição expressa no comentário da implementação não corresponde ao comportamento observado.

**Reprodução:** fixture com schema sessions anterior à C-1 e tabela real session_tool_grants com uma linha preexistente. Primeiro getDatabase executa a migração. PRAGMA foreign_key_list(session_tool_grants) passa a apontar para **sessions_legacy_c1**; PRAGMA foreign_key_check acusa a referência inválida. INSERT de um grant para o ID legado lança **no such table: main.sessions_legacy_c1**. A linha existente não foi apagada nesse ensaio, mas o relacionamento e novas gravações ficaram quebrados.

Os testes de migração entregues criam principalmente o catálogo antigo sem a combinação de tabelas filhas preexistentes; passar 2/2 não cobre esse cenário.

**Correção necessária:** migrar preservando os vínculos para sessions, as linhas e os índices/constraints em uma estratégia comprovada no SQLite efetivo. Conferir os PRAGMAs necessários em vez de assumir que foreign_keys OFF basta. Testar grants, checkpoints, receipts, origens/consentimentos e intenções antigas com FK, quando presentes; primeira conexão e reinício; FK check vazio e gravações/exclusões com cascata funcionais. Não apagar filhos para conseguir migrar nem reabrir DB pessoal como teste.

Evidências: `migracao.test.ts`, `migracao-fk.log/json`, `migracao-fk-confirmacao.log/json`. Sonda confirma erro de INSERT e parent temporário removido.

## C1-R2 — Chat criado pela interface não chega à execução (P1)

**Arquivos:** `src/App.tsx`, iniciarAgirReal; `bairros/2-inteligencia/casas/agir/server/rotas.ts`, tratarSelecionarPermissao (e fluxo de instrução).

**Reprodução em banco/browser novos:** landing Chat → digitar texto → Enter. Sessão nasce corretamente como contexto chat e workspacePath null. O fluxo cliente ainda chama selecionarPermissaoAgir antes de registrar instrução/enviar ao modelo. O servidor recusa esse endpoint em Chat com **409**, mensagem “Conversa Chat não tem permissões de pasta; a permissão permanece em modo manual.” A interface exibe o erro; não executa o envio final /api/agir.

O cliente inicia por default com modo agent no host, embora o composer do Chat mostre Perguntar; o ramo backend força ask. A sequência de pré-chamadas do host não foi adaptada à nova modalidade. As guardas de segurança do servidor não devem ser removidas simplesmente para obter diálogo.

**Correção necessária:** integrar o envio real do Chat ao canal existente sem chamar seletores de autoridade de workspace e sem perder o registro legítimo de instrução humana exigido pelo canal. Conferir também o guard de instruction para que uma correção parcial da permissão não deixe outro bloqueio imediatamente seguinte. Não criar runtime paralelo. Testar UI+cliente+backend juntos, com resposta de modelo sintética na fronteira de provedor; primeiro envio, retomada, nova mensagem, reload e erro preservando o texto. Testes de rotas isoladas com deps mockadas e App com mocks de mode/permission não provam a integração.

Evidências: `browser-c1.mjs`, `browser-resultado.json`, `browser-chat.png`. A resposta de modelo sintética configurada no teste não foi acionada por causa do 409 anterior. Não é timeout de provedor, quota nem credencial ausente.

## C1-R3 — Chat monta automaticamente a raiz global do Explorer (P2)

**Arquivo:** `src/App.tsx`, explorerEnabled e efeito de montagem do módulo.

O cálculo `!landingVisible || !!explorerWorkspacePath` habilita o Explorer para qualquer sessão criada, mesmo Chat com raiz null. Sem pasta específica, o módulo descobre a raiz global do servidor.

**Reprodução no mesmo navegador novo:** após criar Chat sem escolher pasta, ocorreram GET /fs/root, POST /fs/stat, GET /fs/list e POST /git/status sobre a raiz global sintética indicada por FS_TEST_ROOT. O Explorer passou a mostrar essa pasta. As entradas de módulos /src foram excluídas da classificação; são requisições funcionais de FS/Git reais, registradas em browser-resultado.json.

Isso viola a regra explícita da SPEC §4 de não montar FS/Git automaticamente em Chat usando a raiz do servidor. **Não é alegação de que a LLM conseguiu usar ferramentas**: os testes de despacho de tools passaram. O defeito demonstrado é a fiação automática do workbench em contexto sem pasta.

**Correção necessária:** distinguir contexto da sessão e ambiente humano independente do Bairro 1. Criar/selecionar Chat não deve montar ou reatribuir raiz global por fallback; preservar editor/terminal humano de forma explícita conforme os contratos. Cobrir primeira criação Chat, seleção de Chat após workspace, recarga e picker atrasado. A simples ausência de createSessionWorktree não prova ausência de chamadas FS/Git.

## Resultados dos testes entregues

- Contexto servidor **11/11**; execução Chat **4/4**; ChatInput **35/35**; landing **14/14**; migração **2/2**: **66/66**.
- Regressão persistência P-B/P-C: index **19/19**, publicação **22/22**, exclusão **19/19**: **60/60**.
- Quatro testes App C-T05: **4/4** (73 casos não selecionados).
- Total de casos entregues selecionados aprovados: **130**, sem somar repetições.
- Sonda independente de migração: **reprovada**, com artefato persistente e erro funcional comprovados.
- Chrome integrado: defeitos R2/R3 confirmados, zero pageerrors; não se confunde ausência de crash React com sucesso da conversa.
- Tipos app e node: ambos exit 0, logs typecheck-app.log/typecheck-node.log.

Não executada nova ampla/build/lint após os bloqueios; não endossados como resultados próprios os números Debian do relato. Não concluída homologação nativa do picker Windows. Uma seleção inicial de teste App pelo texto C-1 não encontrou casos; a execução válida usou C-T05 e passou 4/4.

## Decisão

Não finalizar C-1 nem avançar para MM-0 com esta versão. Corrigir R1–R3, acrescentar regressões de migração com filhos existentes e envio integrado real de Chat e retestar. Reaproveitar os 130 casos verdes, preservando as garantias P-A/P-B/P-C. Nenhuma correção foi implementada pelo revisor. A memória operacional registra a reprovação; homologação humana não é presumida.
