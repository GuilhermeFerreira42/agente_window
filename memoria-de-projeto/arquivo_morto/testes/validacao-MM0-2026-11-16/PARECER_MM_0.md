# Parecer técnico independente — MM-0 recebida em 47c9a77

16/11/2026 · Windows · branch `0f2e5de2-agente-window` · implementação `d0e63d8`, documentação `47c9a77`, base `775e4a6`.

## Parecer: REPROVADA para homologação nesta revisão

A organização geral segue a SPEC: domínio puro, tipos únicos reexportados, nenhum payload multipart ativado, App/UI/persistência sem alterações funcionais. O build que sofreu OOM no Debian passou no Windows. Contudo, as funções centrais ainda podem declarar capacidade disponível em situações que a SPEC manda recusar ou considerar desconhecidas. Há também falhas de validação, identidade legada e um teste novo incompatível com Windows. Corrigir os seis achados abaixo antes de homologar.

Nenhum destes achados significa que a UI textual atual começou a gerar mídia, gastar crédito ou perder conversas: o domínio ainda não foi ligado ao transporte. O risco é consolidar contratos incorretos para as próximas fatias. A classificação bloqueia o aceite da MM-0, não invalida a homologação da C-1.

## Resultados realmente executados aqui

| Verificação | Resultado | Evidência |
|---|---|---|
| Quatro arquivos novos da Arena, sem modificar código de teste | **81 passam / 1 falha**, 82 casos | `foco-mm0.json/.log` |
| Sete sondas independentes sobre funções reais | **7 falham**, reproduzindo os contratos incorretos abaixo | `sondas.test.ts`, `sondas.json/.log` |
| Regressão de 11 arquivos do runner | **182 passam / 9 falham / 13 pulados** | `runner-infra-corrigida/regressao.json/.log` |
| Fronteiras na base 775e4a6, checkout isolado | **7 passam / 8 falham**, mesmos oito nomes de fronteira do HEAD | `baseline-fronteiras.json`, `comparacao-fronteiras.json` |
| Exclusão repetida somente com perfil curto | **19/19**, desaparece a nona falha de regressão | `exclusao-perfil-curto.json/.log` |
| Typecheck / build / lint do escopo | **exit 0 em todos**; Vite concluiu em35,15s | `runner-infra-corrigida/{typecheck,build,lint}.log` |

A nona falha inicial era a fixture Git em path de teste longo demais, não defeito da MM-0. As oito falhas de fronteira foram comparadas nominalmente com a base no mesmo Windows; não são atribuídas à Arena por contagem. A suíte ampla não foi repetida: os novos bloqueadores já estavam reproduzidos, e repetir a ampla não os corrige. Não repeti navegador/E2E C-1: a mudança é de domínio e reexports de tipos, e há cobertura de fluxo textual na regressão executada. Evidências Debian da Arena permanecem declarações dela, não resultados locais.

## Achados e correções necessárias

### MM0-A1 — Alto: limite conhecido sem medida permite disponibilidade; pool apaga restrição

**Código:** `platform/apps/workbench-v2/src/domain/multimodal/capacidades.ts:313` e `:387–405`.

**SPEC:** 02 §4, limite/medida necessário desconhecido → desconhecida; pool por interseção conservadora, preservando restrições aplicáveis. D198/H também não permitem eliminar restrição só porque somente um destino a informa.

**Reproduções:** perfil de imagem com `max-bytes=10`, pedido sem medida de bytes → `disponivel`. A verificação só recusa excesso se a medida existe, deixando ausência passar. Em pool com limite10 em um destino e sem a dimensão no outro, pedido sem medida → `disponivel` e `limitesEfetivos:[]`; a interseção filtra dimensões que não estão em todas as listas.

**Correção:** ausência de medida exigida por restrição deve impedir admissão. Ao compor, não descartar limite conhecido de um destino; manter desconhecimento explícito quando faltar prova de algum elegível. Acrescentar negativos para medida omitida e dimensões assimétricas, além do positivo10+20→10 já entregue. Duas sondas independentes comprovam os casos.

### MM0-A2 — Alto: entrada duplicada pode esconder negativa atual

**Código:** `capacidades.ts:264` (`entradas.find`).

**SPEC:** 02 §4, negativa aplicável impede disponibilidade.

**Reprodução:** duas entradas de perfil para a mesma operação/direção/modalidade/representação e mesma identidade: primeira suportada, segunda nao-suportada. Resultado é `disponivel`, pois só a primeira entrada é considerada. Não foi necessário falsificar revisões ou usar dados obsoletos.

**Correção:** rejeitar combinações duplicadas com diagnóstico ou agregar todas as evidências aplicáveis de modo conservador; ordem das entradas não pode ocultar negativa. Provar as duas ordens e conflitos. Não simplesmente escolher a entrada conveniente.

### MM0-A3 — Alto: avaliador público contorna a proteção de pool vazio

**Código:** `capacidades.ts:239–322` vs `:334–343`.

**SPEC:** 02 §4 e T18: pool incompleto/vazio não prova disponibilidade.

**Reprodução:** chamada pública `avaliarCapacidadeEfetiva` com identidade de pool cujo destinos=[] e evidência agregada positiva atual → `disponivel`. `comporCapacidadeDePool` tem a guarda, mas ela não protege a outra entrada pública.

**Correção:** a API pública não deve permitir avaliar pool como deployment individual sem prova dos elegíveis. Pode rejeitar/devolver desconhecido nesse caminho e exigir composição adequada, ou coordenar internamente a prova de todos os destinos. Cobrir avaliador direto e compositor; não deixar o chamador contornar a regra por engano.

### MM0-A4 — Médio: propriedades herdadas são aceitas e incorporadas

**Código:** `contrato.ts:324`; `capacidades.ts:62–69`; `artefatos.ts:138`.

**SPEC:** 02 §1/2, não confiar em protótipos herdados; validação estrita de metadata.

**Reproduções:** `Object.create(alvoValido)` sem campos próprios confirma capacidade disponível. Em artefato com todos os campos obrigatórios próprios, `messageId` herdado é incorporado ao DTO retornado apesar de não ter passado pela validação opcional de propriedade própria.

**Correção:** definir/verificar objeto aceito e ler somente campos próprios em todos os validadores e montagem, inclusive opcionais/identidade/evidência. Não basta ter helper `faltaChave` se a montagem lê o valor herdado novamente. Provar identidade e opcionais herdados, com positivos para objetos de dados válidos. São violações de contrato reproduzidas; não se afirma exploração por JSON remoto no produto atual.

### MM0-A5 — Médio: adaptação não preserva o ID opaco da mensagem legada

**Código:** `mensagens.ts:163`; `EntradaAdaptacaoLegada` em contrato.

**SPEC:** 01 §2.2 e 02 §1: conteúdo e IDs existentes preservados; o partId é que pode ser derivado deterministicamente.

**Reprodução:** identidade `mensagem-legada-real`, índice0, retorna messageId `ac3c35c28cff6c86`. A interface não recebe separadamente o ID original da mensagem e o substitui por hash. A sonda confirma a troca; não se afirma que houve regravação de histórico, pois o adapter ainda é uma visão não ativada.

**Correção:** esclarecer o parâmetro de identidade e preservar explicitamente o ID da mensagem existente, derivando apenas a identidade da parte conforme necessário. Se identidade representar chat/sessão, receber também o messageId real; não chamar novo hash de preservação do ID. Demonstrar vínculo com uma ChatMessage real de fixture e roundtrip dos IDs. Não é necessário criptografar IDs, criar store de mapeamento ou mudar dados antigos.

### MM0-A6 — Médio: novo teste de fronteira falha no Windows por separador

**Código:** `src/domain/multimodal/__tests__/integracao.test.ts:104`.

**Reprodução:** o alvo resolvido usa backslash, mas a fronteira é testada por `alvo.startsWith(MULTIMODAL + '/')`; sete imports internos legítimos são classificados como fuga. É a única falha entre os82 testes novos e não existe na base, pois o arquivo é novo.

**Correção:** usar relação de caminhos portável (`relative`, `sep` e validação de fronteira) ou normalização consistente; manter a rejeição real de import externo. Não remover o assert nem condicionar sua execução a Linux. Reexecutar os quatro arquivos no Windows.

## Errata do runner preparado pelo Codex, separada dos achados da Arena

A primeira tentativa não chegou a carregar nativos: o runner do pacote montava NODE_OPTIONS com caminho Windows interpretado incorretamente pelo parser do Node. Meu diagnóstico inicial de incompatibilidade nativa foi prematuro. Com caminho normalizado, SQLite/PTY carregaram e typecheck/build/lint rodaram. Não foi necessário alias externo ou reconstrução das dependências da Arena.

Também forneci uma pasta de evidências longa que levou a fixture Git a exceder o comprimento aceito. O perfil curto eliminou o problema. Corrigi **somente a ferramenta operacional externa de minha autoria**, normalizando o preload e separando o perfil curto do diretório de logs; código do repositório não foi alterado. Errata e pacote1.1 em `../especificacoes/MM-0/ERRATA_RUNNER_2026-11-16.md`, novo ZIP `../especificacoes/MM-0_PACOTE_ARENA_2026-11-16_v1.1.zip`. A execução final completa do runner1.1 deve acompanhar a correção da implementação; a sintaxe foi conferida, não se reaproveitou o verde de uma versão como se cobrisse outra.

## Escopo preservado e próximo passo

Confirmados: contratos centrais puros, sem novo IO/storage/geração, reexports por tipo nas três casas, nenhuma alteração de App ou UI. Pontos positivos são reais; mutação “tudo disponível” prova sensibilidade de alguns testes, mas não cobre os cenários omitidos acima.

Devolver os seis achados com as sete sondas à Arena e exigir correção + novos testes positivos/negativos, foco Windows e regressão pertinente. Typecheck/build/lint já passaram aqui, mas devem acompanhar a revisão corrigida. Não exigir resolver as oito falhas preexistentes de fronteira como parte de MM-0; manter diagnóstico e comparação. Corrigir somente a nova falha de portabilidade desta fatia.

Não alterei código/canônicos, não fiz commits/push/merge nem avancei C-2/MM-I/MM-O. Produto permanece em47c9a77 com árvore limpa. O worktree-base isolado para comparação foi preservado e seu caminho está em `baseline-path.txt`; usa dependências da mesma instalação por junction, sem banco pessoal. Todos os perfis/dados gerados foram sintéticos; nenhuma inferência paga foi executada.

**Parada:** aguardar decisão/autorização do proprietário. A entrega atual ainda não está pronta para homologação humana da MM-0.