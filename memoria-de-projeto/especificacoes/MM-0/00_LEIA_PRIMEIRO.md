# MM-0 — pacote de especificação para a Arena

16/11/2026 · versão documental 1 · base de código `775e4a6e288b2d343543f254b63ac2e24dcc4d75` · branch de trabalho `0f2e5de2-agente-window`.

**O que esta entrega é:** especificação focal de contratos fundamentais multimodais, critérios de aceite e instruções de entrega verificável. Preparada a pedido do proprietário para implementação futura pela Arena. **Não é implementação nem homologação.** A execução depende da ordem do proprietário ao entregar o pacote; não há autorização para avançar automaticamente para C-2/C-3/MM-I/MM-O.

## Uma pasta para transferir

Envie **esta pasta MM-0 inteira** e dê à Arena acesso ao repositório na revisão indicada (ou posterior, com análise de impacto). Não enviar somente a pesquisa nem apenas um resumo de resultados. O repositório traz os nove canônicos e o código real; dependências devem ser preparadas por máquina, sem copiar node_modules, perfis ou dados pessoais.

## Ordem de leitura obrigatória do pacote

1. `01_SPEC_MM_0.md` — objetivo, resultado observável e limites.
2. `02_CONTRATOS_E_COMPATIBILIDADE.md` — invariantes normativas de domínio.
3. `03_MAPA_DE_IMPLEMENTACAO.md` — donos, arquivos e integrações permitidas.
4. `04_MATRIZ_DE_ACEITE_E_TESTES.md` — requisitos, negativos e provas.
5. `05_VALIDACAO_WINDOWS_E_REGRESSAO.md` — execução isolada, baseline e roteiro humano.
6. `06_ENTREGA_E_AUTORREVISAO_ARENA.md` — execução autônoma, evidências e parada.
7. `07_TEMPLATE_DE_ENTREGA.md` — formulário que a Arena deverá preencher, sem inventar resultados.
8. `REFERENCIAS_E_PRECEDENCIA.md` e `MANIFESTO.json` — proveniência e integridade.

No repositório: ler `AGENTS.md`, canônicos 01/02/03 e decisões vigentes antes de implementar. Se HEAD, arquitetura ou autorização diferirem, documentar impacto antes de aplicar o desenho. Não reabrir G2 sobre aceitar qualquer formato inerte.

## Resultado esperado

Um contrato neutro e verificável para partes/artefatos/capacidade, adaptação de texto legado e composição por portas existentes, sem fingir geração de mídia. A Arena deve corrigir autonomamente falhas dentro desta MM-0, executar cenários negativos e revisar suposições; não basta entregar uma lista de tarefas ou apenas testes de caminho feliz.

MM-0 pode ser homologada sem mídia gerada: as provas são de domínio, compatibilidade e manutenção dos fluxos textuais atuais. Um arquivo de imagem produzido por mock não comprova adapter multimodal; tal adapter está fora deste escopo. A próxima auditoria pode encontrar defeitos, mas a entrega não deve terceirizar à revisão independente os gates mínimos aqui exigidos.

## Situação de partida

C-1 homologada com dívida **C1-EXCLUSAO-01** (primeira exclusão pode recusar por revisão; usuário relata sucesso após F5). Não corrigir nem atribuir causalidade à MM-0 sem evidência nova. P-A/P-B/P-C têm conclusões técnicas próprias; homologação de memória M1–M8/MC1 não é concedida por esta entrega.

Pare após implementar, validar e documentar a MM-0 autorizada. Merge, próxima fatia e homologação humana são decisões separadas do proprietário.