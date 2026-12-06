# G — Decisões, divergências e formalização proposta

13/11/2026 · base `6753cb6d015ce37d6b660a40200a12051a928d5b`. Substitui: ponto de retomada operacional E1, não decisões canônicas por edição. **Nenhum canônico alterado.**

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
| D188: conteúdo de anexos transitório; transcript projeta somente metadata | Nova autorização funcional é persistir **o arquivo explicitamente enviado** nos destinos definidos. Propor exceção estreita para blob administrado, mantendo metadata no transcript e conteúdo de chamada transitório. Não ampliar para saídas de shell, segredos, anexos não enviados ou coleta de diretórios. |
| D183 define frame Personalizações e começa restaurado no código | Ampliar o mesmo frame para Configurações e iniciar expandido. Preservar foco/portal/estado e limite de escopo; referências das laterais não são trocadas para 1.146 por consequência. |
| Regras históricas de idioma mantêm textos antigos em inglês | Pedido atual exige mensagens compreensíveis e PT-BR no perímetro observado. Formalizar tradução pontual dos avisos/controles tocados, sem refazer i18n do produto inteiro. |
| Estados/roadmaps históricos de próximas fatias | Registrar nova prioridade como atualização de trabalho, mantendo aceites históricos D186 e pendência de M/MC1. Não renumerar programas/fatias antigos para acomodar o plano. |

D113 (local/same-account), D121 (SO/TOCTOU), D83/D84 (segredos/provedores), D138 (Lixeira/autorizações específicas) e proteção de dados continuam. Chat sem tools é restrição de dispatch; não é sandbox de rede/disco do processo. Limpeza de upload administrado não cria grant genérico para a LLM. Workspaces permanecem sob permissões normais do SO nas operações já contratadas.

## 3. Duas escolhas de proposta ainda precisam ser fechadas

O proprietário já escolheu o comportamento funcional. As escolhas abaixo são consequências técnicas/produto que ainda não estavam definidas; não são pedido para repetir as decisões acima. Há uma recomendação completa em cada SPEC, sem transferir detalhes rotineiros de código ao usuário.

| ID | Recomendação candidata | Consequências/alternativa |
|---|---|---|
| **G1 — Publicação durável e compatibilidade** | Aprovar o caminho da SPEC P: CAS de base/ACK, criação separada de atualização, intenção durável mínima no SQLite existente e tombstone/lifecycle de exclusão; modalidade Chat explicitamente representada no catálogo/DTO. | Fecha janelas demonstradas sem trocar JSONL/banco. Exige migração e testes de crash/rollback; binário/cliente antigos não podem continuar gravando permissivamente. Alternativa de JSONL por geração+ponteiro também é possível, mas muda mais leitores. Não implementar DDL/migração antes desse aceite. |
| **G2 — Primeiro recorte de anexos** | Entregar armazenamento/consumo de texto UTF-8 validado, até 16 MiB por arquivo/lote, com orçamento de modelo separado; binários/PDF/imagem sem suporte ficam recusados honestamente. Publicação exclusiva de arquivo completo, validada no volume Windows de uso. | Compatível com payload textual atual e teto operacional existente, sem extratores/dependências novas. Não é benchmark de limite ótimo nem suporte a qualquer arquivo. Se PDF/imagem/planilha forem obrigatórios já na primeira entrega, especificar adaptador/protocolos/limites antes de implementar, sem fingir que nome de arquivo significa conteúdo lido. |

Aprovar G1/G2 não executa migração e não homologa as fatias. Ainda é necessária autorização explícita para formalizar canônicos e implementar a primeira entrega. As limitações de downgrade e da publicação exclusiva em volumes sem suporte precisam aparecer no plano de homologação.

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

Entregar A–G e estas duas escolhas pendentes para revisão. **Aguardar autorização expressa** antes de editar canônicos, fechar novas decisões arquiteturais ou implementar. Não iniciar P-A automaticamente.
