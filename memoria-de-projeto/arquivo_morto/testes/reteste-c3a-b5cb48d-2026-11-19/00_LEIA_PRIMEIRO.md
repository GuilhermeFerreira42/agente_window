# Revisão b5cb48d

Comece por `PARECER_B5CB48D.md`: as correções anteriores passaram no Windows; resta U4, falha de registro inicial da identidade que duplica cópia no retry. Não é nova fase ou requisito adicional.

`RESULTADO.json` contém revisão/contagens. `OBSERVACOES.json` registra o comportamento sintético; `sondas.json` tem oito aprovadas e U4 vermelho. Foco204/204, anexos+borda85/85 e E2E10/10 foram executados nesta revisão.

Para reproduzir em Debian/outra máquina sem editar o produto, use `executar_sondas.py` com a template local e Node canônico. O diretório de saída deve ser novo, externo ao checkout e sem segmentos ignorados pelo watcher. Não usar dados reais.

```sh
python3 /PACOTE/executar_sondas.py --repo /REPO --node /NODE_CANONICO/bin/node --out /home/user/c3a-u4-revisao
```

```powershell
python 'C:/PACOTE/executar_sondas.py' --repo 'C:/REPO' --node 'C:/NODE_CANONICO/node.exe' --out 'C:/Users/Usuario/c3a-u4-novo'
```

O runner gera código/config externos com paths adequados, usa o hook de perfil do projeto, não instala dependências nem apaga diretórios. U4 é uma injeção de falha SQLite com arquivos reais e reabertura de conexão, não E2E/browser/kill. As fontes originais desta revisão preservam os paths Windows utilizados; use a template para transferir.

`MENSAGEM_PARA_ARENA.md` é uma sugestão para encaminhamento pelo proprietário, não uma mensagem já enviada nem autorização para o revisor implementar. Código/canônicos/aceite não foram alterados pelo revisor.
