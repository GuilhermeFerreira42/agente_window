# Validação Debian e Windows — sem dados reais

O runner principal é Node puro e funciona nos dois sistemas. `.sh` e `.ps1` apenas o chamam. Usar Node/npm exatos de `platform/runtime.json` (base: 26.13.0/11.20.0) e dependências nativas reconstruídas para esse runtime. Não copiar node_modules de outro SO nem inicializar framework. Não contornar ABI ou OOM mudando código de produto.

## O que o runner faz

`VALIDAR_C3A.mjs` modos `preflight`, `baseline`, `foco`, `ampla`. Usa CLI local do Vitest, argv sem shell, perfil descartável externo novo por execução, hook test-profile existente, paths de dados desviados e ambiente de credenciais removido. Não instala dependências, não altera branch, não cria worktree nem faz limpeza recursiva. Logs/JSON ficam em `--out` externo, que deve ser novo. Não executa provedores reais. **O runner não homologa nem substitui E2E/build/lint/análise de qualidade.**

- preflight: runtime, arquivos exigidos e spec E2E; implementação ausente reprova. Antes de implementar, essa reprovação é esperada.
- baseline: exige HEAD exatamente na revisão base do plano e árvore rastreada limpa; roda ampla e guarda falhas/skips nominais. Pode terminar com código 1 pelas falhas registradas, sem ocultá-las.
- foco: exige arquivos novos e antigos, roda perímetro e recusa critério T ausente, falho ou pulado.
- ampla: exige JSON de baseline e metadados do próprio runner, mesmo Node/SO/arquitetura, base do plano; compara falhas e skips nominais, registra novas/resolvidas. Novas falhas ou novos skips reprovam; antigas não são “corrigidas” no escopo por conveniência. Falha de infraestrutura/nenhum teste coletado também reprova.

## Comandos equivalentes

Em Debian, `node` abaixo é o executável canônico ativado pelo inicializador do projeto; no Windows pode usar o caminho explícito `platform/.runtime/node-v26.13.0-win-x64/node.exe`. Substitua REPO/PACOTE/SAIDA por caminhos absolutos da máquina, sem copiar paths de outro SO. Saídas e worktrees ficam fora do repo; nomes curtos sem `.cache`, `node_modules`, `dist`, `out` ou outro segmento ignorado pelo watcher.

```sh
node /PACOTE/VALIDAR_C3A.mjs --repo /REPO --mode preflight --out /home/user/c3a-preflight
node /PACOTE/VALIDAR_C3A.mjs --repo /BASELINE --mode baseline --out /home/user/c3a-base
node /PACOTE/VALIDAR_C3A.mjs --repo /REPO --mode foco --out /home/user/c3a-foco
node /PACOTE/VALIDAR_C3A.mjs --repo /REPO --mode ampla --baseline-json /home/user/c3a-base/vitest.json --out /home/user/c3a-ampla
```

```powershell
& 'C:/CAMINHO/node.exe' 'C:/PACOTE/VALIDAR_C3A.mjs' --repo 'C:/REPO' --mode foco --out 'C:/Users/Usuario/c3a-foco'
```

Antes de alterar a implementação, a Arena cria worktree isolada na base do plano, prepara dependências pelo procedimento vigente do projeto e coleta baseline ampla/lint. `git worktree add --detach <externo> <base>` é sugestão de operação da Arena autorizada a implementar, não comando executado nesta preparação. Não mover/apagar checkout do usuário ou reaproveitar dados reais. Se a base mudou legitimamente, reconcilie o pacote e registre novo SHA antes de comparar.

## Gates adicionais obrigatórios da implementação

1. Typecheck e build pelos scripts reais do workspace. Lint JSON baseline/current comparando path/regra/posição normalizados; não só total. Registrar versões e flags idênticas. Build pode precisar limite de heap declarado; não omitir OOM.
2. Runner E2E C-3a nos dois SOs a ser entregue pela Arena, reutilizando convenções de `platform/scripts/e2e-c1.*`/`e2e-c2.*`, porta isolada **5214**, bind 127.0.0.1, dados sintéticos, Chrome local/Playwright já instalado. Não usar 5174 nem matar processo alheio. Limpar somente filhos que criou e confirmar saída.
3. Executar E01–E10, C-1 e C-2 completos, sem retries que escondam flake; lista de jornadas e JSON/capturas como evidência. Não mockar filesystem/HTTP de upload nas jornadas que os provam. Validar presença e status dos dez IDs no relatório, não apenas exit 0.
4. Testes reais de kill/reinício, fronteiras controladas, reservas e bytes pós-reconciliação. Medição de stream/limites, disco cheio simulado e publicação divergente. Cobrir Windows real separadamente.
5. Comparação ampla nominal mesma base/ambiente. Falhas de base devem ser mostradas pelo nome e log, não “legadas” por alegação. Declarar diferenças Linux/Windows e skips. Nenhuma simulação de win32 substitui execução Windows.

Não há execução futura de C-3a validada neste pacote. O relatório de preparação informa apenas checks dos documentos e do runner. Gate não disponível fica **pendente**, nunca verde por ausência. Antes de aceitar, o proprietário recebe comando único de validação Windows preparado e testado pela Arena no que seu ambiente permitir, com dependências e esperados claros; não exigir que ele invente testes.
