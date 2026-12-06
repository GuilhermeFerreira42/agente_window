from pathlib import Path
import json, shutil, subprocess

mem = Path('C:/Users/Usuario/Desktop/arena/memoria-de-projeto')
ev = mem / 'validacao-c3a-8af269e-2026-11-19'
repo = Path('C:/Users/Usuario/Desktop/arena/agente_window')
fontes = {
 'foco': Path('C:/Users/Usuario/c3a-8af269e-foco-20261119'),
 'sondas9': Path('C:/Users/Usuario/c3a-8af269e-sondas9-20261119'),
 'sondas13v2': Path('C:/Users/Usuario/c3a-8af269e-13v2-20261119'),
}
for nome, origem in fontes.items():
    destino = ev / nome
    destino.mkdir(exist_ok=True)
    for arq in origem.iterdir():
        if arq.is_file():
            shutil.copy2(arq, destino / arq.name)

estado = subprocess.check_output(['git','status','--porcelain'], cwd=repo, text=True)
head = subprocess.check_output(['git','rev-parse','HEAD'], cwd=repo, text=True).strip()
assert head.startswith('8af269e') and not estado
for nome in ['anexos','e2e-c3a','e2e-c1','e2e-c2','typecheck','lint-alterados','build']:
    assert json.loads((ev / (nome+'-status.json')).read_text())['exit'] == 0
result = dict(head=head, plataforma='Windows', node='26.13.0', parecer='Aprovada tecnicamente para homologação humana', foco=204, anexos=79, borda=7, sondas=9, sondas13v2=13, e2e={'C-3a':10,'C-1':6,'C-2':17}, build=0, typecheck=0, lintAlterados=0, arvoreLimpa=True, homologacaoHumana=False, amplaReexecutada=False, codigoAlteradoPeloRevisor=False, commitPushMergePeloRevisor=False)
(ev/'RESULTADO_WINDOWS.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
parecer = '''# Parecer final da C-3a — 19/11/2026

**Resultado: aprovada tecnicamente para homologação humana no commit 8af269e.** Não foram encontrados bloqueios no perímetro revisado. O aceite humano continua pertencendo ao proprietário.

## Correção U4 confirmada

Foi feito pull com fast-forward de b5cb48d para 8af269e na branch 0f2e5de2-agente-window. A mudança de implementação é localizada em `platform/apps/workbench-v2/src/server/session-persistence/attachments/recuperacao.ts`: a reserva inicial da identidade precisa estar durável antes de materializar a cópia. Uma identidade já lida do plano persistido permite continuar a recuperação posterior, preservando o comportamento U3.

A reprodução independente confirmou: falha na reserva inicial deixa **zero cópias**; retirada a falha e reaberto o banco, a retentativa produz **uma cópia**; nova retentativa mantém **uma cópia e o mesmo mapa**. As oito reproduções anteriores também passaram. Não foi necessário criar nova arquitetura ou exigir funcionalidades de outra fatia.

## Execuções locais nesta revisão

Windows, Node 26.13.0, perfis e arquivos sintéticos isolados:

| Verificação | Resultado |
| --- | --- |
| Runner de foco da SPEC | 204/204, sem falhas ou pulados, exit 0 |
| Anexos e fronteira HTTP | 79 + 7 = 86/86 |
| Reproduções independentes, incluindo U4 | 9/9 |
| Sondas anteriores v2 | 13/13 |
| E2E C-3a | 10/10, sem pulados ou flaky |
| E2E C-1 | 6/6, sem pulados ou flaky |
| E2E C-2 | 17/17, sem pulados ou flaky |
| Tipos | exit 0 |
| Lint dos dois arquivos alterados de implementação/teste | exit 0 |
| Build oficial | exit 0 |

Contagens de baterias sobrepostas não devem ser somadas como testes únicos. Logs, relatórios JSON, comandos e script de execução estão nesta pasta; foco e sondas foram copiados para subpastas. A árvore Git permaneceu limpa após os checks.

## Limites e decisão

A suíte ampla e sua comparação nominal com a base **não foram repetidas nesta rodada no Windows**. Os números da ampla Debian continuam sendo evidência relatada pela Arena. Os checks locais acima foram executados no novo commit; não se reutilizaram os números Windows do commit anterior como prova da U4. Isso não constitui garantia de ausência de qualquer defeito fora do perímetro testado.

Não houve alteração de código, documentos canônicos ou 08 pelo revisor; nenhum commit, push ou merge. Dados reais e a instância de uso na porta 5174 não foram alvo. MM-I/MM-O e C-3b não foram implementadas ou homologadas por consequência.

**Próximo passo:** executar o roteiro humano curto desta pasta e registrar o aceite somente se o proprietário concordar. A revisão técnica não exige nova rodada de correções antes dessa homologação. Não iniciar C-3b nem fazer merge automaticamente.
'''
(ev/'PARECER_FINAL_C3A.md').write_text(parecer,encoding='utf-8')
(ev/'ROTEIRO_HOMOLOGACAO.md').write_text('''# Homologação humana da C-3a

Use conversas e arquivos descartáveis.

1. Em Chat sem pasta, anexe um arquivo pequeno, envie e baixe novamente. Confira que o conteúdo é o mesmo.
2. Recarregue com F5 e confira que o anexo continua disponível na conversa certa.
3. Em conversa com pasta de teste, marque “Salvar cópia na pasta do projeto”. Confira a cópia em `uploads/` dessa pasta e o download na conversa.
4. Apague apenas a conversa de teste. Confira que a cópia explícita no projeto e o arquivo original escolhido continuam preservados.

Não é esperado que o modelo interprete imagens, PDFs ou gere mídia nesta fatia. Se os fluxos atenderem ao esperado, o proprietário pode declarar a C-3a homologada. O aceite não foi registrado automaticamente por esta revisão.
''',encoding='utf-8')
bloco = '''## Estado vigente — C-3a 8af269e pronta para homologação humana, 19/11/2026

Pull fast-forward b5cb48d→8af269e, mesma branch 0f2e5de2-agente-window; árvore limpa. U4 corrigida e comprovada independentemente: 0 cópias durante falha inicial, 1 após retry e 1 no replay, mesmo mapa. Todas as reproduções anteriores passam. Parecer em `validacao-c3a-8af269e-2026-11-19/PARECER_FINAL_C3A.md`, evidências em RESULTADO_WINDOWS.json e logs da mesma pasta.

Windows/Node 26.13.0: foco 204/204; anexos 79/79 + borda 7/7; sondas independentes 9/9 e 13v2 13/13; E2E C-3a 10/10, C-1 6/6, C-2 17/17 sem skips/flaky; tipos, lint dos alterados e build exit 0. Ampla não repetida nesta rodada. Dados sintéticos/perfis isolados; servidor de uso 5174 não operado.

Conclusão: aprovada tecnicamente para homologação humana, sem bloqueio encontrado no recorte revisado. Sem aceite humano automático, sem alteração de código/canônicos pelo revisor, sem commit/push/merge, sem C-3b. Próximo passo é o proprietário executar o roteiro humano e decidir aceite. Registros abaixo são históricos.

'''
for nome, texto in [('ESTADO_ATUAL.md',bloco),('COMECE_AQUI.md', '## Retomada — C-3a 8af269e pronta para homologação, 19/11/2026\n\nLeia `validacao-c3a-8af269e-2026-11-19/PARECER_FINAL_C3A.md` e `ROTEIRO_HOMOLOGACAO.md`. U4 e gates Windows passaram; nenhum bloqueio encontrado no recorte. Aceite humano ainda pendente. Sem código/canônicos/commit/push/merge pelo revisor; C-3b não iniciada. Detalhes em ESTADO_ATUAL e RESULTADO_WINDOWS.json.\n\n')]:
    arq=mem/nome
    arq.write_text(texto+arq.read_text(encoding='utf-8'),encoding='utf-8')
print(json.dumps(result,ensure_ascii=False))
