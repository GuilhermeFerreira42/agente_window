# 05 — Validação e homologação C-2

## Ambiente e baseline

Preparar Node/npm/dependências pelos launchers oficiais e runtime.json. Runtime desta base: Node 26.13.0; o script lê o arquivo em vez de presumir versão futura. Não copiar node_modules/perfis entre máquinas, instalar framework externo no repo ou contornar ABI nativa com alias. Usar SQLite/PTY reais quando o teste os utiliza.

Todos os dados de teste ficam em perfil novo fora do repo, com caminhos curtos no Windows, HOME/config/provedores/settings/personalizações isolados. Testes de shell/FS somente em pastas sintéticas. Não tocar Desktop real do dono, credenciais salvas ou servidor pessoal 5174. Chrome de teste tem contexto próprio; processos filhos ocultos no Windows e finalização apenas dos processos que o teste criou.

Antes de implementar, executar a ampla baseline em b478587 no mesmo SO/runtime/limites de workers da futura validação. Pode ser checkout/worktree separado e preparado oficialmente. Registrar commit, comando, perfil, JSON e nomes dos fails/skips. Não reutilizar “4 Linux”, “42 Windows” ou os dois timeouts antigos como se fossem baseline da nova execução.

Runner fornecido: copiar/descompactar o pacote fora do repo. Em PowerShell separado, com dependências preparadas:

```powershell
# Antes de implementar, com HEAD exatamente na base do pacote:
powershell -NoProfile -ExecutionPolicy Bypass -File .\VALIDAR_C2_WINDOWS.ps1 -Repositorio 'C:\caminho\agente_window' -Modo Baseline -Evidencias 'C:\caminho-curto\c2-base'

# Após implementar; requer os quatro arquivos unitários e spec/runner E2E definidos:
powershell -NoProfile -ExecutionPolicy Bypass -File .\VALIDAR_C2_WINDOWS.ps1 -Repositorio 'C:\caminho\agente_window' -Modo Completo -Evidencias 'C:\caminho-curto\c2-final' -BaselineEvidencias 'C:\caminho-curto\c2-base'
```

`Foco` é reteste parcial, não entrega final: roda unitários/regressão/tipos/build/lint, omitindo ampla e E2E. `Completo` roda também ampla, runner E2E e comparação nominal. O script usa um worker para os unitários; baseline e atual devem usar o mesmo limite e não rodar em paralelo. O status bruto de cada gate é preservado. Falhas preexistentes de ampla/lint podem manter exit final 1; a comparação identifica se há diferenças. A Arena classifica a ocorrência sem trocar o resultado para verde. Baseline não exige arquivos de C-2 ainda inexistentes.

O runner é preparado e validado documentalmente na SPEC, não executado contra a implementação futura. Ele recusa teste obrigatório ausente/zero coleta, ABI quebrada e baseline sem metadata. Se o mapa mudar legitimamente, atualizar pacote/runner com justificativa; nunca criar arquivo vazio só para satisfazer preflight.

## Gates pertinentes

- Quatro suítes novas do pacote e SessionLanding/ChatInput/App/WorkspaceSwitcher, além de SessionSidebar/sessionsList/sessionsManagement/sectionOrder.
- Persistência HTTP/CAS/fila/recovery, publicacaoRecuperavel/deletions/reinicioProcessoPb e sessionContext.
- Agir preparacao/chatExecucao/vizinho/rotas (negativos), catálogo/resolução exata e fronteiras atuais. O runner inclui a ampla para capturar os testes cujo caminho não esteja na lista focal.
- Domínio multimodal inteiro e provas de compatibilidade textual; não ativar mídia para ter E2E.
- Typecheck e build do workspace canônico; lint amplo com JSON e comparação de ocorrências, mais confirmação de zero problema novo nos arquivos tocados.
- C-1 E2E preservada e nova C-2 browser integrada. O script executa C-2; a Arena também roda C-1 em sua entrega ou mostra execução conjunta dos dois specs. Não herdar E2E Debian como execução Windows.

Se Linux for o único ambiente da Arena: entregar todos os gates possíveis e o pacote Windows executável, com pendência explícita. A validação local final não deve precisar reescrever spec, corrigir caminho POSIX ou adivinhar quais testes executar. Normalize caminhos após parse JSON; não construir regex com Windows path bruto. Evitar sinais POSIX em testes portáveis e sleeps como prova de fronteira.

## Metodologia de comparação

### Referência Linux para a Arena

Na base atual, o gate-unit.sh fixa a localização do runtime, mas a chamada de Vitest deve herdar o PATH canônico também; não confiar no Node do sistema. Exemplo na raiz do repo preparado, em shell próprio, sem credenciais reais. Usar um novo C2_PERFIL e GATE_OUT_DIR por execução e guardar os JSONs antes da próxima:

```sh
export PATH="$PWD/platform/.runtime/node-v26.13.0-linux-x64/bin:$PATH"
node --version  # conferir com platform/runtime.json
C2_PERFIL=$(mktemp -d "$HOME/awc2-XXXXXX")
export AGENTE_WINDOW_DATA_DIR="$C2_PERFIL/data"
export AGENTE_WINDOW_PROVIDERS_PATH="$C2_PERFIL/providers.json"
export AGENTE_WINDOW_SETTINGS_PATH="$C2_PERFIL/settings.json"
export AGENTE_WINDOW_PERSONALIZACOES_PATH="$C2_PERFIL/personalizacoes.json"
export TMPDIR_BOM="$C2_PERFIL/tmp"
export GATE_OUT_DIR="$C2_PERFIL/evidencias"
sh platform/scripts/gate-unit.sh --maxWorkers=1 --minWorkers=1
```

Rodar ampla antes e depois da implementação nas mesmas condições, comparar `gate-unit.json`. Para foco, acrescentar os quatro arquivos C-2 e os arquivos de regressão da lista do runner Windows, com os mesmos limites de workers; confirmar coleta de cada um. Tipos/build usam `sh iniciar.sh typecheck` e `sh iniciar.sh build`. Lint e Playwright precisam do mesmo PATH canônico e ambiente isolado; E2E pelos scripts C-1/C-2 com browser disponível. A versão de runtime acima descreve esta base, não autoriza ignorar runtime.json se houver mudança aprovada. Não foi executada essa receita Linux nesta preparação Windows.

Unitários: normalizar arquivo relativo + fullName + status, guardar resultado bruto. Passados novos são esperados; falha nova ou skip novo exige investigação. Lint: comparar multiconjunto por arquivo/regra/mensagem, sem tratar deslocamento de linha como bug novo, e revisar ocorrências dos alterados. Comparação de contagem total não basta. Falha de inicialização/coleta sem assertion também bloqueia e deve ser identificada como erro de ambiente ou código, nunca removida do JSON.

Para timeout extra: preservar primeira saída, retestar o caso com concorrência controlada e confirmar o mesmo cenário/asserções; declarar hipótese de carga se não houver causa isolada. Não aumentar o timeout ou aceitar a falha só porque não toca uma linha nova.

## Roteiro humano Windows

1. Perfil/pasta de teste: abrir Nova conversa em Chat; confirmar Perguntar/manual e controles de workspace indisponíveis com motivo. Selecionar modelo explicitamente, enviar texto e pergunta seguinte.
2. Abrir outra conversa com outro modelo/par e confirmar independência. Voltar à anterior; F5 conserva histórico/seleções segundo os donos atuais. Auto deve ser distinguível de seleção explícita.
3. Nova Pasta: cancelar picker, digitar caminho inválido, escolher pasta sintética válida; texto permanece. Enviar durante validação controlada só na fixture; não depender de acertar a corrida à mão.
4. Selecionar modo e permissão antes do primeiro envio. Confirmar apresentação e execução coerentes; executar no máximo leitura segura na pasta de teste. Não testar Permitir tudo em pasta pessoal.
5. Texto longo, linhas, acentos, teclado/IME, menus, Escape, janela pequena e zoom125%: input cresce/rola e controles permanecem alcançáveis.
6. Abrir Provedores/Config e voltar sem perder draft; nenhum botão de conta/mock anuncia sucesso. Anexo da landing não promete upload nem geração.
7. Conferir visual do centro com a referência 08: This Computer ausente, LLM no lugar de Copilot, faixa/card/toolbar/dica e seleções sincronizadas. As chamadas de IA remotas configuradas continuam possíveis.
8. Na lateral, conferir Chats separados dos projetos, pastas homônimas distintas, grupos/ordem e ações preservadas; F5 conserva sessão/chat ativos; Personalizações abre pelo atalho superior o mesmo modal. Usar somente dados de teste.
9. Conferir os casos de falha/retry na entrega, inclusive sessão criada sem run e modelo removido. Homologar C-2 expressamente só depois de avaliar as evidências e o uso. Não inferir aceite de dívidas/etapas futuras.

Teste remoto/pago é separado: fixture HTTP não comprova a disponibilidade atual do Google/NVIDIA. Chamar provedor real só com autorização específica e relatar alvo/ambiente sem expor chave. Não ativar fallback em pool para “passar” a homologação.
