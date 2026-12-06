# Reteste Windows B1/B2 — 14/11/2026

## Encerramento do gate B1 — commit c581bfa

Atualização por `git pull --ff-only origin 0f2e5de2-agente-window` solicitada pelo proprietário. Diff desde ea15659 restrito ao arquivo de teste `reinicioProcessoPb.test.ts` (17 linhas adicionadas, uma removida). **Arquivo original executado no Windows: 6/6 aprovados**, com recuperação real nas duas fronteiras, pré/pós-rename, em processo novo, sem cópia diagnóstica nem alteração local do teste. Log/JSON: `b1-original-c581bfa.log/json`. Mesmos perfis sintéticos, Node e isolamento descritos abaixo. B1 encerrado; B2 e regressão focada aprovados na rodada imediatamente anterior, cujos arquivos de produto não mudaram. **P-B tecnicamente pronta para homologação do proprietário nos cenários verificados.** Não se declara aceite humano automático, merge, teste de dados pessoais ou aprovação global de toda a suíte. Não repetidos ampla/build/tipos porque a atualização muda somente o teste e não surgiu falha nova. Os resultados anteriores abaixo ficam como histórico.

Commit avaliado: `ea15659708723781d4b99e799f9161ae665e328f`, branch remota `0f2e5de2-agente-window`. Clone independente `C:/Users/Usuario/Desktop/arena/revisao-pb-final-2026-11-14`. Código recebido intacto, sem commits/push ou alteração da pasta principal. Node oficial 26.13.0, perfis sintéticos fora do repo, configurações isoladas e preloader HOME; SQLite compatível reaproveitado externamente por alias/preload. Dependências existentes via junction, sem reinstalação. Não remover junctions recursivamente sem verificar alvos.

## Resultado

**B2 passou nos cenários cobertos. B1 ainda requer ajuste na asserção de término.** Nenhuma falha de recuperação do produto foi demonstrada nesta rodada. Não declarar o teste original aprovado com base no diagnóstico externo.

- `publicacaoRecuperavel.test.ts`: **22/22**, incluindo as três regressões B2 (migração na primeira conexão, conflito tipado de identidade e duplicatas legadas preservadas com bloqueio explícito).
- `reinicioProcessoPb.test.ts`: **3 aprovados / 1 reprovado**. Na fronteira pré-rename, a chamada `child.kill('SIGKILL')` foi confirmada, mas o evento de saída retornou `{code:null,signal:'SIGKILL'}`. O helper exige código numérico no Windows e reprova essa forma válida. Na revisão anterior, com outra chamada de encerramento, a forma observada era `{code:1,signal:null}`. Não presumir uma única representação.
- Regressão HTTP/writer/cliente/aviso/recovery: **59/59**.
- Typecheck app e node: **exit 0**.
- Cópia diagnóstica externa do teste: **4/4**, com interpretação aceitando SIGKILL explícito também no Windows, preservando os outros asserts. Confirmadas ambas as fronteiras, intenção e bytes antes/depois da morte, novo processo reconciliador, ACK/revisão e nova gravação. Essa cópia não foi aplicada no repositório.

Correção mínima restante: no Windows, admitir tanto o sinal SIGKILL explicitamente confirmado quanto a forma de término com código numérico sem sinal, sempre condicionada ao pedido de kill aceito, à saída efetivamente confirmada e às provas de fronteira/artefatos/reconciliação já presentes. POSIX continua exigindo SIGKILL. Acrescentar regressão para `{code:null,signal:'SIGKILL'}` no Windows. A recuperação não deve ser enfraquecida para fazer o teste passar.

Escopo de verificação foi focal nos três arquivos alterados desde cd90ea5 e seus consumidores; não repetida a suíte ampla/build nem a prova de navegador anterior, sem alegar gates globais novos. A migração passou nos cenários existentes; o relato diz verificar `unique=1`, mas o código de produção consultado verifica existência nominal do índice em sqlite_master. Isso não reabre o defeito anterior reproduzido (coluna ausente), que está corrigido, nem comprova auditoria exaustiva de schemas arbitrariamente adulterados.

## Evidências

- `b1-b2-windows.log/json`: 25 aprovados e uma falha, arquivos originais.
- `diagnostico-duas-formas.log/json` e `reinicio-diagnostico.test.ts`: prova externa, quatro aprovados.
- `pa-regressao.log/json`: 59 aprovados.
- `typecheck-app.log`, `typecheck-node.log`: sem erros.
- `testar.ps1`, configs e shim externos: reprodução isolada.

Não houve uso de conversas reais, mudança de fonte, canônicos, commit, merge ou push. Nenhum servidor persistente foi aberto; testes encerram seus servidores/filhos próprios. A P-A continua homologada; falta ajustar e executar o teste original B1 para fechar este gate Windows da P-B.
