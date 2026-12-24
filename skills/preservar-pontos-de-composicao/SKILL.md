---
name: preservar-pontos-de-composicao
description: Preserve os limites dos pontos de composição ao adicionar funcionalidades, estado, efeitos ou integrações, ou ao alterar um arquivo de entrada, shell ou orquestrador raiz. Use também ao revisar a distribuição de responsabilidades e os testes de fronteira.
---

# Preservar pontos de composição

O ponto de composição monta a aplicação. Ele conecta módulos e dependências, encaixa superfícies, calcula valores simples de apresentação e encaminha ações aos responsáveis.

## Antes de editar

1. Leia a arquitetura, os limites e as verificações do projeto. Identifique os pontos de composição efetivamente envolvidos pela tarefa.
2. Registre a revisão de partida e, se houver um limite de tamanho, meça os arquivos pelo método do projeto antes de editar. Identifique também quais testes hoje verificam estado, efeitos, I/O e regras.
3. Para cada comportamento novo ou alterado, identifique a responsabilidade, o módulo dono e o teste que prova o contrato. Prefira estender o dono existente. Crie um módulo pequeno com responsabilidade coesa quando o projeto ainda não tiver um dono adequado.

## Durante a mudança

- Coloque regras, transições de estado, validação, persistência e efeitos no módulo responsável. Use interfaces públicas para passar dependências e comunicar decisões.
- Mantenha no ponto de composição a montagem de módulos, as delegações simples e a apresentação. Estado estritamente visual de montagem depende da convenção local e deve ter autorização explícita no projeto.
- Respeite o orçamento local de crescimento. Se o projeto exigir que o ponto de composição não cresça, reorganize a responsabilidade afetada antes de adicionar a ligação e meça novamente. Trate um aumento inevitável como uma exceção a discutir com o proprietário.
- Preserve os fluxos, contratos de chamadas e proteções em vigor. Evite transferir responsabilidades diferentes para um único módulo genérico ou encurtar código só para passar na contagem.

## Antes de entregar

- Revise o diff do ponto de composição e de cada novo dono. Confirme onde ficaram as decisões, o estado e os efeitos. Garanta que cada módulo tenha uma responsabilidade justificável e use as portas públicas dos demais.
- Execute os testes comportamentais e de fronteira que cobrem a mudança. Confira o orçamento usando a mesma métrica da base. Gates vermelhos, aumento acima do orçamento ou cobertura obrigatória ausente deixam a entrega pendente.
- Informe a revisão de base, os módulos responsáveis, as evidências e eventuais limites da verificação. Quando o projeto ainda não tiver uma regra automática, descreva a lacuna e siga as instruções locais para definir ou ampliar esse gate.
