from pathlib import Path
import json,hashlib,subprocess,zipfile,re

base=Path('C:/Users/Usuario/Desktop/arena');repo=base/'agente_window';mem=base/'memoria-de-projeto';pkg=mem/'especificacoes/C-3b'
node=repo/'platform/.runtime/node-v26.13.0-win-x64/node.exe'
p=pkg/'05_VALIDACAO_DEBIAN_WINDOWS.md'
s=p.read_text(encoding='utf-8').replace(chr(7),'/a').replace(chr(92),'/')
p.write_text(s,encoding='utf-8')
p=pkg/'00_LEIA_PRIMEIRO.md'
s=p.read_text(encoding='utf-8')
s=s if '## Relação com a base canônica' in s else s.replace('## Porta de entrada e ponto de parada','''## Relação com a base canônica

O commit-base antecede a elaboração deste pacote; frases daquela fotografia dizendo que C-3b ainda está “por especificar” descrevem a situação antes desta preparação. Este pacote agora fornece a SPEC candidata. Isso não muda o fato de que a C-3b não foi implementada ou homologada. Na execução autorizada, atualizar o estado nos canônicos para a tarefa real; não usar esta diferença de data como sinal de funcionalidade já existente.

## Porta de entrada e ponto de parada''')
p.write_text(s,encoding='utf-8')
p=pkg/'VALIDAR_C3B.mjs';s=p.read_text(encoding='utf-8')
s=s.replace("if (!(suite.assertionResults?.length) && suite.status === 'failed') failures.push(relative + ' :: <suite failed>');", "if (!(suite.assertionResults?.length) && suite.status === 'failed') fail('Suíte não coletada/erro de infraestrutura: ' + relative);")
p.write_text(s,encoding='utf-8')
checks={}
for p in pkg.glob('*.mjs'):
 r=subprocess.run([str(node),'--check',str(p)],capture_output=True,text=True);assert r.returncode==0,r.stderr;checks[p.name]=r.returncode
r=subprocess.run(['C:/Program Files/Git/bin/bash.exe','-n',str(pkg/'VALIDAR_C3B.sh')],capture_output=True,text=True)
assert r.returncode==0,r.stderr
report=json.loads((pkg/'VERIFICACAO_DOCUMENTAL.json').read_text(encoding='utf-8'))
report['powershellSyntax']='aprovada pelo parser PowerShell local; sem executar testes futuros'
report['shellSyntax']='bash -n aprovado no Git Bash Windows; execução Debian não realizada'
report['finalSyntax']=checks
report['scope']='Somente pacote externo e memória operacional; código e nove canônicos intactos'
# Controle de pacote, sem confundir com os testes futuros da implementação.
for p in pkg.rglob('*'):
 if p.is_file():
  s=p.read_text(encoding='utf-8')
  assert not any(ord(c)<32 and c not in '\n\r\t' for c in s),p
  assert '\ufffd' not in s,p
  if p.suffix=='.md':
   for link in re.findall(r'\]\(([^)]+)\)',s):
    if '://' not in link: assert (p.parent/link.split('#')[0]).is_file(),(p,link)
(pkg/'VERIFICACAO_DOCUMENTAL.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
manifest={'version':1,'base':report['base'],'files':{p.relative_to(pkg).as_posix():hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(pkg.rglob('*')) if p.is_file() and p.name!='MANIFESTO.json'}}
(pkg/'MANIFESTO.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
r=subprocess.run([str(node),str(pkg/'VERIFICAR_PACOTE.mjs')],capture_output=True,text=True)
assert r.returncode==0,r.stderr
archive=mem/'especificacoes/C-3b_PACOTE_ARENA_2026-11-19.zip'
assert not archive.exists(),'Não sobrescrever pacote anterior sem revisão explícita.'
with zipfile.ZipFile(archive,'w',compression=zipfile.ZIP_DEFLATED) as z:
 for p in sorted(pkg.rglob('*')):
  if p.is_file():z.write(p,'C-3b/'+p.relative_to(pkg).as_posix())
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None
 for path,h in manifest['files'].items():assert hashlib.sha256(z.read('C-3b/'+path)).hexdigest()==h
assert not subprocess.check_output(['git','status','--porcelain'],cwd=repo,text=True).strip()
sha=hashlib.sha256(archive.read_bytes()).hexdigest()
for nome,novo in [
 ('ESTADO_ATUAL.md','''## Estado vigente — pacote C-3b pronto para a Arena, 19/11/2026

Proprietário autorizou preparar autonomamente o pacote de execução da C-3b, sem implementar. Pasta `especificacoes/C-3b/`, entrada `00_LEIA_PRIMEIRO.md`, ZIP `especificacoes/C-3b_PACOTE_ARENA_2026-11-19.zip`. Base 069dc3f; código e canônicos intactos, árvore limpa. C-3a já homologada.

Escopo: apresentação passiva imagem/áudio/vídeo/arquivo, partes MM-0 persistidas/ordenadas e mídia somente, rota de mídia com ranges/HEAD escopados, porta interna de saídas gerenciadas testada por produtor local injetado sem codec/API de IA, reabertura/lifecycle/recovery. Mesma infraestrutura C-3a; sem segundo store/App monolítico, MM-I/MM-O/U-1 não iniciadas.

Pacote inclui 12 requisitos, 32 critérios em 8 suítes novas propostas, 12 jornadas Playwright e 22 regressões existentes, plano/runner Node compartilhado com wrappers Debian/Windows, runner E2E, roteiro/entrega, mockup estático e fontes primárias/referências históricas curadas. Sintaxe Node/PowerShell/Bash verificada; recusa de implementação/spec ausentes confirmada com exit 1 esperado, sem perfil criado. Integridade do manifesto/ZIP/links e UTF-8 conferida. Nenhum teste futuro da implementação rodado nem aceite atribuído. Próximo passo: proprietário entrega pacote e autoriza Arena a implementar somente C-3b; parar para homologação.

'''),
 ('COMECE_AQUI.md','''## Retomada — especificação C-3b preparada, 19/11/2026

Enviar `especificacoes/C-3b_PACOTE_ARENA_2026-11-19.zip` ou pasta `especificacoes/C-3b/` inteira; começar em `00_LEIA_PRIMEIRO.md`. Código e canônicos permanecem na base 069dc3f, C-3b não implementada. SPEC candidata pronta para execução autorizada da Arena; verificações do pacote não são testes futuros passados. Detalhes no estado vigente. A fotografia canônica anterior dizendo “por especificar” precede esta preparação externa, não deve ser confundida com implementação.

''')]:
 p=mem/nome;p.write_text(novo+p.read_text(encoding='utf-8'),encoding='utf-8')
print(json.dumps({'zip':str(archive),'bytes':archive.stat().st_size,'sha256':sha,'files':len(manifest['files'])+1,'verifier':r.stdout.strip(),'sourceClean':True},ensure_ascii=False))
