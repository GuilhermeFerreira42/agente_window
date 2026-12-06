from pathlib import Path
import subprocess,hashlib,re
arena=Path(r'C:\Users\Usuario\Desktop\agente_window\arena');repo=arena/'agente_window';rec=arena/'recuperacao-2026-11-06';p=rec/'LEIA-ME-RECUPERACAO.md';s=p.read_text(encoding='utf-8-sig')
def git(*a):return subprocess.check_output(['git','-C',str(repo),*a],text=True).strip()
head=git('rev-parse','HEAD');tree=git('rev-parse','HEAD^{tree}');count=git('rev-list','--count','HEAD');s=re.sub(r'\| HEAD \|[^\n]+',f'| HEAD | {head} |',s);s=re.sub(r'\| Assunto \|[^\n]+','| Assunto | fix(workbench): implement reference modal and internal navigation |',s);s=re.sub(r'\| Tree restaurada \|[^\n]+',f'| Tree restaurada | {tree} |',s);s=re.sub(r'\d+ commits alcançáveis',count+' commits alcançáveis',s)
s=s.replace('| Revisão D181 |','| Revisão D182 | 272 aprovados / 0 falhas / 13 ignorados; suplemento 38/38; 89 verificações reais; typecheck 0 |\n| Revisão D181 (histórica) |')
for name in ['agente-window.bundle','operacional.tar.gz']:
 h=hashlib.file_digest((rec/name).open('rb'),'sha256').hexdigest();s=re.sub(r'(?m)^[a-fA-F0-9]{64}  '+re.escape(name)+r'\s*$',h+'  '+name,s);print(name,h)
s=re.sub(r'A comparação de lint no perímetro atual confirmou[^\n]+', 'A comparação de lint no perímetro D182 confirmou 17 erros herdados idênticos em App, nenhum novo; quatro avisos. Os perímetros anteriores permanecem históricos. Os testes focais não substituem a homologação humana.',s)
p.write_text(s,encoding='utf-8');print('HEAD',head,'tree',tree,'commits',count)
