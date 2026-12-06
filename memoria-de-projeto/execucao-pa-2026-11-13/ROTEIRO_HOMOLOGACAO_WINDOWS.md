# Homologação manual da P-A no Windows

A entrega técnica ainda depende do aceite humano. Use um perfil sintético, separado do aplicativo pessoal. Código na branch `arena`, commits `09a28f3` e `e0b337c`. Não iniciar P-B/P-C neste roteiro.

## Preparar e abrir

No PowerShell, execute:

```powershell
& 'C:/Users/Usuario/Desktop/arena/memoria-de-projeto/execucao-pa-2026-11-13/homologar-pa.ps1'
```

O script cria uma pasta nova `homologacao-<UUID>` nesta área operacional, desvia dados/configurações/home/TEMP, usa Node 26.13.0 e a dependência nativa isolada, inicia um servidor loopback e prepara duas conversas de exemplo. Abra o endereço impresso, normalmente [http://127.0.0.1:5177](http://127.0.0.1:5177). Conserve o terminal aberto. Os testes não exigem alterar a instalação ou encerrar o aplicativo pessoal 5174.

Se a dependência isolada tiver sido removida, prepare-a primeiro com `preparar-native.ps1`, na mesma pasta. Ela instala a versão já usada pelo projeto (`better-sqlite3` 12.11.1) somente na área operacional; não há instalação global. O launcher foi executado e gerou duas conversas sintéticas com sucesso.

## Conferências humanas

1. **Salvar e restaurar:** abra a conversa A, altere seu título ou outro metadado disponível. Aguarde o save e pressione F5. Confira o título, a mensagem de exemplo e a conversa B. Repita alternando entre as duas. Caso envie mensagens, a configuração de provedor do perfil é independente; a persistência da mensagem do usuário pode ser avaliada sem copiar credenciais do perfil pessoal.
2. **Falha temporária:** nas Ferramentas do Desenvolvedor do navegador, ative *Network → Offline*. Faça uma alteração e aguarde o aviso persistente. Volte a *Online*, clique **Tentar novamente** e confira que a mesma conversa foi salva, sem criar cópia. F5 deve conservar o resultado e retirar o aviso resolvido.
3. **Conflito real:** abra o endereço em duas abas com a mesma conversa na mesma revisão. Altere e salve na primeira; depois altere na segunda. A segunda deve avisar sobre a versão diferente. **Salvar uma cópia separada** deve preservar as duas versões, sem derrubar a tela. **Recarregar versão salva** deve pedir confirmação antes de substituir as edições locais. Ao avaliar a cópia, confira que a conversa original continua disponível.
4. **Repetir recuperação:** se uma tentativa de cópia sofrer falha de rede, restabeleça a conexão e repita a ação. Não deve aparecer uma cópia adicional para a mesma tentativa confirmada. A perda exata do ACK, inclusive com F5 entre tentativas, foi provocada automaticamente nos ensaios; não é necessário tentar acertar manualmente esse instante.
5. **Avisos e idioma:** confira os textos de conversa não salva, tentativa em andamento, conflito e cópia recuperada. O aviso deve permanecer enquanto a falha existir. Uma cópia confirmada deve ser visível mesmo se a consulta da origem ou a limpeza do backup falhar. Esses dois últimos casos foram injetados no ensaio automatizado com navegador real.
6. **Hidratação:** uma falha de carregamento da lista deve mostrar o aviso **Não foi possível carregar as conversas salvas**, com a ação de tentar carregar novamente. Conteúdo local recuperável deve continuar visível. A injeção controlada dessa falha foi validada automaticamente.

Anote o cenário, o resultado observado e qualquer divergência; informe se aprova a P-A ou quais ajustes são necessários. Nenhum teste automatizado substitui esse aceite.

## Encerrar e limites

Encerre somente o servidor deste roteiro com Ctrl+C no terminal que o iniciou. Os perfis sintéticos e suas evidências ficam preservados para inspeção; não remova diretórios do aplicativo pessoal.

Reinício após ACK foi ensaiado em processo novo, conservando SQLite/JSONL e reconhecimento da criação. Recuperação automática de interrupção **entre** JSONL e SQLite, diagnóstico parcial por item, tombstone e limpeza retomável de exclusão continuam nas fatias P-B/P-C. Não use a homologação da P-A como aprovação desses recursos ou de M1–M8/MC1.
