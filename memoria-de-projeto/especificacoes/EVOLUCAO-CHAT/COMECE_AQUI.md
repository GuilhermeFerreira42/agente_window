**Vigente após c6206a8 · [Segunda auditoria Windows](auditoria-windows/segunda-auditoria/README.md).** A Arena já executou a primeira rodada. Partir de candidato/entrada-chats-interface em c6206a8 ou descendente conferido. Priorizar N12 e N01–N11 e revisar N13–N22 e lacunas adicionais. A prova adicional falhou em 11 das 16 verificações. Não voltar a 48e25a8.

**Vigente em 30/12/2026.** [Auditoria Windows e instruções para a Arena](auditoria-windows/README.md). A candidata publicada 48e25a8 substitui os SHAs e as instruções de bundle abaixo. As referências anteriores ficam como histórico.

# Evolução do campo de mensagem, chats e agentes

SPECs candidatas de 28/12/2026. Produto de partida arena@db46292; memória de partida 881e4ea. Referência de estudo VS Code 1.151.1, commit 5333c1dd678257d8b3d71cbd683e0923ad2d3d0d. O pacote acrescenta planejamento aos nove canônicos. Não autoriza implementação, não altera aceites e não substitui a arquitetura vigente.

## Documentos

1. [Integração no monolito modular](ARQUITETURA.md).
2. [Entrada de arquivos e referências](SPEC-ENTRADA.md).
3. [Ciclo de vida dos chats](SPEC-CHATS.md).
4. [Aparência e feedback](SPEC-APARENCIA.md).
5. [Delegação multiagente](SPEC-MULTIAGENTE.md).

## Sequência proposta

| Entrega | Resultado observável | Dependência |
|---|---|---|
| Entrada | Arrastar, selecionar com @ e colar convergem para anexos/referências reais | Origem, destino e política de armazenamento definidos |
| Chats | Fechar, reabrir e excluir preservam os demais chats | Publicação e controle de execução por alvo |
| Aparência | Controles legíveis, alinhados e com finalidade clara | Ações de chat definidas para o layout final |
| Multiagente | Pai delega tarefas, acompanha filhos e recebe resultados | Ciclo de vida, autoridade e recuperação durável |
| Retomada multimodal | Retomar pendências MM-I e deliberar sobre MM-O | Decisão posterior do proprietário |

Pesquisa e preparo ocorreram em paralelo com três agentes desta sessão. Implementações que alterem os mesmos contratos devem ser integradas em sequência. Multiagente é orquestração. Receber um arquivo não comprova capacidade de interpretá-lo.

## Situação e evidências

Leitura de código e documentação, sem execução do aplicativo, testes de interação, migrações ou exclusões. Os critérios dos documentos são provas futuras. Cada SPEC indica as fontes e as decisões pendentes. O coordenador conferiu diretamente os contratos de contexto persistido, envio de anexos e execução Agir, além das pesquisas anteriores.

O clone local está em referencias-locais/vscode na raiz deste repositório, ignorado por .git/info/exclude. Não publicar essa cópia. Preservar tag, commit e avisos de licença ao extrair código. Há registro local de estudo e de origem na mesma pasta ignorada.

## Decisões principais para revisão

| Tema | Recomendação candidata | Situação |
|---|---|---|
| Referência recente | Usar 1.151.1 nos recortes deste pacote, conforme escolha do proprietário | Explicitar alcance frente à D71 histórica antes da implementação |
| Arquivo do Explorer | Referência identificável com nome e caminho consultável | Experiência e fontes privadas pendentes |
| Fechar chat | Ocultar e permitir reabrir, sem cancelar por implicação | Pendente |
| Principal e último chat | Seguir referência recente, protegendo o principal e mantendo exclusão da sessão como comando próprio | Pendente |
| Feedback | Ocultar controles sem finalidade aprovada e preservar marcações antigas | Pendente |
| Multiagente | Primeira entrega delimitada, com duas tarefas e resultados fora de ordem; considerar leitura antes de edição concorrente | Escopo, permissões, modelo e concorrência pendentes |

O pacote está pronto para revisão de produto. Decisões pendentes impedem tratá-lo como contrato final de implementação. A publicação deste planejamento foi autorizada pelo proprietário; isso não autoriza implementação.

## Retomada da candidata

[Primeira etapa visual, galeria e critérios](RETOMADA-VISUAL.md).
