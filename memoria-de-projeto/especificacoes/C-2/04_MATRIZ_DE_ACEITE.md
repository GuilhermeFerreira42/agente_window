# 04 — Matriz de aceite e provas adversariais

Cada ID exige nome de teste/evidência e resultado na entrega. Não basta citar um describe ou contagem total. C-Txx são IDs da SPEC geral; C2-Txx abaixo são o recorte focal atual. Nenhum teste futuro foi executado ao escrever este pacote.

| ID | Requisito / teste | Resultado obrigatório |
|---|---|---|
| C2-T01 | R01/R05 · layout 08 e Chat default | Faixa superior, título/card/toolbar/dica conforme vídeo; seletor de LLM funcional no lugar de Copilot e This Computer AUSENTE; Chat/Pasta preservados, Chat Perguntar/manual, sem toasts mock |
| C2-T02 | R02 · resize e janela pequena (C-T06) | Mede conteúdo, cresce e limita pela área útil; rolagem interna, toolbar/envio acessíveis em desktop e 800×600/zoom125%; sem valores de layout fictícios em prova visual |
| C2-T03 | R02 · teclado/IME | Enter simples envia uma vez, Shift+Enter quebra linha; compositionstart/isComposing/keyCode229 não enviam; compositionend não gera envio espontâneo |
| C2-T04 | R03 · duplo clique/Enter antes do próximo render | Um create lógico, uma mensagem e um run; locks existem antes do próximo paint |
| C2-T05 | R03 · criação atrasada/falha/cancelamento | Draft e seleção visíveis preservados, sem edição concorrente perdida; erro com retentativa, nenhum sucesso por timer |
| C2-T06 | R03 · sessão confirmada, falha antes do run | Interromper publicação da mensagem ou preparação de modo/permissão; zero provider calls antes do ACK; retry reutiliza sessão/identidade confirmada, sem mensagem duplicada |
| C2-T07 | R04 · par explícito (C-T07) | Clique no seletor SUPERIOR de LLM: dois provedores com labels/modelos iguais, primeiro HTTP vai ao providerId/modelId escolhido. Resumo/atalho inferior espelha a mesma seleção. ModelIds com ':', '/', '%' e Unicode não se confundem; providerIds válidos. Nenhum fallback |
| C2-T08 | R04 · Auto | Default atualizado antes do envio é resolvido pelo serviço atual; Auto não é convertido em seleção explícita pelo menu; explícita não acompanha mudança do default |
| C2-T09 | R04 · catálogo ausente/erro/remoção | Falha tem diagnóstico/retry; seleção removida/desabilitada ou sem chave impede efeito, preserva texto e oferece Provedores; abrir menu não chama inferência nem revela chave |
| C2-T10 | R04/R06 · concorrência de leitura | Resposta velha de catálogo/pastas não vence a nova; fechar/reabrir e trocar geração não aplica resultado ao draft errado |
| C2-T11 | R05 · modos | Em Pasta, cada ID selecionado alcança o modo server-side da PRIMEIRA execução, não só render; em Chat só ask efetivo e os outros têm motivo de indisponibilidade |
| C2-T12 | R05 · permissões (C-T08) | Manual default; allow-all só explícito com aviso e ACK; negação/erro de ACK impede run; sem exclusão automática implícita, grant global/durável ou herança de sessão anterior |
| C2-T13 | R06 · picker e recentes (C-T05) | Cancelamento nulo, erro nativo, pasta inválida/inacessível e retorno tardio preservam seleção/draft/foco; recentes reais, vazio honesto, sem fallback repoRoot |
| C2-T14 | R06/R03 · enviar durante validação | Teste segura a resposta por gate explícito, tenta enviar: aviso + texto preservado + zero create/run; liberar gate e retentar resulta em um fluxo concluído |
| C2-T15 | R06/R10 · contexto imutável | Nova Pasta não muda raiz de sessão existente. POST/PUT/change-workspace forjados e Chat sem raiz preservam C-1; outro chat/sessão não recebe o envio |
| C2-T16 | R07 · anexos/voz/conta | Landing '+' sem upload fica indisponível com motivo; nenhum input File/falso handle ativa parts; voz só comprovada ou indisponível; ações de conta sem serviço não anunciam sucesso |
| C2-T17 | R07/R08 · ações existentes | Provedores/Config abrem tela real atual, retorno atualiza catálogo preservando draft/foco. Não exige o modal U-1 e não cria segunda Personalizações |
| C2-T18 | R08 · acessibilidade (C-T15) | Setas/Enter/Escape/Tab, roving focus quando adequado, aria-expanded/labels, foco de erro e retorno ao acionador; indisponível tem explicação acessível |
| C2-T19 | R03/R10 · primeiro envio real (C-T16) | Browser → criação/publicação → preparação → provider fixture SSE. Captura corpo com texto, par/modo/permissão corretos e ordem dos ACKs; resposta aparece no chat correto |
| C2-T20 | R03/R10 · F5 e isolamento | Após ACK, F5 reabre exatamente uma mensagem e resposta na sessão/chat corretos e seleções pelo dono atual. Outras sessões não mudam; permissão efêmera não vira preferência persistente |
| C2-T21 | R10 · erros remotos e Parar | Fixture 400 de tools, 401, 404 modelo, 429 e falha de stream são honestos; sem troca de modelo/reenvio automático; Parar preserva efeitos confirmados e terminal humano |
| C2-T22 | R09 · arquitetura | Inspecionar imports/contratos e diff: UI pura sem FS/segredos, Casas por barrels, nenhuma nova regra de negócio no App, sem cópias do catálogo ou segundo serviço de sessão. App ≤2889 linhas sem artifícios |
| C2-T23 | R10/R11 · regressão | Persistência/recovery/contexto/Agir/provedores/MM-0 preservados. Baseline ampla no MESMO SO/runtime/config, nomes/status comparados; não importar números de outro ambiente |
| C2-T24 | R11 · entrega e Windows | Testes novos coletados sem skips, typecheck/build e lint sem ocorrência nova, E2E portável e manual Windows. Ambiente indisponível é pendência declarada, nunca “homologado” |
| C2-T25 | R12 · Chat/workspace por contexto | Coleção mista: Chat sem pasta em Chats e sessões de projeto na raiz correspondente. Título Chat/workspace-local/isQuickChat não muda modalidade nem cria acesso FS; item completed não é arquivado automaticamente |
| C2-T26 | R12 · identidade de projeto | Duas pastas diferentes com mesmo basename não se fundem; worktrees mantêm a origem correta e vínculo próprio; labels/IDs de grupo não endereçam outra sessão |
| C2-T27 | R12 · filtros/grupos/ordem | Fixadas/grupos personalizados/filtros/busca/ordenação/capping preservados na projeção de contexto; cada sessão visível exatamente uma vez, sem sumir ativos; DnD não muda raiz/modalidade |
| C2-T28 | R12/R08 · navegação/restauro | Teclado, collapse/expand, subchats, ativo e F5 conservam identidade/contexto; preferências de UI pelo dono atual, sem grants persistidos |
| C2-T29 | R12/R07 · entradas superiores | Nova sessão abre landing real; Personalizações abre uma única instância do modal existente pela entrada superior, sem segunda navegação concorrente. Automações inexistentes não anunciam sucesso |
| C2-T30 | R12/R10 · mutações e concorrência | Renomear/arquivar/restaurar/excluir/retry afetam a sessão certa entre títulos iguais; recusa DELETE mantém item/erro, exclusão confirmada não reaparece após regroup/F5; nenhum grupo visual apaga diretório de projeto |

## Integração browser mínima: oito jornadas

O novo `e2e/c2_centro.spec.ts` usa app/backend reais e provider HTTP local de regras estritas; não é chamada a provedor remoto. Pelo menos estas oito jornadas independentes e assertivas:

1. Chat + par explícito com label ambíguo: primeiro pedido exato, ask/manual, nenhuma ferramenta de workspace; responder e F5 com histórico íntegro.
2. Pasta de teste + modo escolhido + permissão explícita: ACKs antes do provider, raiz correta, sem seleção herdada de outra sessão; leitura segura pelo fluxo real quando aplicável.
3. Validação de pasta atrasada controlada: tentativa prematura recusada com draft preservado; liberar e reenviar, uma criação e um run. Não usar sleep como sincronização.
4. Falha entre sessão criada e preparação/publicação: nenhum efeito antes de ACK; recuperação/retry na identidade existente. Testar também duplo submit no mesmo tick.
5. Modelo explícito removido/desabilitado após escolha: erro e draft, zero provider calls, sem Auto oculto; atualizar catálogo e escolher outro modelo por ação humana permite envio.
6. Teclado/IME/foco e altura em dois viewports; controles fora de escopo indisponíveis com motivo; abrir/retornar de Provedores sem perder draft. Comparação visual com frame fornecido em viewport equivalente, sem afirmar pixel perfeito.
7. Coleção lateral mista com Chat, dois projetos homônimos, worktree legado e grupo personalizado: classificação pelo contexto/raiz, cada ID uma vez; filtrar/selecionar/expandir e F5 sem troca de raiz ou perda de ativo.
8. Ações da lateral no backend real: nova conversa na categoria correta; renomear/arquivar/restaurar e falha controlada de exclusão entre títulos iguais; identidade/lifecycle preservados. Entrada superior Personalizações abre o modal existente sem duplicação.

A Arena pode dividir em mais testes; não pode fundir a ponto de esconder cenário não executado. O teste de arquitetura não se reduz a número de linhas: a revisão humana do diff e o mapa de donos também são parte da entrega. Fixtures devem rejeitar rotas/payloads desconhecidos, não retornar 200 para tudo.

## O que reprova

- Primeiro run com Auto ou modo da conversa anterior apesar da escolha explícita.
- Texto limpo antes da admissão e perdido em erro; retry criando outra sessão ou cobrando novamente sem confirmação humana.
- Enfraquecer guards C-1, permitir tools em Chat ou persistir allow-all para satisfazer um teste.
- Remover assertion, pular cenários/Windows, mudar timeout para esconder falha, bypass VITEST, permissividade do backend fixture ou coleção zero.
- Centralizar estado/fetch/coordenação novos no App, importar internals de outra Casa, criar runtime/store paralelo.
- Declarar anexos/geração/ditado disponíveis sem integração real; usar o erro de modelo externo como motivo para fallback automático.

Falhas anteriores fora de escopo só são tratadas como tais com evidência nominal na baseline; timeouts intermitentes exigem registro bruto e reteste dirigido, sem apagar o resultado inicial.
