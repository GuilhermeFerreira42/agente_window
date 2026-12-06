#!/bin/sh
# ============================================================================
# sincroniza-referencias.sh — mantem o LEIA-ME de recuperacao honesto.
#
# Por que existe (2026-11-06): o dono abriu o ZIP e encontrou DUAS versoes da
# verdade — a pasta principal apontando para um commit antigo e o LEIA-ME
# citando outro. Parte disso e' artefato de como o ZIP e' montado; parte era
# minha: o LEIA-ME e' escrito a mao e envelhece a cada commit.
#
# Este script reescreve a secao "Estado deste ponto de recuperacao" com o que o
# Git diz AGORA (HEAD, contagem de commits, data) e recomputa os sha256. Assim a
# divergencia nao volta por esquecimento.
#
# Uso:  sh arena-operacional/sincroniza-referencias.sh
#       (na raiz /home/user, ou de qualquer lugar — ele acha os caminhos)
# ============================================================================
set -u

REC="${REC:-/home/user/recuperacao-2026-11-06}"
REPO="${REPO:-/home/user/agente_window}"
LEIAME="$REC/LEIA-ME-RECUPERACAO.md"

[ -d "$REC" ] || { echo "RECUSADO: $REC nao existe." >&2; exit 2; }
[ -d "$REPO/.git" ] || { echo "RECUSADO: $REPO nao e' um repo Git." >&2; exit 2; }
[ -f "$LEIAME" ] || { echo "RECUSADO: $LEIAME nao existe." >&2; exit 2; }

HEAD_COMPLETO=$(git -C "$REPO" rev-parse HEAD)
HEAD_CURTO=$(git -C "$REPO" rev-parse --short HEAD)
ASSUNTO=$(git -C "$REPO" log -1 --format=%s)
COMMITS=$(git -C "$REPO" rev-list --count HEAD)
DATA=$(git -C "$REPO" log -1 --format=%cd --date=format:'%Y-%m-%d %H:%M')
SUJO=$(git -C "$REPO" status --porcelain | wc -l | tr -d ' ')

if [ -f "$REC/agente-window.bundle" ]; then
  SHA_BUNDLE=$(sha256sum "$REC/agente-window.bundle" | cut -d' ' -f1)
else
  SHA_BUNDLE="(bundle ausente)"
fi
if [ -f "$REC/operacional.tar.gz" ]; then
  SHA_TAR=$(sha256sum "$REC/operacional.tar.gz" | cut -d' ' -f1)
else
  SHA_TAR="(tar ausente)"
fi

# O bundle contem o HEAD atual? Se nao, ele esta velho e isto e' dito na cara.
BUNDLE_ATUAL="NAO"
if [ -f "$REC/agente-window.bundle" ] && git -C "$REPO" cat-file -e "$HEAD_COMPLETO^{commit}" 2>/dev/null; then
  if git bundle list-heads "$REC/agente-window.bundle" 2>/dev/null | grep -q "^$HEAD_COMPLETO "; then
    BUNDLE_ATUAL="SIM"
  fi
fi

python3 - "$LEIAME" "$HEAD_COMPLETO" "$HEAD_CURTO" "$ASSUNTO" "$COMMITS" "$DATA" "$SUJO" "$SHA_BUNDLE" "$SHA_TAR" "$BUNDLE_ATUAL" <<'PY'
import io, re, sys
(leiame, head, curto, assunto, commits, data, sujo,
 sha_bundle, sha_tar, bundle_atual) = sys.argv[1:11]

texto = io.open(leiame, encoding='utf-8').read()

bloco = f"""## Estado deste ponto de recuperacao (gerado por sincroniza-referencias.sh)

| | |
|---|---|
| **HEAD do repo** | `{head}` (`{curto}`) |
| **Assunto** | {assunto} |
| **Commits alcancaveis** | {commits} |
| **Data do commit** | {data} |
| **Arvore de trabalho** | {'limpa' if sujo == '0' else f'{sujo} arquivo(s) NAO commitado(s)'} |
| **O bundle contem este HEAD?** | **{bundle_atual}** |

``` 
{sha_bundle}  agente-window.bundle
{sha_tar}  operacional.tar.gz
```

> Se "o bundle contem este HEAD" disser NAO, o bundle esta atrasado: rode
> `git bundle create <REC>/agente-window.bundle --all` e depois este script.
"""

# substitui o bloco antigo (do titulo ate o proximo "## ")
padrao = re.compile(r'## Estado deste ponto de recuperacao.*?(?=\n## |\Z)', re.S)
if padrao.search(texto):
    texto = padrao.sub(bloco + "\n", texto)
else:
    # primeira vez: entra depois do titulo principal
    linhas = texto.split('\n')
    texto = '\n'.join(linhas[:1]) + '\n\n' + bloco + '\n' + '\n'.join(linhas[1:])

io.open(leiame, 'w', encoding='utf-8').write(texto)
print(f"LEIA-ME sincronizado: {curto} · {commits} commits · bundle atual: {bundle_atual}")
PY

# O bloco antigo de sha256 solto (fora da secao) sai de cena para nao duplicar.
python3 - "$LEIAME" <<'PY'
import io, re, sys
p = sys.argv[1]
t = io.open(p, encoding='utf-8').read()
t = re.sub(r'\n```\n[0-9a-f]{64}  agente-window\.bundle\n[0-9a-f]{64}  operacional\.tar\.gz\n```\n(?=\n## Como restaurar)', '\n', t)
io.open(p, 'w', encoding='utf-8').write(t)
PY

echo "OK."
