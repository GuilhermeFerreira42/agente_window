# C-2 — pacote de execução para a Arena

16/11/2026 · versão 2 · base obrigatória de comparação: `b4785872b87e3fe63ece4f2cb16954013d56a543` · repositório Agent Window.

**Revisão v2 solicitada pelo proprietário:** reproduzir o centro da gravação de 16/11, retirar This Computer (ambiente de desenvolvimento apenas local), colocar seletor real de LLM na posição de Copilot e reorganizar a lateral de sessões conforme a referência, separando Chat sem pasta de conversas por workspace. A v2 substitui o ZIP v1. Ler obrigatoriamente `08_LAYOUT_CENTRO_E_SESSOES.md` junto da SPEC; esta ampliação de apresentação está autorizada, sem novas funcionalidades de automação/extensibilidade.

**Resultado da preparação:** SPEC focal para implementar o centro/composer inicial e a apresentação lateral das sessões sobre C-1 e MM-0 homologadas. Este pacote não contém implementação nem prova de testes futuros. Foi solicitado pelo proprietário para entregar à Arena. Ao receber a ordem de executar, implementar somente C-2, validar e parar para homologação; não avançar para C-3/U-1/MM-I/MM-O. Não fazer merge por consequência da autorização de desenvolvimento.

## O que enviar

Enviar esta pasta C-2 inteira ou o ZIP irmão, junto de acesso ao repositório atualizado. Começar por este arquivo. Código, nove canônicos e contratos públicos do repositório são necessários; o ZIP não inclui dependências, runtime, perfis, dados pessoais ou chaves. Preparar dependências pelo launcher oficial em cada máquina. Se HEAD divergir da base, registrar impacto e preservar alterações alheias; nunca fazer reset/stash automático para obter um cenário conveniente.

Se a execução pela v1 já começou, aplicar esta revisão aos requisitos e ao diff existente, sem apagar trabalho ou reiniciar a branch. Acrescentar as provas da lateral e do desenho 08. O runner v2 exige quatro suítes novas e oito jornadas E2E; não reutilizar o preflight/contagens mínimos da v1 como se cobrissem o escopo ampliado.

## Ordem de leitura

1. No repositório: AGENTS.md, docs 01/02/03, regras 04 e decisões vigentes 05 (D140, D198 e correlatas), gates 09 e aceite 08.
2. `01_SPEC_C_2.md` e `08_LAYOUT_CENTRO_E_SESSOES.md` — escopo, organização visual e comportamento normativo.
3. `02_CONTRATOS_E_TRANSICOES.md` — snapshot do primeiro envio, ACK, seleção e segurança.
4. `03_MAPA_DE_IMPLEMENTACAO.md` — inventário atual, donos e limites de refatoração.
5. `04_MATRIZ_DE_ACEITE.md` — requisitos verificáveis e cenários adversariais.
6. `05_VALIDACAO_E_HOMOLOGACAO.md` e `VALIDAR_C2_WINDOWS.ps1` — gates sintéticos e roteiro humano.
7. `06_EXECUCAO_E_AUTORREVISAO.md`, `07_TEMPLATE_ENTREGA.md` e `REFERENCIAS_E_PRECEDENCIA.md`.
8. Consultar as referências históricas copiadas apenas com a precedência definida. Inventários de 13/11 não descrevem o código atual.

## Estado de partida

- P-A/C-1/MM-0 têm seus aceites próprios registrados. P-B, memória M1–M8/MC1 e demais frentes conservam os estados canônicos; não inferir homologação.
- Correção sem ferramentas Google/LiteLLM já está em `055bbd4` e integra a base. Não reintroduzir `tool_choice` com tools vazio nem grupos Gemini de funções vazios.
- Dívida C1-EXCLUSAO-01 permanece fora de C-2. Timeouts de App da ampla anterior são ressalva registrada, não licença para ignorar falhas novas.
- C-2 não envia arquivos ao modelo nem gera mídia. `+` na landing continua explicitamente indisponível até C-3; nenhuma promessa de upload só por existir metadata.
- App.tsx tem 2889 linhas nesta base. Novas regras e estados de C-2 devem ficar nos donos extraídos. Não transformar esse número em objetivo cosmético: reduzir responsabilidade exige contratos e testes, não mover um monólito para outro arquivo.

## Entrega exigida

Correção autônoma dentro do escopo, provas do caminho real do primeiro envio, autorrevisão adversarial, comparação nominal com baseline no mesmo ambiente, logs externos e documentação honesta. Linux verde é entrega para gate Windows, não homologação Windows. O runner é infraestrutura documental preparada agora; seus testes da futura implementação ainda não foram executados. Contagens virão da coleta real, não de números predefinidos.
