# Validação e entrega para homologação

Use o runtime de `platform/runtime.json` (na base: Node 26.13.0, npm 11.20.0). Prepare dependências pelo procedimento do repo. Execute no Debian da Arena e forneça comandos portáveis para o Windows. Os wrappers lançam o mesmo runner Node. Os exemplos usam caminhos absolutos e diretórios de saída novos, externos ao checkout; substitua os nomes pelos caminhos reais antes de rodar.

1. `node VERIFICAR_PACOTE.mjs` confere o manifesto.
2. Em worktree limpa na base exata do plano, `node VALIDAR_U1.mjs --repo ABS_BASE --mode baseline --out ABS_BASE_OUT`. Preserve o JSON e o log mesmo se existirem falhas nominais antigas. Infraestrutura quebrada/zero testes não serve de baseline.
3. Na implementação, `node VALIDAR_U1.mjs --repo ABS_IMPL --mode preflight --out ABS_PREFLIGHT` verifica a presença das suítes. Depois rode `node VALIDAR_U1.mjs --repo ABS_IMPL --mode foco --out ABS_FOCO` e `node VALIDAR_U1.mjs --repo ABS_IMPL --mode ampla --baseline-json ABS_BASE_OUT/vitest.json --out ABS_AMPLA`.
4. `node VALIDAR_E2E_U1.mjs --repo ABS_IMPL --out ABS_E2E`. Usar 5218 em loopback e strictPort, processos filhos via process.execPath e navegador local quando necessário via PLAYWRIGHT_CHROMIUM_EXECUTABLE. A spec inicia e encerra seu próprio servidor com o perfil de teste herdado. Sem retry e sem pular critérios.
5. Regressões de provedor, C-2 (landing/seleção e rascunho), C-1 (contexto e ferramentas, com URL 5211) e C-3b (envio/visualização e reabertura). Use specs/launchers existentes, instâncias isoladas e porta de cada suíte. Preservar nomes e resultados separados. Tipos, lint (delta nominal nos alterados) e build de produção no ambiente canônico.
6. Compare nominalmente ampla com baseline do mesmo sistema e runtime. Teste ausente, novo skip, resultado esperado por retry ou erro de infraestrutura são falhas de evidência. Junte capturas de temas/larguras, JSONs dos relatórios, versão/commit, comandos, perfil sintético e limites conhecidos. Nenhum número Debian vale como execução no Windows.

## Entrega para o proprietário

- Informe branch, commit e resumo por requisito. Inclua a matriz T/E com referência a arquivo de teste e evidência. Aponte as falhas prévias e diferenças nominais pelo nome.
- Na homologação manual, abrir de cada entrada, editar dois painéis, alternar e voltar, salvar um, fechar com draft no outro, continuar ou descartar e conferir após reabrir. Verificar tema, modelo escolhido e rascunho da landing, teclado, janela pequena e uma sessão de Pasta.
- Atualize os canônicos existentes (estado, arquitetura/decisão pontual, histórico, roteiro e testes). Deixe o aceite no 08 para manifestação humana. Publique na branch de trabalho e pare para revisão. A etapa seguinte depende de autorização própria.
