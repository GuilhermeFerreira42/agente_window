# Roteiro humano e template de entrega

## 1. Homologação Windows — arquivos/conversas descartáveis

1. Em Chat sem pasta, anexar imagem pequena. Ela aparece na conversa, amplia/fecha com Escape e baixa idêntica. F5 preserva sem enviar o arquivo ao modelo.
2. Anexar áudio WAV e vídeo WebM de teste. Tocar, pausar e mudar a posição; nada deve tocar sozinho ao reabrir. Se outro formato for incompatível, há motivo e download.
3. Anexar PDF ou arquivo genérico: nome/tamanho/download corretos, sem fingir player nem executar conteúdo.
4. Reabrir resultado do produtor local de teste da Arena com texto e arquivos (comprovante integrado): ordem preservada, mídia somente não é erro de resposta vazia. Não exigir uma API real de geração de imagens nesta entrega. A demonstração usa ambiente isolado de teste, nunca endpoint oculto do perfil de uso.
5. Recarregar e reiniciar o servidor de teste com provedor desligado. Resultados prontos continuam abrindo; arquivo removido informa indisponibilidade sem sumir com a conversa inteira.
6. Com pasta de teste, salvar cópia explícita de upload; excluir apenas a conversa. A cópia e o original permanecem, gerenciados exclusivos da conversa seguem cleanup testado. Não apagar pasta real para testar.
7. Tema claro/escuro e janela pequena, teclado, retorno de foco e troca de conversas: interface usável e reprodução interrompida ao sair.

São testes do fluxo humano, complementares aos automatizados. O proprietário declara aceite depois de conferir; C-3b não homologa MM-I/MM-O, M1–M8/MC1 nem outras frentes.

## 2. Preencher na entrega — não substituir por “tudo verde”

- Branch, base e HEAD exatos; arquivos alterados; sem merge; App: responsabilidades acrescentadas/transferidas e justificativa.
- R01–R12 → T/E → evidência observável → resultado → limitações. Matriz completa, inclusive negativos.
- T01–T32: suíte/nome de teste, o que era vermelho e passou, casos ainda não executados. E01–E12: servidor/fixtures reais, screenshot/trace e SHA do download.
- Base/ampla atual no mesmo SO/runtime: falhas/skips novos, resolvidos e idênticos nominalmente. Coleta interrompida não é falha “conhecida”.
- Foco, E2E C-3a/C-1/C-2/C-3b, tipos, build, lint delta com comandos/HEAD/exits; sobreposição de testes declarada.
- Codecs medidos no browser/SO e fallback, raiz/papel gerenciado efetivo, ownership/cancelamento/cleanup/replay e reinício. Demonstração do produtor local pela porta de produção interna, sem codec de provedor alegado.
- Migração aditiva e legado preservados. Nenhum arquivo do usuário renomeado; nenhuma credencial/URL temporária em snapshot.
- Scripts portáveis, passos Windows e resultados esperados; Linux medido e Windows pendente claramente separados quando aplicável.
- Ponto de parada: **tecnicamente pronta para homologação**, nunca “homologada” sem declaração do proprietário. Lista objetiva do que falta, se houver.

Evidências extensas e screenshots fora do repositório, na memória operacional acordada; resumo portátil nos nove canônicos. Não adicionar logs brutos em docs ativos nem criar décimo canônico.
