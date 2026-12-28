---
name: preservar-pontos-de-composicao
description: Preserve os limites dos pontos de composição ao adicionar funcionalidades, estado, efeitos ou integrações, ou ao alterar um arquivo de entrada, shell ou orquestrador raiz. Use também ao revisar a distribuição de responsabilidades e os testes de fronteira.
---

# Preservar pontos de composição

O ponto de composição monta a aplicação. Ele conecta módulos e dependências, encaixa superfícies, calcula valores simples de apresentação e encaminha ações aos responsáveis.

## Regra vigente (Agente Window, 28/12/2026)

- **O ponto de composição pode crescer para conectar módulos.** A contagem de linhas serve como **indicador para revisão** — nunca como autorização baseada exclusivamente em um teto fixo.
- **Regras de negócio, estado de domínio, persistência e efeitos com lógica pertencem aos módulos responsáveis.** O ponto de composição guarda só a montagem, as ligações e a apresentação.
- **Critério de revisão:** *“Ao retirar um módulo, devem restar no `App.tsx` apenas as ligações e a montagem que precisam ser removidas.”* (Adapte o nome do arquivo ao projeto; o princípio é o mesmo.)
- **A revisão das responsabilidades e as fronteiras existentes permanecem vigentes.** A contagem complementa a revisão — não a substitui. Fronteiras (testes de composição, portas públicas, disciplina de “extrair primeiro”) não são dispensadas por tamanho.

## Antes de editar

1. Leia a arquitetura, os limites e as verificações do projeto. Identifique os pontos de composição efetivamente envolvidos pela tarefa.
2. Registre a revisão de partida e meça os arquivos pelo método do projeto (ex.: `wc -l`) **para usar como indicador de revisão**, não como teto de autorização. Identifique também quais testes hoje verificam estado, efeitos, I/O e regras.
3. Para cada comportamento novo ou alterado, identifique a responsabilidade, o módulo dono e o teste que prova o contrato. Prefira estender o dono existente. Crie um módulo pequeno com responsabilidade coesa quando o projeto ainda não tiver um dono adequado.

## Durante a mudança

- Coloque regras de negócio, transições de estado, validação, persistência e efeitos com lógica no módulo responsável. Use interfaces públicas para passar dependências e comunicar decisões.
- Mantenha no ponto de composição a montagem de módulos, as ligações, as delegações simples e a apresentação. Estado estritamente visual de montagem depende da convenção local e deve ter autorização explícita no projeto.
- **O ponto de composição pode crescer para conectar módulos.** Quando uma mudança exigir novas ligações, **extraia primeiro a responsabilidade afetada** para o módulo dono e só então ligue — nunca acrescente a regra ao ponto de composição “por enquanto”. Se a contagem divergir do esperado em uma revisão, registre **SHA, medida e causa do crescimento** e confira se as novas linhas contêm apenas montagem e ligações. O crescimento não exige autorização por quantidade de linhas; regras e responsabilidades novas devem ficar nos módulos donos.
- Preserve os fluxos, contratos de chamadas e proteções em vigor. Evite transferir responsabilidades diferentes para um único módulo genérico ou encurtar código só para passar na contagem.

## Antes de entregar

- Revise o diff do ponto de composição e de cada novo dono. Confirme onde ficaram as decisões, o estado e os efeitos. Garanta que cada módulo tenha uma responsabilidade justificável e use as portas públicas dos demais.
- **Aplique o critério de revisão:** ao retirar um módulo, devem restar no ponto de composição apenas as ligações e a montagem que precisam ser removidas. Se sobrarem regras, estado de domínio, persistência ou efeitos no ponto de composição, a entrega está pendente — extraia para o módulo responsável antes de concluir.
- Execute os testes comportamentais e de fronteira que cobrem a mudança. Confira a contagem usando a mesma métrica da base e **reporte-a como indicador** (base, medição, causa da variação), não como aprovação por limite. Gates vermelhos, cobertura obrigatória ausente ou fronteiras violadas deixam a entrega pendente, independentemente da contagem.
- Informe a revisão de base, os módulos responsáveis e as evidências. Quando o projeto ainda não tiver uma regra automática para uma fronteira importante, descreva a lacuna e siga as instruções locais para definir ou ampliar esse gate.
