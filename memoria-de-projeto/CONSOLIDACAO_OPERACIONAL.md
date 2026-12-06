# Consolidação da memória de trabalho

12/11/2026 · reorganização operacional expressamente autorizada pelo proprietário após a preparação da especificação E1. Não é migração do produto.

## Organização e preservação

Home operacional único: `C:/Users/Usuario/Desktop/arena/memoria-de-projeto/`, com [COMECE_AQUI.md](COMECE_AQUI.md) e [ESTADO_ATUAL.md](ESTADO_ATUAL.md) como entrada/estado corrente.

Destino da Arena Operacional: `C:/Users/Usuario/Desktop/arena/memoria-de-projeto/arena-operacional/`. Preservar a árvore inteira como acervo, sem mesclar por basename, deduplicar, excluir logs, editar checkpoints ou reescrever caminhos históricos. Relatórios E0 e E1 permanecem no home; materiais antigos conservam sua hierarquia e contexto.

Compatibilidade concluída: `C:/Users/Usuario/Desktop/arena/arena-operacional` é uma **junction de diretório** para o destino. São dois caminhos para os mesmos arquivos, não duas cópias nem dois stores. Referências atuais que usam o caminho antigo continuam encontrando o acervo; caminhos de outras máquinas já registrados nos scripts continuam históricos e não foram “corrigidos” sem análise.

Scripts próprios do painel usam seu diretório para status/HTML/verificadores; preservá-los juntos mantém essas referências locais. Scripts com `/home/user/...` ou antigo Desktop precisam de avaliação antes de uma futura execução. Não foi executado script histórico, inicializador, restaurador ou dashboard para realizar a consolidação.

## Verificação e recuperação

`verificar-consolidacao.mjs` é utilitário operacional somente de inventário/verificação: lê arquivos, calcula SHA-256 e escreve manifests; não move nem apaga dados. `MANIFESTO_CONSOLIDACAO.json` registra caminhos relativos, diretórios, tamanho e digest de cada arquivo original, sem copiar seu conteúdo para o relatório. A movimentação usou uma operação de diretório no mesmo volume após verificar os caminhos absolutos dentro da área autorizada.

`VERIFICACAO_CONSOLIDACAO.json` foi emitido após todos os caminhos/tamanhos/hashes e diretórios coincidirem no destino e a junction antiga resolver para ele. Nenhum arquivo do produto ou perfil pessoal fora do acervo foi tocado.

O inventário é controle de integridade, **não backup independente** contra falha do volume. A junction mantém compatibilidade, não uma segunda cópia. Uma eventual reversão futura exigiria primeiro conferir o manifesto, parar usuários do acervo e validar os dois caminhos; não mover/apagar por seguir instrução histórica automaticamente. Nenhuma restauração de ambiente/produto foi ensaiada nesta rodada.

## Estado

**Consolidação concluída e verificada em 12/11/2026, 23:48:13 UTC (20:48:13 em São Paulo).** Preservados **38.412 arquivos**, **8.140 subdiretórios**, **2.426.740.026 bytes**. Comparação integral dos SHA-256, tamanhos, caminhos e diretórios: nenhuma divergência. Junction antiga resolvendo para o destino: confirmada. Manifesto original SHA-256 `01213c78146b7015f1ac0b8607d1c2a3bd1953751990601a17aef3368a128b3f`.

O estado atual foi consolidado por índice, não por reescrita dos diários/painéis antigos. Nomes iguais de provas de épocas diferentes permanecem em suas pastas originais, sem sobrescrita. Os relatórios novos e o relatório complementar fornecido permaneceram no home de memória de projeto.
