# Reteste C-3a — reentrega 554f400

Comece por `PARECER_REENTREGA_C3A.md`. O pull foi executado, o código não foi corrigido pelo revisor e não houve commit/push. O resultado ainda é reprovado para homologação; há avanços confirmados e cinco novas reproduções de falha de dados/concorrência.

`RESULTADO.json` registra contagens e revisão. `OBSERVACOES.json` contém os resultados sintéticos das cinco sondas. `foco/`, `probes-originais.json`, logs e evidências E2E preservam as execuções Windows. E2E inicial falhou em E05, os cinco seguintes foram executados separados e passaram; E05 passou isolada. Não apresentar essas execuções como uma única bateria 10/10 verde.

## Reproduzir as sondas sem editar o produto

`executar_sondas.py` usa a template portátil para gerar teste/config externos, com desvio de dados/home pelo hook do projeto. Node precisa ser o canônico de `platform/runtime.json`. A saída é nova, externa ao checkout, sem segmentos ignorados pelo watcher. Nenhuma dependência/framework é instalada ou iniciada pelo script. Não use perfil ou arquivos reais.

```sh
python3 /PACOTE/executar_sondas.py --repo /REPO --node /NODE_CANONICO/bin/node --out /home/user/c3a-reteste-sondas
```

```powershell
python 'C:/PACOTE/executar_sondas.py' --repo 'C:/REPO' --node 'C:/NODE_CANONICO/node.exe' --out 'C:/Users/Usuario/c3a-reteste-novo'
```

Os arquivos originais de sondas/config preservam os paths da máquina que os executou; use o runner/template para adaptar paths em outra máquina. As cinco sondas devem reprovar antes de corrigir e aprovar depois, sem enfraquecer as expectativas. São testes de funções de servidor/disco/SQLite reais, não E2E browser.

`MENSAGEM_PARA_ARENA.md` é sugestão de encaminhamento; não foi enviada automaticamente e não constitui autorização de implementação já concedida ao revisor. A SPEC original permanece vigente, sem novos requisitos de produto nesta revisão.
