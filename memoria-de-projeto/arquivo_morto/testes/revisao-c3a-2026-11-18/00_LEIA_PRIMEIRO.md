# Revisão independente C-3a — df86f6d

1. Leia `PARECER_C3A.md` (resultado: reprovada para homologação).
2. Confira `RESULTADO.json`, `OBSERVACOES.json`, `foco/` e `sondas.json`.
3. Corrija a implementação somente quando autorizado pelo proprietário. A análise não alterou código, nove canônicos, branch ou dados reais.

As 13 sondas foram executadas no Windows com Node 26.13.0 e expectativas normativas; ficaram vermelhas porque os comportamentos incompatíveis foram reproduzidos. São adicionais aos 194 testes do foco original (189 passam, 5 falham). Não confundir contagens ou declarar todos verdes. Resultados de build/ampla/E2E Debian são apenas relatados pela Arena e não foram repetidos nesta revisão.

## Reproduzir em outro computador / Debian

Use `executar_sondas.py`, a template portátil e o runtime canônico do checkout. Não copie node_modules/runtime Windows para Linux. Exemplos conceituais com caminhos absolutos da sua máquina:

```sh
python3 /PACOTE/executar_sondas.py --repo /REPO --node /NODE_CANONICO/bin/node --out /home/user/c3a-sondas-revisao
```

```powershell
python 'C:/PACOTE/executar_sondas.py' --repo 'C:/REPO' --node 'C:/NODE_CANONICO/node.exe' --out 'C:/Users/Usuario/c3a-sondas-nova'
```

O diretório de saída deve ser novo e externo ao checkout; o hook de perfil do projeto recusa segmentos ignorados como `.cache`, `dist`, `out`. O runner não instala dependências, não apaga diretórios nem inicia servidor; protege dados pelo desvio de home/paths do hook existente. H10 usa junction Windows; no Linux o tipo junction de fs.symlink produz um symlink de diretório, que cobre a lógica equivalente de escape, sem substituir o gate Windows real.

`sondas.test.ts`/config originais conservam os caminhos exatos da máquina que executou; a template e o runner geram cópias com caminhos adequados sem editar o produto. Não incluir esses paths absolutos como norma do código. H11 usa transporte simulado para isolar o coordenador da landing; as outras sondas usam disco e SQLite reais, handlers diretos onde aplicável, sem alegar E2E browser.

A mensagem sugerida para enviar à Arena está em `MENSAGEM_PARA_ARENA.md`. Ela não foi enviada automaticamente.
