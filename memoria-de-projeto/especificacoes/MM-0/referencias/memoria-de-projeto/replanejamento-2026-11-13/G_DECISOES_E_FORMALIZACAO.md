# G — Decisões, divergências e formalização proposta

13/11/2026 · base `6753cb6d015ce37d6b660a40200a12051a928d5b`. Substitui: ponto de retomada operacional E1, não decisões canônicas por edição. **Nenhum canônico alterado.**

**Revisão G1/G2:** pedido `613d5f39-f283-4e54-a33a-fa96fb409fb4/Texto colado.txt`, lido integralmente. G1 aprovada com condições; G2 anterior substituída por direção multimodal aprovada. Revisão anterior preservada em `historico-pre-aprovacao-G1-G2/`. Não há autorização de implementação ou edição canônica.

## 1. Já decidido pelo proprietário — não perguntar novamente

1. Extensibilidade adiada, preservada; prioridades persistência → centro → Configurações → discussão futura → eventual E1–E6.
2. Rodada somente investigação/requisitos/SPEC/planejamento; sem implementar, instalar dependências, executar destrutivos, migrar dados reais ou atualizar os nove canônicos.
3. Chat permanece Chat; workspace permanece na pasta original. Nova pasta exige nova conversa. Backend verifica modalidade e não escolhe raiz implícita para Chat.
4. Upload workspace vai a `uploads` da raiz original e permanece ao excluir conversa. Chat usa área privada no diretório de dados do produto, por conversa; arquivo preserva, exclusão limpa somente exclusivos, referências compartilhadas são respeitadas.
5. Anexo não concede acesso à pasta de origem nem direito sobre original. Texto com caminho não é upload ou autorização de leitura.
6. Centro inspirado no VS Code recente, limitado ao fluxo útil local; nenhum seletor cloud/remoto/WSL. Modelos vêm dos provedores reais, seleção explícita não é substituída por Auto.
7. Entrada Configurações, modal grande inicialmente expandido, menu lateral e conteúdo; reaproveitar as telas, sem segunda Personalizações e sem serviços futuros falsos.
8. Arquitetura/monolito modular/Bairro 1 sem IA/offline, donos e contratos existentes preservados. Homologação é do humano; E1 e M1–M8/MC1 não recebem aceite implícito.

Falas exploratórias nos vídeos sobre manter separado, reduzir modos ou “só conversar” são contexto histórico de formação do pedido. O texto consolidado é a instrução atual; transcrição automática não substitui decisões escritas.

## 2. Divergências com os canônicos e substituição pontual recomendada

| Regra antiga/evidência | Decisão nova e alcance da substituição proposta |
|---|---|
| D151 §2, 04 regra 8 e Fatia 15: Configurações/Provedores exclusivamente no editor moderno | Modal unificado passa a ser o destino desses conteúdos. Registrar exceção/substituição **somente para Config/Provedores/Personalizações**; Browser, código, Changes e controlador moderno de abas permanecem. Não apagar D151 nem remover rollback E15-d. |
| D182 RF-C e 04 operação de troca de workspace; código `/api/session/change-workspace` | Proibir troca depois da criação. Seleção de pasta é draft ou nova conversa. Preservar validação/picker e negar endpoint direto, não apenas retirar menu. Legados mantêm vínculo persistido. |
| Tipo Session/SQL exigem workspace; criação vazia usa repoRoot | Modalidade Chat explícita sem raiz; remover fallback no fluxo novo. Diretório privado de anexo não substitui workspace. Não inferir Chat pelo título antigo. |
| D188: conteúdo de anexos transitório; transcript projeta somente metadata | Exceção explícita para uploads administrados e artefatos multimodais recebidos do modelo, associados à conversa e preservados para reabertura. Transcript guarda partes/handles/metadata, não buffers brutos ou credenciais. Não ampliar para shell, microfone não enviado ou coleta de diretórios. |
| D183 define frame Personalizações e começa restaurado no código | Ampliar o mesmo frame para Configurações e iniciar expandido. Preservar foco/portal/estado e limite de escopo; referências das laterais não são trocadas para 1.146 por consequência. |
| Regras históricas de idioma mantêm textos antigos em inglês | Pedido atual exige mensagens compreensíveis e PT-BR no perímetro observado. Formalizar tradução pontual dos avisos/controles tocados, sem refazer i18n do produto inteiro. |
| Estados/roadmaps históricos de próximas fatias | Registrar nova prioridade como atualização de trabalho, mantendo aceites históricos D186 e pendência de M/MC1. Não renumerar programas/fatias antigos para acomodar o plano. |

D113 (local/same-account), D121 (SO/TOCTOU), D83/D84 (segredos/provedores), D138 (Lixeira/autorizações específicas) e proteção de dados continuam. Chat sem tools é restrição de dispatch; não é sandbox de rede/disco do processo. Limpeza de upload administrado não cria grant genérico para a LLM. Workspaces permanecem sob permissões normais do SO nas operações já contratadas.

## 3. G1/G2 — direções aprovadas e condições

Não há mais pedido para fechar G1/G2 como alternativas. G1 foi aprovada com condições; a G2 anterior não foi aprovada como definição geral e foi substituída. Não pedir aprovação por extensão nem interpretar isso como autorização de extratores/serviços adicionais.

| ID | Decisão do proprietário | Consequências técnicas |
|---|---|---|
| **G1 — Aprovada com condições** | Manter SQLite/JSONL, versões, confirmação durável, recuperação e proteção contra recriação tardia. Preservar dados/contratos, testar migração/recuperação em sintéticos e não declarar o incidente pessoal resolvido sem validação. | SPEC P é candidata técnica dentro da direção aprovada. Nenhuma migração real nesta rodada; provas/compatibilidade antes da execução autorizada. Aprovação não cria tabela nem comprova correção. |
| **G2 — Nova direção aprovada** | Entrada/saída multimodal independente de provedor/modelo; armazenar qualquer formato, sem whitelist arbitrária, sujeito a tamanho/integridade/disco/segurança. Transmitir e apresentar conforme capacidade efetiva. | UTF-8/16 MiB retirados como regra geral. H define partes, artefatos, input/output, representações, restrições, adapters progressivos, renderers e lifecycle. Sem conversão/extração/serviço implícito; centro não depende de todos os codecs simultaneamente. |

G1/G2 não executam migração nem homologam fatias. A atividade agora autorizada é somente atualizar SPECs/matriz/dependências/plano com investigação multimodal. Evidências e fontes em H. Não há impedimento arquitetural geral comprovado ou nova decisão de produto indispensável para concluir esta revisão; os contratos e plano atualizados aguardam avaliação antes de implementação. Quotas, compatibilidade, volume e acesso ao deployment serão demonstrados por subentrega, sem fingir suporte por marca/protocolo.

## 4. Escolhas técnicas resolvidas na proposta

Sem decisão humana adicional para cada detalhe: reusar o modal/views/portas atuais; tema no dono existente; UUID para novas identidades; legados workspace preservados sem conversão por label; recents/picker locais existentes; quatro modos preservados onde aplicáveis, Chat sem tools com Perguntar/Planejar; ações fictícias de conta/voz sem falsa disponibilidade; salvar por painel sem transação global; nenhuma implementação de categorias futuras. Limpeza de privados finais recomenda a Lixeira existente, sem exclusão permanente nova. Discussão prioridade 4 não tem conteúdo e não recebe SPEC inventada.

Estas escolhas são candidatas da SPEC inteira, não fatos de implementação; revisão do proprietário pode ajustá-las. Riscos/incidente pessoal ainda não confirmados são lacunas de evidência, não motivo para pedir aprovação de uma solução especulativa como se a causa estivesse fechada.

## 5. Mapa de formalização futura nos nove canônicos

Após aprovação e autorização específica, propor registro consistente, sem criar décimo documento:

| Canônico | Alteração proposta, não executada |
|---|---|
| 01 | Atualizar referência de retomada/prioridade e ponte para decisões, mantendo nove documentos e precedência |
| 02 | Visão de Chat local sem pasta e Settings unificado, sem prometer capacidades futuras |
| 03 | Estado desta investigação/etapa autorizada e próximos gates; não marcar implementação ou homologação |
| 04 | Contexto discriminado/imutável, armazenamento de anexos, publicação recuperável e exceção de apresentação ao editor; manter limites do SO |
| 05 | Registrar decisões novas como substituições pontuais das regras indicadas, preservando o texto/histórico antigo; numeração só após conferir a última decisão vigente |
| 06 | Incorporar SPECs/entregas aprovadas e nova prioridade, conservar E0/E1 operacionais adiadas e demais dívidas sem renumeração |
| 07 | Entrada histórica desta mudança de direção e resultados concretos; sem copiar SPEC inteira ou alegar testes não feitos |
| 08 | Roteiros humanos P/C/U aprovados, com status pendente até manifestação do proprietário |
| 09 | Ambiente/comandos de reprodução, provas sintéticas, hashes, limites e comparação de regressão; mídia/evidência bruta continua externa |

## 6. Extensibilidade preservada e impacto da retomada

Não alterar os relatórios E0, confronto complementar ou SPEC E1 já entregues. Eles continuam candidatos históricos válidos em sua base, com A1–A5 pendentes. No retorno à extensibilidade, conferir:

- Novo modal é o host de Personalizações; nenhuma segunda interface.
- Raiz imutável reduz fluxos de troca de workspace, sem permitir reaproveitar concessão entre novas sessões.
- Persistência de sessões estabilizada não significa que preferências de extensibilidade já tenham migrado para SQLite.
- Upload/conteúdo de anexo não vira skill, memória de projeto ou permissão de tool.
- MCP/Ruflo/plugins continuam opcionais/futuros e não entram por causa das categorias do menu.

## 7. Parada

Entregar A–G revisados e H/matriz multimodal. As direções G1/G2 já estão aprovadas. **Aguardar autorização expressa** antes de editar canônicos ou implementar os contratos técnicos. Não iniciar P-A ou adapters automaticamente.
