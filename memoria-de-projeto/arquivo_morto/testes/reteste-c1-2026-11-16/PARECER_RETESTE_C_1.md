# Reteste independente C-1 — 16/11/2026

## Conclusão

**Aprovada tecnicamente com ressalvas para homologação humana**, nos cenários descritos abaixo. As correções B1/B2/B3 e F4 foram confirmadas no Windows; os bloqueadores da revisão de 15/11 não se reproduziram. Não houve homologação humana presumida, merge ou autorização de MM-0.

Ressalvas: o teste integrado entregue ainda requer adaptação de caminhos/sincronização para Windows; ocorreu uma tentativa de envio antecipado em Pasta sem criação de sessão, cuja causa não foi isolada. Não interpretar as execuções verdes posteriores como explicação ou correção dessa ocorrência. A redução geral de responsabilidades do App também não está concluída.

## Revisão e isolamento

- Pull autorizado, fast-forward: `0c5dc0f` → `50386ade927bcb52c52346c3d58e1ecca764ae8a`, branch `0f2e5de2-agente-window`.
- Árvore versionada limpa antes e depois. Nenhuma alteração de código/canônicos, commit, push ou merge nesta revisão.
- Windows, Node fixado 26.13.0, Chrome instalado. Perfis descartáveis curtos, HOME e diretórios de dados/configurações isolados; variáveis de credenciais removidas dos processos de teste.
- SQLite 12.11.1 compatível com esse Node, compilado externamente em rodada anterior; alias/preload apenas nos processos de teste. Não foi usado nem migrado banco pessoal.
- Provedor HTTP SSE local de fixture: exercita a rota real de execução e resposta no navegador; não equivale a prova com LightLLM/provedor de produção. Não atribuir o 429 anterior ao LightLLM sem examinar a resposta e os logs correspondentes.

## Evidências executadas aqui

| Verificação | Resultado | Artefato |
|---|---|---|
| App, contexto, execução Chat, terminal, migração e filtros correlatos | 94 aprovados / 22 pulados / 0 falhas, 7 arquivos | `foco.json`, `foco.log` |
| Persistência HTTP, publicação recuperável e exclusão | 60/60, 3 arquivos | `persistencia.json`, `persistencia.log` |
| Sonda independente de migração com grant legado preenchido | 1/1 | `migracao-independente.json`, `.log`, `migracao.test.ts` |
| TypeScript app | exit 0 | `typecheck-app.log` |
| TypeScript node | exit 0 | `typecheck-node.log` |
| Integrado, após esperar Explorer montado | 4/4 | `integrado-arvore.json`, `.log` |
| Integrado com atraso controlado da resposta real `/fs/root`, preservação do rascunho e envio posterior | 4/4 | `integrado.json`, `.log`, `c1_correcoes.spec.ts` |

155 testes unitários/contratos/sonda aprovados, 22 pulados; quatro cenários integrados aprovados. Os filtros `App.test.tsx` e `sessionContext` também selecionam arquivos correlatos; a lista exata está no JSON. Não se executou a suíte ampla, build ou lint nesta rodada. Os números Debian da Arena permanecem evidência declarada por ela, não execução local desta revisão.

## Correções confirmadas

### B1 — migração

`platform/apps/workbench-v2/src/server/session-persistence/database.ts` configura e relê `foreign_keys=OFF` e `legacy_alter_table=ON` antes dos rebuilds, verifica integridade dentro das transações e restaura os pragmas. A sonda independente agora obtém FK para `sessions`, `foreign_key_check=[]` e INSERT de grant bem-sucedido. O integrado confirma dependentes legados preservados, exclusão/cascata na sessão correta e persistência após reinício real do servidor.

Limite explícito do código: não repara automaticamente banco já danificado por execução de uma versão anterior defeituosa de C-1. A validação cobriu migração de legado íntegro, não restauração de perfil corrompido. Não tentar reparo em dados reais nesta revisão.

### B2 — preparação de execução

`src/bairros/2-inteligencia/casas/agir/ui/client/preparacao.ts` resolve modo efetivo por modalidade. Chat registra `ask` e evita permission/instruction; Pasta mantém modo → permissão → instrução. App usa snapshot vivo da sessão e consome o resultado do módulo. No navegador, Chat chamou o provedor fixture e recebeu resposta pela rota real, sem 409 nem aquelas chamadas proibidas. Pasta também completou a resposta e chamou a preparação de permissão esperada.

### B3 — Explorer

`src/App.tsx:186` exige caminho explícito para habilitar Explorer; sessão Chat não oferece abertura de pasta como mutação de contexto. No envio Chat não houve `/fs/*` nem `/git/*`; Pasta ativou `/fs/workspace` com o caminho selecionado e mostrou Explorer. Isso confirma os caminhos exercitados, não uma auditoria universal de toda ação da interface.

### F4 — terminal

O contrato nullable atravessa App → painel → bridge → terminal. Chat exibe indisponibilidade e não envia frame PTY `open`; Pasta envia `open` com cwd real. A implementação ainda pode estabelecer WebSocket em Chat: a garantia testada é ausência de abertura de shell/cwd implícito, não ausência absoluta de conexão.

## Ressalva de infraestrutura e envio antecipado

O runner entregue é shell Linux com caminhos de runtime/Chromium próprios daquele ambiente. A spec usa `/tmp`, regex com caminho bruto e busca de caminho em JSON sem normalização. Executei uma cópia externa adaptada, sem editar fontes:

1. Imports e diretório da aplicação absolutos, Chrome local, perfil temporário Windows, porta 5211.
2. Pasta sintética em `tmpdir`; comparação de caminhos normalizada e seletor do botão sem regex contendo caminho Windows. A primeira execução falhou nessa comparação apesar de a pasta ter sido selecionada (`integrado-primeira.*`).
3. Na execução seguinte, o envio imediato em Pasta deixou campo vazio, permaneceu na landing e não emitiu `/api/worktrees` nem publicação da nova sessão; o teste falhou aguardando resposta (`integrado-segunda.*` e trace daquela rodada, posteriormente substituído pelos traces da execução seguinte).
4. Aguardando a árvore do Explorer, os quatro cenários passaram, inclusive sem pausa fixa (`integrado-arvore.*`).
5. Prova adicional reteve somente a resposta real `/fs/root`, digitou enquanto carregava, liberou a resposta, verificou rascunho preservado e só então enviou: 4/4. Nenhuma rota de negócio foi substituída por resposta simulada; o provedor é a fixture local declarada.

**A causa da tentativa antecipada não está demonstrada.** Pode envolver transição/pending/layout; não é correto afirmar que houve correção, nem chamar isso de perda de conversa persistida. A reprodução determinística adicional não perdeu o rascunho. Recomenda-se à Arena portar o runner e acrescentar um cenário de envio durante seleção/carregamento: aceitar e concluir, ou bloquear visivelmente mantendo o texto. Não aceitar simples espera arbitrária como prova de que esse comportamento está resolvido.

## Arquitetura do App

Comparado a `0c5dc0f`, `App.tsx` passou de **2.845 para 2.875 linhas físicas** (+30). `preparacao.ts` é uma extração real de política de execução, coerente com a casa Agir, sem segundo runtime. Entretanto, criação de sessão, coordenação de execução e montagem do Explorer continuam no App. **Não houve refatoração geral para reduzir o App.** Contagem de linhas isolada não prova violação; a dívida de responsabilidade deve ser tratada explicitamente antes de continuar acrescentando regras nesse arquivo. Uma futura extração deve preservar o comportamento e os contratos já testados, sem reimplementar serviços existentes.

## Próximo passo

Apresentar estas ressalvas à Arena e ao proprietário. As correções B1–B3/F4 estão verificadas; homologação humana e decisão de encerramento permanecem do proprietário. Se o critério exigir envio durante carregamento sem qualquer perda de texto, falta essa prova específica antes de declarar encerramento sem ressalvas. Sem avanço automático para MM-0.

O servidor de teste 5211 foi encerrado pelo harness; a porta estava livre ao final. Scripts, configs, JSONs e logs ficam nesta pasta externa para reprodução.
