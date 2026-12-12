# Retomada do saneamento do Agente Window

12/12/2026 · Base `1fd9662` · Candidato auditado `d739b5a` · Provas `3c7dc65`. Substitui o roteiro local PILOTO-P1-P3 para esta rodada. O aceite humano de `51e0d8b` cobre T1–T12.

## Comando para o OpenClaude

Abra o terminal na raiz do checkout da branch `retomada/saneamento-p1-p3`. Cole uma única linha.

```text
/goal Leia GOAL.md na raiz e execute a missão inteira, da reprodução das falhas ao reteste no commit limpo. Corrija as causas, preserve os critérios de aceite, registre as provas e entregue os commits locais para revisão em português. Sem push.
```

## Missão e limites

Recupere o piloto P1–P3 e as preferências R1. Preserve R3, R9 e R12 já extraídos. A entrega termina quando o usuário consegue continuar uma conversa sem que uma confirmação antiga interrompa a nova execução, a exclusão respeita os controles atuais e o modo e o modelo sobrevivem à troca de chat e à recarga. A execução deste objetivo autoriza as correções delimitadas abaixo e o trabalho técnico independente até o reteste.

1. Leia AGENTS.md e os canônicos 01, 02, 03, 04, 05 (D140), 06 (spec da próxima rodada), 08 e 09. A memória complementar está na branch [memoria-de-projeto](https://github.com/GuilhermeFerreira42/agente_window/blob/memoria-de-projeto/memoria-de-projeto/ESTADO_ATUAL.md) do mesmo repositório. Se precisar, use outro diretório para ela. Este checkout contém o necessário para executar o piloto.
2. Confira branch, HEAD, sistema, runtime, índice e alterações locais. Confirme a ancestralidade de `3c7dc65`. Use um clone completo para comparar com `1fd9662`. Preserve mudanças alheias. Não aplique a versão do piloto por cima da branch arena. Não faça merge, push, publicação, exclusão de dados reais ou mudanças em permissões, protocolo, terminal humano, Explorer congelado, Lixeira, voz ou multimodal. MM-I segue pausada. MM-O e outros itens R ficam fora desta rodada.
3. Use Windows, Git e PowerShell 7 com o inicializador oficial. A partir da raiz execute `pwsh -NoProfile -File ./verificar.ps1`. O inicializador prepara o runtime e as dependências. Guarde a pasta de resultados em `platform/.cache/piloto/<id>` por rodada. O primeiro resultado esperado é vermelho. Leia cada falha e diferencie erro de ambiente, prova incorreta e defeito funcional. Se a máquina não for Windows, use o inicializador equivalente do projeto e registre a validação Windows pendente.
4. Trabalhe em incrementos reversíveis, com provas focadas antes e depois. Se encontrar um bloqueio real de produto, registre-o e termine as frentes independentes. Não altere regras de produto para obter um teste verde.

## Tarefas verificáveis

### 1. Restaurar as preferências R1

- Reproduza em `src/__tests__/App.test.tsx` os casos de modo por sessão, restauração de Perguntar e par modelo/modo por chat. Na base os três passaram. No candidato faltaram os botões Editar, Perguntar e OpenAI — GPT-5 mini.
- Compare `App.tsx` com `usePreferenciasPorChat.ts`. Investigue assinatura das mudanças pelo React, restauração e chaves de sessão e chat. Prove atualização imediata, isolamento, recarga e par efetivamente enviado. Permissões continuam voltando a manual. Não persista rascunhos ou histórico do compositor.

### 2. Completar a prova de P1

- Confirme que envio, regeneração e retomada de anexo usam `projetarHistoricoDoModelo` real. Em cada consumidor compare o payload completo com histórico não vazio, ordem, IDs, papéis, conteúdo e espaços. Confira o acréscimo da mensagem atual, o corte anterior à resposta regenerada e a origem da retomada.
- Preserve filtros e a exceção de cartão do assistente conforme o canônico 06. Não mude a publicação durável nem a escolha do destinatário.

### 3. Investigar e corrigir a corrida P2

- Use `confirmacaoAtrasada.test.tsx` como prova de regressão. No teste anterior `p2StopContinue.integration.test.tsx`, elimine a resposta aninhada de status e a resolução prematura. O cliente deve receber Response válido com um único campo status de texto. Registre runId e generation no transporte real simulado.
- Faça A atingir o teto, inicie B, clique Parar e espere o primeiro pedido de cancelamento sem responder. Clique Continuar no cartão de A. Confirme que C abriu depois do clique, tem identidade própria e já exibiu seu trecho exclusivo. Só então libere a resposta antiga de B. Repita com cancelled, cancelled_with_effects e pending. Prove que C continua registrada, recebe novo texto e mantém estado, cartões, timers aplicáveis e botão Parar funcional. Verifique também cancelamento legítimo da execução atual.
- No compositor, tente enviar enquanto a chamada HTTP ainda aguarda resposta. Verifique transporte, rascunho e estado antes e após pending. Teste o reuso da promessa para o mesmo controle e a independência de controles diferentes. Invoque diretamente os callbacks antigos onDone, onError e onTeto em casos separados. Frames enfileirados após o teto não exercitam esses callbacks.
- Isole a correção funcional em commit próprio. Em `pararExecucoes.ts` e no coordenador, valide a identidade capturada depois das esperas e antes dos efeitos. Proteja também a conclusão do chat, as mensagens, os cartões e os temporizadores. Preserve o aviso legítimo de efeitos já realizados e o isolamento entre chats.

### 4. Restaurar o contrato de exclusão P3

- Consulte o bloco cancelarExecucoes de App.tsx em `1fd9662`. Capture os pares chave/controle, trate rejeição individual como pending e aguarde todas as respostas. Se qualquer uma ficar pendente, preserve o conjunto. Quando todas forem terminais, remova somente os controles ainda idênticos aos capturados. Cubra already_terminal, dois chats, substituição durante a espera e falhas.
- Preserve o coordenador como único dono do registro. Revise os testes contraditórios em `execucaoDeConversa.p3.test.ts`, especialmente o caso que promete preservar B e exige sua ausência. Mantenha as provas da auditoria. Separe encapsulamento de correção funcional.

### 5. Verificação e entrega

- Repita as suítes afetadas e a bateria completa do verificador. Mantenha os 15 arquivos obrigatórios e os 197 casos ativos iniciais, com os 13 skips históricos identificados de App.test.tsx. Acrescente casos para as lacunas. Não reduza os limites nem silencie falhas. O script também exige árvore limpa para o resultado final. Na preparação dos commits, confira separadamente typecheck, testes, build e diff. Rode o script novamente no último commit.
- Exercite ainda troca de workspace normal, 409 e recuperação de falha (R3), inicialização do Explorer (R9), tema e avisos (R12), dois chats e Parar após Continuar. Use o preview isolado e perfil descartável do canônico 09. Informe exatamente o que foi validado por interface, teste de integração ou inspeção. Não use conversas, arquivos pessoais ou credenciais reais.
- Confira `git diff --stat 1fd9662 HEAD`, índice e arquivos novos. Exclua dos commits graft, .ignore, lockfile da raiz, logs, perfis e relatórios brutos. Corrija apenas o espaço residual das linhas alteradas no piloto. Atualize os canônicos e a memória conforme os resultados. Se a memória estiver em outro checkout, mantenha seus commits separados.
- Entregue SHAs locais, comandos, resultados antes/depois por item, evidências, pendências e roteiro de homologação humana. Resultado automatizado zero é necessário no Windows. Confira manualmente as asserções da matriz. Não declare aceite humano nem avance para outras fatias.
