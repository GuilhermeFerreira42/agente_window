# Relatório final — investigação MM-O revisada

16/11/2026 · Codex · base do produto `775e4a6` · investigação somente, sem implementação/canônicos/merge.

## Parecer da versão corrigida: APROVADO COM RESSALVAS

A investigação revisada é base suficiente para **levantar as especificações**, começando pela MM-0 conforme a prioridade do proprietário. Não é autorização para implementar nem homologação de modelo/provedor. O material original, arquivado por hash, foi **REPROVADO** na auditoria independente por contradições de ciclo de vida de modelos, alvo de integração e lacunas de confiabilidade/segurança. As correções descritas em 07 resolvem essas afirmações no nível de investigação; contratos e políticas ainda precisarão ser formalizados.

A minuta referida no pedido não foi encontrada e **não foi homologada**. O adendo 07 foi escrito nesta revisão e está identificado como novo. Não é honesto declarar auditoria integral de uma minuta ausente ou maturidade de SPEC definitiva.

## Conclusões verificadas

- Provedores, chat textual, runtime Agir, persistência SQLite/JSONL e tombstone existem; store de artefatos e perfil multimodal funcional não existem no HEAD examinado. Inventário e caminhos: **01**.
- O fluxo visível usa `/api/agir`; integração apenas em `/api/chat` seria insuficiente. Essa fronteira foi corrigida na proposta de saída nativa.
- Um único serviço de artefatos deve receber uploads e saídas, validar/baixar/publicar bytes, manter ownership e servir conteúdo. MM-O normaliza o resultado do provedor e governa sua operação; não mantém outro ledger/downloader de publicação.
- Rotas dedicadas e tools não se excluem. Basta uma infraestrutura compartilhada e entradas progressivas; três motores completos desde o início não são necessários.
- Vídeo assíncrono independe do streaming conversacional. Retenção local, operação remota e referência na mensagem são estados distintos, com tratamento de resultado incerto e cancelamento não confirmado.

## Provedores e referências

A [OpenAI](https://developers.openai.com/api/docs/deprecations) registra a retirada de DALL-E 3 e Videos API/Sora; [Google](https://ai.google.dev/gemini-api/docs/deprecations?hl=en) registra a retirada dos alvos Gemini 2.0/Imagen 3 antigos. Foram removidos dos critérios de novo aceite. Isso não significa que rotas próprias do gateway sejam inexistentes: a documentação atual de [OpenRouter](https://openrouter.ai/docs/guides/overview/multimodal/video-generation) confirma vídeo assíncrono; imagem/fala e descoberta também foram reabertas e documentadas em 02.

Não fixar nomes de modelo na arquitetura. Preservar o alvo exato configurado, evidência e codec. Metadata/API de catálogo não substitui prova de conta. LiteLLM tem metadata consultável; não há justificativa para limitar toda descoberta fora de OpenRouter a tabela estática por marca.

As cinco referências locais foram relidas em SHAs fixados (06). OpenCode fornece padrões inline/stream/queued e normalização; Asset usa cache por instância e buffering, não é armazenamento transacional pronto. DeepSeek present declara arquivo existente, sem copiar os bytes. Qwen ilustra limites realtime; VS Code declara partes/capacidades. O arquivo Ruflo indicado é mock, mas isso não caracteriza todo o repositório. Nenhuma referência vira dependência obrigatória.

## Fronteiras e sequência recomendadas

MM-0 define contratos neutros e compatibilidade; C-3a/C-3b evoluem a única infraestrutura de arquivo/artefato e apresentação; MM-I codifica entrada; MM-O gera/normaliza resultados. Tools nativas de geração não precisam de E1/MCP/plugins, mas continuam subordinadas à autorização do produto. Nenhum arquivo gerado concede filesystem a Chat sem raiz.

Manter as cinco microfatias como responsabilidades, sem cadeia artificial: imagem inaugura integração mínima; fala ou saída nativa podem seguir conforme alvo; vídeo pode ser homologado sem áudio/stream nativo; geração por tool pode seguir a primeira modalidade pronta. Subconjuntos compartilhados precisam manter seu dono mesmo quando implementados na primeira microfatia consumidora. Matriz e gates concretos em 05.

## Contratos, segurança e pendências

03 lista os contratos a levantar: capacidade, pedido/adapter, partes/eventos, publicação, estado incerto/restart, autorização, memória e observabilidade. Arquivo+SQLite+JSONL não se tornam atômicos por usar ledger; reusar intenções/fila/ACK com extensão focal e provas de crash. Não repetir geração paga para recuperar download falho ou submissão de resultado incerto.

04 exige política de download por destino e conexão, sem segredo em redirects, MIME passivo, ownership em todo endpoint, cotas/reservas concorrentes e cancelamento honesto. Range precisa validação HTTP; iframe com scripts/forms e atributo CSP isolado não é receita universal segura. Valores operacionais e preços sem ensaio não são fatos aprovados.

Decisões humanas restantes: primeiro alvo real futuro, política de custo/consentimento e eventuais superfícies ativas; priorização de qualquer antecipação de fatia. Não há nova decisão pendente sobre aceitar extensões/binários inertes: G2 já resolveu essa direção. O restante pode ser detalhado tecnicamente na SPEC sob os princípios existentes.

## Entrega e limites

- Nove documentos da investigação agora: oito revisados e adendo 07 novo. Originais preservados em `../auditoria-MM-O-2026-11-16/originais/` com inventário de hashes.
- Parecer independente e achados por severidade em `../auditoria-MM-O-2026-11-16/PARECER_AUDITORIA_MM_O.md`.
- Verificação documental e estática, sem testes de inferência, downloads de mídia, inicialização de framework, execução de referência ou acesso a dados reais. Nenhum código/canônico modificado.
- MM-0 e MM-O não iniciadas. Ao concluir, **parar para avaliação do proprietário**. Próxima etapa possível: levantamento de SPEC, mediante solicitação própria.