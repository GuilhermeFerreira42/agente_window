# Fontes e precedência

1. Pedido vigente do proprietário: preparar investigação focada e SPEC C-3a/ZIP para Arena, sem implementar. Mandato atual prevalece sobre comandos antigos citados em material histórico.
2. Nove canônicos do checkout atual: contexto/arquitetura/decisões/testes/aceite. Ler originais; não congelar cópia integral de documentos que seguem mudando.
3. Planejamento G1/G2 vigente, cópias de referência deste pacote:
   - [C — Tela central e anexos](referencias/C_SPEC_TELA_CENTRAL_E_ANEXOS.md), §§6–9: destinos, protocolo, lifecycle e critérios C-T09–14/16.
   - [F — Dependências](referencias/F_PLANEJAMENTO_E_DEPENDENCIAS.md): recorte C-3a/C-3b e sequência.
   - [G — Decisões](referencias/G_DECISOES_E_FORMALIZACAO.md): aprovação G1/G2, não usar restrição histórica UTF-8/16 MiB.
   - [H — Multimodal](referencias/H_SPEC_MULTIMODAL_E_CAPACIDADES.md): contrato neutro, armazenamento separado de interpretação, capacidades conservadoras e limites.
4. [Código da base](BASE_CODIGO.json): SHA, arquivos e linhas de âncoras examinadas. Fato de implementação depende do código, não de promessa documental.
5. Fonte primária Node, consultada em 18/11/2026: [fs.copyFile](https://nodejs.org/api/fs.html#fscopyfilesrc-dest-mode-callback) não oferece publicação atômica; [fs.rename](https://nodejs.org/api/fs.html#fsrenameoldpath-newpath-callback) pode substituir destino. **Inferência de arquitetura:** o writer de substituição de JSONL não satisfaz sozinho publicação de upload sem sobrescrita. A primitiva final deve ser testada no volume/SO; a documentação consultada mostra v26.13.1, runtime do projeto permanece fixado em v26.13.0.

Não é necessária nova pesquisa ampla de frameworks para este recorte: os requisitos aprovados, MM-0 e serviços atuais oferecem o ponto de partida. Hipóteses de filesystem/quota estão explicitadas para ensaio da Arena, sem afirmar que foram implementadas. Cópias em referencias são material de origem; suas referências a caminhos externos ou documentos não incluídos não são entradas obrigatórias portáteis. Os nove documentos ativos do pacote 00–08 consolidam os requisitos para execução.
