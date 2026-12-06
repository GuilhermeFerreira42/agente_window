# Validação portátil — Debian e Windows

## Princípios

Usar Node/npm exatos de `platform/runtime.json`, instalação por lockfile e perfil descartável fora do checkout e de segmentos ignorados pelo watcher. Sem contas/chaves/modelos/dados reais. O runner limpa variáveis de credenciais herdadas para a execução e injeta `test-profile.cjs`; não imprime segredos. Não apaga saída anterior nem escolhe outra porta silenciosamente.

Os scripts `.sh`/`.ps1` são wrappers do **mesmo runner Node**, não suítes diferentes. A Arena executa Debian; o proprietário/Codex executa Windows. Nenhum verde Linux equivale a verde Windows. Não copiar node_modules nem usar Node do sistema diferente do canônico. Não executar os comandos abaixo com placeholders literais.

## Ordem operacional

1. `node VERIFICAR_PACOTE.mjs` no pacote: confere SHA de todos os arquivos. Não prova a implementação.
2. Criar baseline limpa no commit exato do plano, em worktree/cópia isolada, instalar dependências canônicas. Rodar `VALIDAR_C3B.mjs --repo ABS_BASE --mode baseline --out ABS_NOVO_BASE`. A suíte pode sair 1 por falhas prévias: preservar relatório/nominais; erro de runtime, suíte não coletada e processo interrompido não são baseline válida. Não comparar com números de outro SO.
3. Na árvore de implementação, `--mode preflight` confere arquivos e falha se C-3b ausente. Depois `--mode foco`, que exige os critérios nas suítes específicas e nenhum skip nas suítes novas; skips legítimos das regressões devem ser nominais, declarados e comparados na ampla. Falhar agora, antes da implementação, é o resultado esperado; não significa que os testes foram executados.
4. `--mode ampla --baseline-json ABS_BASE/vitest.json` compara nomes exatos, runtime/SO/arquitetura/base e hash do relatório. Resultados novos pulados/falhas e suítes ausentes bloqueiam; falhas resolvidas são relatadas. Não passar `--passWithNoTests`, quarantine nem flag que desligue o protocolo real.
5. `node VALIDAR_E2E_C3B.mjs --repo ABS_IMPL --out ABS_NOVO_E2E` executa Playwright isolado, sem retry, porta 5216. A spec deve iniciar/parar seu servidor com strictPort, usando somente o perfil herdado. Chrome/Chromium pode ser apontado via `PLAYWRIGHT_CHROMIUM_EXECUTABLE`; nunca instalar browser em silêncio dentro de produção. O runner verifica as 12 jornadas passadas, sem flaky/skipped e sem erro global. Run parcial não vale como 12/12.
6. Regressões integradas obrigatórias: C-3a (15 jornadas na base), C-1 (6), C-2 (17), pelos scripts/specs existentes com perfis próprios. Confirmar contagens atuais no código antes de afirmar números; não esconder falha E2E atrás de execução filtrada. Não tocar servidor de uso 5174.
7. Tipos/build oficiais e lint nominal dos alterados vs a mesma base. Mesmo runtime/ambiente; build OOM exige diagnóstico e ajuste de limite de processo compatível, sem modificar produto. Ampla não substitui build, mídia real ou homologação.

## Exemplos dos wrappers

```sh
# node no PATH deve ser o runtime canônico do checkout
sh VALIDAR_C3B.sh --repo /home/user/agente_window --mode foco --out /home/user/c3b-foco-001
node VALIDAR_E2E_C3B.mjs --repo /home/user/agente_window --out /home/user/c3b-e2e-001
```

```powershell
# use node.exe canônico ou ative-o no PATH antes
./VALIDAR_C3B.ps1 --repo C:/caminho/agente_window --mode foco --out C:/c3b-foco-001
node ./VALIDAR_E2E_C3B.mjs --repo C:/caminho/agente_window --out C:/c3b-e2e-001
```

Repetir os mesmos gates Windows em perfis novos. Processos filhos usam `process.execPath` e caminhos nativos (não `new URL('C:/...')`); confirmar saída do filho sem depender de SIGSTOP ou representação POSIX de SIGKILL. Lixeira injetada nos testes; nunca remover arquivo real do usuário. Junctions/case/path separadores e streams abortados exigem prova local.

## Entrega dos gates

Guardar comando, HEAD, plataforma, versão, início/fim, exit, pass/fail/skip, erro de coleta/runtime e relatório JSON original. Para E2E incluir traces de falha, screenshots dos dois temas e tamanhos e hashes de downloads. Contagem do ID é checagem de completude, não substitui inspeção das asserções. O runner não certifica semântica dos testes, qualidade visual, ausência de bugs nem autorização de publicação.
