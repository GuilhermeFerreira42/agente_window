# 01 — SPEC focal C-2: centro, composer inicial e lateral de sessões

Status: especificação preparada para execução pela Arena mediante a ordem do proprietário. Base b478587, 16/11/2026. O pacote é específico desta microfatia; a direção G1/G2 e a arquitetura de monolito modular permanecem.

## Objetivo observável

Ao iniciar uma conversa, o usuário escolhe Chat/Pasta, texto, modelo e controles realmente suportados. O primeiro pedido efetivo usa exatamente a seleção admitida, sem depender da conversa anteriormente ativa, de closure antigo ou de timer como confirmação. O mesmo vocabulário e componentes de apresentação são usados no composer inicial e no chat existente, preservando os fluxos deste último. A lateral apresenta Chats sem pasta separados das conversas agrupadas pela identidade real do workspace, conforme o desenho normativo em 08.

## Requisitos normativos

| ID | Exigência |
|---|---|
| C2-R01 | Centro em PT-BR conforme o layout 08: título, faixa superior, card, toolbar e dica; Chat/Pasta e seletor funcional de LLM na posição de Copilot. This Computer ausente; ambiente de programação somente local. |
| C2-R02 | Textarea compartilhado/reaproveitado: cresce com conteúdo até limite útil, depois rola internamente; Enter envia, Shift+Enter quebra linha, IME não envia prematuramente; teclado e foco coerentes. |
| C2-R03 | Primeiro envio serializado: snapshot imutável de texto/contexto/seleção/modo/permissão, persistência e preparação confirmadas antes do efeito remoto. Não perder rascunho nem duplicar sessão/mensagem por clique/Enter/retentativa. |
| C2-R04 | Modelo real via catálogo existente de Provedores. Par providerId/modelId exato; Auto distinto e resolvido pelo serviço atual no início do run. Sem fallback silencioso, inferência de disponibilidade por nome ou chamada paga ao abrir menu. |
| C2-R05 | Modos/permissões equivalentes aos contratos atuais: workspace com ask/plan/edit/agent; Chat só ask/manual efetivos nesta versão. Não exibir uma seleção que o servidor silenciosamente transforma em outra. |
| C2-R06 | Escolha de pasta/recentes reais, cancelamento, validação e respostas atrasadas preservam contexto e draft. Nenhuma raiz implícita em Chat nem mudança de raiz de conversa já criada. |
| C2-R07 | Cada controle da superfície alterada funciona ou está indisponível com motivo. Sem toasts mock, conta fictícia, Autopilot ou nova voz/upload. |
| C2-R08 | Menus acessíveis, estados loading/erro/pending honestos, viewport pequeno sem controles inacessíveis. Foco retorna ao acionador de menu/picker. |
| C2-R09 | Monolito modular: App só compõe; reusar donos de Provedores, Agir, sessões, persistência e shell. Uma fonte de verdade por estado, nenhuma API/store paralelo. |
| C2-R10 | Compatibilidade P-A/P-B/P-C/C-1/MM-0, Chat sem tools, limites, cancelamento, escolha exata e segurança já existentes. Nada de VITEST bypass ou fixtures que aceitam qualquer rota. |
| C2-R11 | Gates Linux e Windows distinguíveis, baseline nominal, testes integrados com backend controlado e homologação humana individual. Nenhuma chamada real/paga sem autorização específica. |
| C2-R12 | Lateral de sessões conforme 08: Chats sem pasta e grupos por workspace real, navegação/ações atuais preservadas, sem colisão por nome, duplicação de sessões, migração de modalidade ou novo gerenciador. Personalizações usa a entrada/serviço existentes na posição superior de referência. |

## Recorte da experiência

### Landing e texto

Manter chassi, Explorer/terminal/abas e modalidade C-1; a apresentação lateral de sessões é a exceção de escopo autorizada e delimitada em 08. Substituir Copilot obrigatoriamente pelo seletor funcional de LLM na mesma região superior, usando catálogo existente e uma única seleção provider/model/Auto; informação estática não satisfaz. Retirar This Computer sem remover Chat/Pasta. A restrição local é de workspace/ambiente de programação: APIs de IA remotas já configuradas continuam permitidas pelo fluxo atual. Não adicionar seletor de harness. Texto curto de orientação em PT-BR, coerente com o modo efetivo. O `+`, quando visível na landing, fica desabilitado com explicação de que anexos ainda não estão disponíveis. Ditado na landing pode reutilizar implementação existente apenas se suportada e comprovada na plataforma-alvo; por padrão de entrega segura, deixar indisponível com motivo se essa prova não existir. Não criar pipeline de voz.

A altura 50–200 px encontrada em ChatInput é ponto inicial de reuso, não medida oficial do VS Code. Limitar também pela área útil em janela pequena; não esconder envio/seletores. Tokens atuais de tema, sem cores novas hardcoded ou overlay fixo que escape do layout. Comparação em 1872×1080 e em 800×600, além de zoom 125%; diferenças de adaptação devem ser descritas. Referência de centro não autoriza redesenhar laterais.

Rascunho sem texto não envia. Preservar o tratamento textual atual de espaços nas bordas; conteúdo interno Unicode/CRLF não deve sofrer novas alterações na C-2. Não alterar globalmente a semântica de anexos antigos do ChatInput ao extrair apresentação. Mensagem só de mídia continua fora desta fatia.

### Modelos

Catálogo e credenciais pertencem a Provedores. Reusar carregarEstado e seus tipos, tokens opacos exatos e resolução P18/selecionarAlvo já existentes. Mesmo label em dois provedores não é a mesma opção. Auto continua Auto e não vira seleção explícita por renderização.

Atualizar catálogo ao abrir seletor e ao retornar de Provedores/foco pertinente; resposta antiga não sobrescreve catálogo novo. Falha de leitura deve ter erro/retentativa: não apresentar lista vazia como sucesso nem converter escolha explícita para Auto. Modelo removido/desabilitado continua selecionado com indisponibilidade clara até escolha humana; credencial não revelada nunca é copiada para o composer. Alteração de default antes de um envio Auto segue o resolvedor atual; seleção explícita não acompanha o default.

### Modos e permissões: resolução de divergência da SPEC geral

A SPEC C de 13/11 sugeria Perguntar/Planejar em Chat. O código C-1 homologado impõe ask no servidor e na preparação de execução quando a raiz é nula. **Esta C-2 preserva o contrato efetivo C-1:** Chat começa em Perguntar, manual; Planejar/Editar/Agente e Permitir tudo ficam indisponíveis com motivo e orientação de iniciar nova conversa com pasta. Não implementar um modo Chat novo nem uma escolha Plan que continue executando Ask sem aviso. Esta decisão de recorte evita ampliar silenciosamente o contrato de segurança; habilitar Planejar em Chat é evolução separada.

Em Pasta, permitir os quatro IDs atuais; reusar a preparação e autoridade server-side. Default de Pasta preserva Agente atual e permissão Manual. “Permitir tudo” só por escolha explícita e aviso existente; não selecionar exclusões automáticas por consequência, não criar grant durável/global e não herdar permissão de outra sessão. Falha na confirmação da permissão impede run; permite corrigir/retentar sem perda. “Interativo” pode aparecer como estado, nunca como falso botão de autonomia.

### Pastas e ações

Chat default não inicia FS/Git/shell/worktree. Pasta exige raiz real validada. Recentes vêm das portas atuais; vazios são exibidos como vazios, sem lista de data.ts. Cancelar picker não limpa texto/seleção; erro nativo permite fallback manual atual com mensagem honesta. Mudança na landing afeta somente draft; sessão criada mantém raiz/modalidade imutáveis. Uma escolha/pesquisa antiga que chega depois não muda o draft atual.

Configurações/Provedores continuam abrindo as superfícies reais atuais. **O modal unificado é U-1, não C-2.** O trecho da SPEC geral que cita esse modal é destino futuro; não criar modal concorrente para cumprir esta fatia. A entrada Personalizações pode ser reposicionada na lateral conforme 08, abrindo o mesmo modal existente, sem duplicá-lo. Ações Perfil/Conta/Sair sem serviço, se expostas pela superfície tocada, ficam indisponíveis ou são retiradas, sem login fictício. Não iniciar refatoração geral da barra/shell fora do centro e da lateral de sessões autorizados.

## Fora do escopo e dependências

Upload, arquivos/artefatos persistentes, anexos prontos, renderers, codecs MM-I/MM-O, jobs, APIs de imagem/áudio/vídeo, MCP/plugins, migração de memória e dívida de exclusão. Não reescrever JSONL, revisões, mutações ou consentimentos. Reusar MM-0 sem ativar parts na persistência. A indisponibilidade de um modelo no Google não se corrige escolhendo outro destino automaticamente.

Não prometer zero defeitos por ter SPEC. A entrega precisa evidenciar cada critério e corrigir falhas dentro desta C-2 antes de pedir aceite; ausência de Windows é limite ambiental declarado, sem alegar homologação.
