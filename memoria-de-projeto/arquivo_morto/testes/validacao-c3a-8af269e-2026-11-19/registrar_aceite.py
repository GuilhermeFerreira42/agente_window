from pathlib import Path

base = Path('C:/Users/Usuario/Desktop/arena')
repo = base/'agente_window'
mem = base/'memoria-de-projeto'
def prepend(path, content):
    old = path.read_text(encoding='utf-8-sig')
    if not old.startswith(content):
        path.write_text(content + old, encoding='utf-8')

prepend(repo/'docs/08 - HOMOLOGACAO.md', '''# Homologação C-3a — aceite explícito do proprietário, 19/11/2026

**O proprietário declarou: “Eu já fiz o pull e já homologuei o processo.”** Aceite da C-3a, incluindo os ajustes de nome original na cópia do projeto e opção “Salvar cópia na pasta do projeto” na tela inicial. Versão local conferida: `a49cc6c`, após `693051a`, na branch `0f2e5de2-agente-window`.

Proveniência: homologação humana relatada pelo proprietário no Windows. Durante o roteiro anterior, confirmou arquivo baixado idêntico ao original, persistência do anexo e preservação da cópia explícita em `uploads/` após excluir a conversa. Solicitou então os dois ajustes de usabilidade; após receber a reentrega e fazer pull, declarou o aceite acima. Não se atribui ao proprietário uma execução automatizada nem cenários adicionais que não descreveu.

Limites preservados: C-3a armazena e disponibiliza anexos para download; não envia o conteúdo ao modelo sem codec, não gera mídia e não implementa C-3b. O LightLLM foi mantido desligado intencionalmente no ensaio anterior; o aviso de indisponibilidade da IA não indica falha de armazenamento. Testes técnicos e versões cobertas estão em `09`.

Sem aceite de outras fatias por consequência, sem merge ou autorização automática para iniciar C-3b. Este registro não é autorização de commit/push. Entradas abaixo são históricas.

---

''')
prepend(repo/'docs/03 - ESTADO ATUAL.md', '''# Estado vigente — 19/11/2026 — C-3a homologada pelo proprietário

O proprietário informou que já fez pull e homologou o processo. HEAD local `a49cc6c` (`693051a` + evidência E13 em `a49cc6c`), branch `0f2e5de2-agente-window`. Aceite registrado em `08`: inclui nome original da cópia no projeto com sufixo em colisão e opção de cópia na landing; armazenamento privado segue padrão, arquivos antigos não são renomeados. Código e presença dos dois ajustes conferidos nesta sessão; sem mudança de implementação.

Proveniência das verificações: revisão independente Windows de `8af269e` aprovada (foco 204/204, anexos+borda 86/86, sondas 9/9 e 13/13, E2E C-3a 10/10 + C-1 6/6 + C-2 17/17, tipos/lint/build exit 0). Na reentrega de usabilidade, números Debian são da Arena: foco 207/0/0, ampla 2111 aprovados + 3 nominais + 33 pulados, E2E C-3a 15/15, C-1 6/6 e C-2 17/17. **Automação Windows não reexecutada neste HEAD pelo Codex**; o aceite atual é relato humano do proprietário, não extensão dos números de `8af269e` à versão nova.

C-3b segue não iniciada e depende de autorização própria. Sem merge, commit ou push nesta rodada de registro. Limites de codecs e dívidas fora da C-3a permanecem; estados anteriores abaixo são históricos.

---

''')
prepend(repo/'docs/06 - PROXIMAS FASES E DIVIDAS.md', '''# C-3a — encerramento por homologação humana, 19/11/2026

C-3a homologada explicitamente pelo proprietário após pull da reentrega de usabilidade (HEAD local `a49cc6c`); aceite em `08`, estado e proveniência em `03`/`09`. Opção de cópia na landing e nome original em `uploads/` entregues, sem sobrescrever colisões e sem renomear arquivos antigos. Não há pendência de aceite humano da C-3a no estado vigente.

A automação Windows da última mudança de usabilidade não foi reexecutada pelo Codex; números locais de `8af269e` não são prova automatizada de `a49cc6c`. Isso permanece como limite da evidência, sem desfazer o aceite informado. C-3b é a próxima etapa desta frente, ainda sem autorização de implementação. Codecs/MM-I/MM-O, C1-EXCLUSAO-01 e demais frentes continuam separados. Entradas abaixo preservam o histórico das rodadas, não reabrem o aceite atual.

---

''')
prepend(repo/'docs/07 - HISTORICO.md', '''# 19/11/2026 — registro do aceite humano da C-3a

Proprietário informou pull concluído e processo homologado após os ajustes da Arena (`693051a` e `a49cc6c`). Conferidos HEAD, árvore inicialmente limpa e presença do nome original no destino/checkbox na landing. Aceite registrado em `08`, estado/limites em `03`/`06`/`09`. Nenhuma implementação, teste automatizado, commit, push, merge ou início da C-3b nesta rodada. A revisão Windows anterior cobriu `8af269e`; os gates Debian da usabilidade são relatados pela Arena e não foram tratados como execução local.

---

''')
prepend(repo/'docs/09 - TESTES E AMBIENTE.md', '''# 19/11/2026 — proveniência no encerramento humano da C-3a

Aceite humano informado pelo proprietário após pull, HEAD local `a49cc6c`; registro em `08`. **Nenhum teste automatizado reexecutado nesta rodada documental.** Código dos dois ajustes conferido; sem implementação local.

- **Executado pelo Codex no Windows em `8af269e`:** foco 204/204, anexos 79/79 + fronteira HTTP 7/7, sondas independentes 9/9 e 13v2 13/13, E2E C-3a 10/10, C-1 6/6, C-2 17/17; tipos, lint dos alterados e build exit 0. Ampla não repetida. Evidência externa: `memoria-de-projeto/arquivo_morto/testes/validacao-c3a-8af269e-2026-11-19/` (raiz operacional acordada, fora do repositório).
- **Relatado pela Arena na reentrega de usabilidade até `a49cc6c`, Debian/Node 26.13.0:** A1–A5 5/5, SessionLanding 18/18, persistência 321 aprovados/1 pulado, foco 207/0/0, ampla 2111 aprovados/3 nominais/33 pulados, E2E C-3a 15/15 + C-1 6/6 + C-2 17/17, tipos 0, lint dos alterados 0/0 e build aprovado. Não foi execução Windows; sondas independentes não repetidas pela Arena nessa rodada.
- **Relato humano:** testes de anexar/baixar/preservar e aceite da reentrega, conforme `08`. Não converte a automação de `8af269e` em automação da versão posterior, nem comprova codecs/geração/IA ligada.

Os registros anteriores de “Windows pendente” referem-se às versões e rodadas ali descritas. A última mudança de usabilidade tem aceite humano, com automação local não repetida declarada. Sem merge ou avanço automático para C-3b.

---

''')
prepend(mem/'ESTADO_ATUAL.md', '''## Estado vigente — C-3a homologada pelo proprietário, 19/11/2026

Proprietário declarou pull e homologação do processo após reentrega de usabilidade da Arena. HEAD local a49cc6c, após 693051a, mesma branch; árvore limpa antes do registro. Dois ajustes conferidos no código: nome original no projeto (sufixo em colisão) e checkbox de cópia na landing. Nenhum código alterado ou teste reexecutado nesta rodada. Canonicais 03/06/07/08/09 atualizados com aceite e proveniência, sem commit/push/merge. C-3b não iniciada nem autorizada automaticamente.

Separar evidências: revisão Windows anterior verificada em 8af269e; usabilidade atual com gates Debian relatados pela Arena e aceite humano informado pelo proprietário. Números Windows anteriores não extrapolados para a49cc6c. LightLLM desligado intencionalmente nos ensaios de armazenamento; sem codec ou geração. Próxima ação depende de instrução do proprietário; registro de aceite ainda local no Git. Histórico abaixo preservado.

''')
prepend(mem/'COMECE_AQUI.md', '''## Retomada — C-3a homologada, 19/11/2026

Leia o estado vigente em ESTADO_ATUAL e os canônicos 03/08/09. Proprietário homologou após pull da usabilidade, HEAD a49cc6c. Aceite e limites registrados; sem novo teste automatizado, alteração de código, commit/push/merge ou início da C-3b. Alterações documentais locais aguardam instrução de publicação. Registros abaixo são históricos.

''')
print('Aceite registrado: docs 03/06/07/08/09 e memória operacional; nenhum código alterado.')
