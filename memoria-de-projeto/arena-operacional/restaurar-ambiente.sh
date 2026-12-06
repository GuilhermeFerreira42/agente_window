#!/bin/sh
# =====================================================================
# restaurar-ambiente.sh — reconstrói o ambiente do Agent Window depois
# de um reinício do workspace da Arena.
#
# CONTEXTO (medido em 2026-11-05, decisão D149):
#   O workspace da Arena captura um snapshot de /home/user com limite de
#   ~128 MB e ~10.000 arquivos, e APAGA .cache/.npm a cada reinício.
#   O Node do projeto (platform/.runtime, 258 MB / 4.745 arquivos) era
#   80% dos bytes capturáveis e fazia o snapshot estourar (324 MB).
#   Ele foi RELOCADO para /home/user/.cache/runtime-node, com um symlink
#   em platform/.runtime — o mesmo padrão que o projeto já usava para o
#   code-server ("symlinks lib/{vscode,node} -> .cache").
#   Consequência: o Node NÃO sobrevive ao reinício, mas é RE-OBTÍVEL da
#   fonte oficial com verificação de SHA256, e o próprio iniciar.sh sabe
#   fazer isso (linhas 12-23).
#
# ESTE SCRIPT NÃO É DESTRUTIVO: só cria o que falta. Nada é apagado.
# Uso:  sh /home/user/arena-operacional/restaurar-ambiente.sh
# =====================================================================
set -u

REPO=/home/user/agente_window
RUNTIME_LINK="$REPO/platform/.runtime"
RUNTIME_DEST=/home/user/.cache/runtime-node
BACKUP=/home/user/arena-operacional/backup

passo() { printf '\n[%s] %s\n' "$1" "$2"; }
ok()    { printf '  OK   %s\n' "$1"; }
falha() { printf '  FALHA %s\n' "$1"; }

# ---------------------------------------------------------------- 1
passo 1/5 "Identidade do git (o .git/config NÃO persiste entre reinícios)"
if [ -d "$REPO/.git" ]; then
  git -C "$REPO" config user.name  "Arena Agent"
  git -C "$REPO" config user.email "agent@arena.local"
  ok "user.name = $(git -C "$REPO" config user.name) / user.email = $(git -C "$REPO" config user.email)"
  ok "sem isso, todo commit aborta com 'Committer identity unknown'"
else
  falha "$REPO/.git não existe — o repo precisa ser restaurado do bundle (passo 5)"
fi

# ---------------------------------------------------------------- 2
passo 2/5 "Symlink do runtime"
# O reinício apaga .cache mas PRESERVA o symlink dentro do repo, que fica
# pendurado. Nessa situação o iniciar.sh quebra com:
#   mkdir: cannot create directory '.../platform/.runtime': File exists
# porque 'mkdir -p' sobre symlink quebrado falha. Criar o DESTINO resolve.
if [ -L "$RUNTIME_LINK" ]; then
  ok "symlink presente: $(ls -ld "$RUNTIME_LINK" | sed 's/.*-> //')"
  if [ ! -d "$RUNTIME_DEST" ]; then
    mkdir -p "$RUNTIME_DEST"
    ok "destino recriado ($RUNTIME_DEST) — symlink deixou de estar pendurado"
  else
    ok "destino existe ($RUNTIME_DEST)"
  fi
else
  falha "$RUNTIME_LINK não é um symlink. Verificar à mão antes de continuar."
fi

# ---------------------------------------------------------------- 3
passo 3/5 "Node do projeto (baixa e confere SHA256 se necessário)"
NODE_VERSION=$(sed -n 's/.*"nodeVersion": "\([0-9][0-9.]*\)".*/\1/p' "$REPO/platform/runtime.json")
NODE_BIN="$RUNTIME_DEST/node-v$NODE_VERSION-linux-x64/bin/node"
if [ -x "$NODE_BIN" ] && [ "$("$NODE_BIN" --version)" = "v$NODE_VERSION" ]; then
  ok "já presente: $("$NODE_BIN" --version) — nada a baixar"
else
  printf '  ausente ou errado; deixando o iniciar.sh baixar (≈25 MB, nodejs.org)\n'
  ( cd "$REPO" && TMPDIR=/home/user/.cache/tmp sh iniciar.sh typecheck ) > /tmp/restaurar-tc.txt 2>&1
  if [ $? -eq 0 ]; then
    ok "iniciar.sh restaurou o runtime e o typecheck passou"
  else
    falha "restauração falhou; últimas linhas:"
    tail -5 /tmp/restaurar-tc.txt | sed 's/^/       /'
  fi
fi
if [ -x "$NODE_BIN" ]; then
  ok "node  = $("$NODE_BIN" --version)"
  ok "bin   = $RUNTIME_DEST/node-v$NODE_VERSION-linux-x64/bin"
  printf '  Para usar: export PATH="%s:$PATH"\n' "$RUNTIME_DEST/node-v$NODE_VERSION-linux-x64/bin"
else
  falha "node não ficou executável em $NODE_BIN"
fi

# ---------------------------------------------------------------- 4
passo 4/5 "Backups disponíveis (nada é alterado aqui, só inventário)"
for f in \
  "agente_window-TODAS-AS-REFS-8afce18.bundle:repo inteiro, todas as refs, histórico completo desde o commit inicial — RECUPERAÇÃO PROVADA (tree af4f968d idêntico)" \
  "fora-do-repo-2026-11-05.tar.gz:arquivos NÃO commitados (arena-operacional, skills, uploads, dotfiles) — PROVADO, 99/99 sha256 idênticos" \
  "patches-agente_window-50f9334-ate-8afce18.tar.gz:21 patches sobre o commit inicial — PROVADO, git am reproduz tree af4f968d" \
  "code-server-main-fonte-v4.135.0.tar.gz:fonte do code-server removido por ordem do dono (242 arquivos)"
do
  nome=${f%%:*}; desc=${f#*:}
  if [ -f "$BACKUP/$nome" ]; then
    printf '  OK   %-58s %8s  %s\n' "$nome" "$(stat -c%s "$BACKUP/$nome" | numfmt --to=iec-i 2>/dev/null || stat -c%s "$BACKUP/$nome")" "$desc"
  else
    printf '  FALTA %-58s  %s\n' "$nome" "$desc"
  fi
done

# ---------------------------------------------------------------- 5
passo 5/5 "Como restaurar cada coisa (receitas prontas, não executadas)"
cat <<'RECEITAS'
  A) REPO INTEIRO (preferir sempre esta — histórico completo):
       git clone /home/user/arena-operacional/backup/agente_window-TODAS-AS-REFS-8afce18.bundle /caminho/destino
       cd /caminho/destino && git config user.name "Arena Agent" && git config user.email "agent@arena.local"
       git remote remove origin   # o clone de bundle cria 'origin' apontando para o arquivo

  B) SÓ OS ARQUIVOS NÃO COMMITADOS:
       tar -xzf /home/user/arena-operacional/backup/fora-do-repo-2026-11-05.tar.gz -C /home/user

  C) REPO A PARTIR DOS PATCHES (só se o bundle se perder; depende do commit inicial):
       mkdir repo && cd repo && git init && git config user.name "Arena Agent" && git config user.email "agent@arena.local"
       tar -xzf .../patches-agente_window-50f9334-ate-8afce18.tar.gz
       git am 00*.patch 01*.patch   # na ordem numérica

  D) NODE DO RUNTIME (o iniciar.sh faz sozinho, mas à mão):
       mkdir -p /home/user/.cache/runtime-node
       cd /home/user/.cache/runtime-node
       curl --fail --location --proto '=https' --tlsv1.2 -O https://nodejs.org/dist/v26.13.0/node-v26.13.0-linux-x64.tar.xz
       curl --fail --location --proto '=https' --tlsv1.2 -O https://nodejs.org/dist/v26.13.0/SHASUMS256.txt
       [ "$(sha256sum node-v26.13.0-linux-x64.tar.xz | cut -d' ' -f1)" = "$(awk '$2=="node-v26.13.0-linux-x64.tar.xz"{print $1}' SHASUMS256.txt)" ] && tar -xJf node-v26.13.0-linux-x64.tar.xz
RECEITAS

printf '\n=== restaurar-ambiente.sh terminou ===\n'
