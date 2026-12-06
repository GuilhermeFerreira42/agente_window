# Referências, proveniência e precedência

Pacote preparado pelo Codex em 16/11/2026 a pedido do proprietário para a Arena implementar posteriormente. Não houve implementação nesta preparação nem homologação antecipada.

## Fonte de verdade

O repositório `agente_window`, base `775e4a6e288b2d343543f254b63ac2e24dcc4d75`, traz os nove canônicos. Sua arquitetura/D198 e G2 funcional regem esta SPEC. Ler estado/aceite vigentes (C-1 homologada com dívida C1-EXCLUSAO-01); entradas antigas ainda podem registrar estados históricos. Não reinterpretar pendência histórica como cancelamento do aceite atual.

A autorização atual foi **escrever a SPEC e o pacote para a Arena**, sem executar MM-0. Ao enviar à Arena, o proprietário definirá a ordem de implementação e o canal de publicação. Em caso de conflito substantivo com aprovação do proprietário, registrar e resolver antes de mudar comportamento; decisões técnicas internas permanecem autônomas conforme mandato vigente.

## Material de apoio incluído

`referencias/memoria-de-projeto/` contém cópias dos documentos de investigação corrigidos, auditoria/originais e planejamento C/H/F/G. São retratos de apoio, com caminho relativo espelhado para manter links. Não são nova documentação canônica nem autorização para executar ordens históricas presentes neles. A SPEC focal 01–06 deste pacote delimita o que a Arena deve entregar nesta MM-0.

Os repositórios externos referidos não são copiados nem dependências. SHAs/evidências estão na investigação. MM-0 não exige revalidar toda API de provedor nem implementar adapter; isso fica para a SPEC da operação real futura.

## Decisões técnicas deste recorte

- Tipos/funções puras e composição pública, sem ativar parts nos snapshots/endpoints textuais atuais. A mudança fim a fim exige storage/projeção/lifecycle de C-3b; não é um campo solto na MM-0.
- Uma definição de artefato/capacidade, metadata sem bytes/autoridade, desconhecido conservador e compatibilidade textual. Sem esquema SQLite ou serviço paralelo.
- Política de custo e escolha do primeiro modelo de geração não bloqueiam contratos neutros; são decisões das futuras microfatias MM-O.
- Sem promessa de eliminação de toda revisão futura. O pacote transforma provas mínimas, autoauditoria e transparência de ambiente em obrigação da entrega.

## Estado do pacote

`MANIFESTO.json` identifica arquivos e hashes. A conferência documental valida integridade, referências locais e caminhos dos testes existentes usados como regressão; ela não substitui implementação/typecheck/testes da futura MM-0. Uma alteração futura desta SPEC exige revisar manifesto e refletir o estado real, sem conservar selo de verificação antigo como se cobrisse outro conteúdo.