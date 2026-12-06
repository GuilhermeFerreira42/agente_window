---
name: memoria-de-projeto
description: Mantém a memória de trabalho legível para pessoas e agentes. Use para retomar tarefas, registrar decisões, arquivar evidências de projetos versionados ou preparar uma entrega para continuidade.
---

# Memória de projeto

Deixe contexto suficiente para que outra sessão consiga retomar o trabalho com o repositório e o registro de estado. Reutilize os documentos e as convenções do projeto. Aplique esta habilidade à continuidade do desenvolvimento. O armazenamento de memória do produto segue os requisitos próprios do produto.

## Onde guardar cada coisa

- **No Git.** Mantenha o estado atual, as decisões que afetam o trabalho futuro e os passos essenciais para retomar ou reproduzir uma validação. Use referências relativas ao repositório. Quando o projeto ainda não tiver um lugar para isso, comece com `docs/estado-atual.md`. Registre decisões ali e separe-as em outro documento quando o volume justificar.
- **Fora do Git.** Guarde capturas, vídeos, logs extensos, saídas brutas de testes e cópias de recuperação em um local externo acordado. Quando forem relevantes, registre no estado atual o nome do artefato, o que ele demonstra, a revisão correspondente e como encontrá-lo. O resumo versionado precisa continuar compreensível se o artefato ficar indisponível.
- **Acesso.** Mantenha segredos e dados pessoais fora das notas e das referências. Trate evidências externas como material com acesso controlado. Use as permissões e o processo de publicação do projeto para commits, envios e compartilhamentos.

## Organizar a memória para quem vai ler

- **Entrada curta.** Use `COMECE_AQUI.md` para indicar o próximo passo e apontar para `ESTADO_ATUAL.md`, para as especificações em uso e para o índice do arquivo morto. Atualize a entrada quando a prioridade mudar.
- **Estado vigente.** Atualize o registro existente quando uma etapa terminar. Inclua o resultado, as pendências e o próximo passo. Mova notas de retomadas antigas para o histórico quando ocuparem o lugar das orientações vigentes.
- **Arquivo morto.** Agrupe testes, revisões e entregas encerradas e aponte para elas por um índice. Guarde o relatório final e o mínimo necessário para comprovar ou reproduzir o resultado. Ajuste e confira as referências quando mover material. Quando um artefato já tiver sido removido, indique sua indisponibilidade no registro histórico pertinente.
- **Limpeza.** Antes de propor excluir algo, confirme se é duplicado, se pode ser recriado a partir de uma revisão registrada ou se foi superado por evidência equivalente. Logs intermediários, instalações, caches, perfis descartáveis e cópias de teste são os primeiros candidatos. Preserve evidências únicas, material necessário a pendências e arquivos de recuperação úteis. Execute exclusões somente dentro da autorização do proprietário.
- **Convenção da Arena.** Preserve `e0-fontes/` como acervo de referência. Ao preparar a memória para entrega à Arena, diferencie o material necessário ao trabalho do acervo histórico. Confira o conteúdo, o tamanho e possíveis dados pessoais ou credenciais antes de compartilhar o pacote.

## Retomar

1. Leia as instruções do repositório e localize seu registro de estado. Confira branch, revisão e alterações locais antes de aplicar a próxima ação descrita.
2. Use o registro para reconstruir objetivo, decisões e pendências. Se o código ou o Git divergirem das notas, verifique o que mudou e corrija o registro com os fatos confirmados. Preserve alterações locais do usuário.
3. Consulte evidências externas quando forem necessárias para reproduzir, validar ou recuperar algo. Se uma evidência estiver ausente, registre a lacuna quando ela afetar o próximo passo.

## Registrar um ponto de retomada

Atualize o registro existente quando houver uma mudança relevante, como decisão, validação, bloqueio, entrega ou interrupção. Use apenas os campos úteis para a próxima sessão.

- **Objetivo e escopo.** Trabalho em andamento e limite acordado.
- **Ponto de partida.** Branch e commit de referência, com indicação de mudanças locais pendentes, quando houver.
- **Estado e validação.** O que foi concluído, quais verificações foram executadas, seus resultados e o que ainda depende de teste ou aceite humano.
- **Decisões.** Escolha, motivo e impacto para o próximo trabalho. Aponte para o registro existente quando já houver um.
- **Próxima ação.** Primeiro passo executável e dependências ou bloqueios relevantes.
- **Evidências e recuperação.** Referências úteis e, quando houver um ponto de recuperação, revisão coberta e status da verificação. Registre a restauração como verificada somente após testá-la.

Mantenha uma fonte principal para o estado de cada frente de trabalho. Registre mudanças duráveis ali e remeta ao histórico do Git para os detalhes das alterações. Em outro computador, comece pelo repositório e transfira separadamente apenas os artefatos externos necessários.
