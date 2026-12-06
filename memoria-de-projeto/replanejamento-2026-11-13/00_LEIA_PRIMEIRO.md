# Replanejamento — entrega para revisão

13/11/2026 · produto `6753cb6d015ce37d6b660a40200a12051a928d5b`, branch `arena`, árvore limpa. Substitui a próxima frente operacional de extensibilidade por este novo planejamento; **preserva E0/E1 e seus arquivos**.

**Revisão após aprovação G1/G2:** G1 aprovada com condições de preservação/validação; G2 anterior substituída pela arquitetura multimodal, sem limite geral UTF-8/16 MiB. Receber/armazenar qualquer formato não equivale a interpretar. Revisão anterior preservada em `historico-pre-aprovacao-G1-G2/`. Nenhuma autorização de implementação/canônicos nesta rodada.

## Resultado executivo

Já existem persistência SQLite+JSONL, filas, recuperação local, modos/permissões, catálogo real de modelos e telas funcionais de Config/Provedores/Personalizações. A landing ainda contém controles mock; Chat sem pasta não é modalidade segura no código atual; anexo é metadata sem upload; Config/Provedores continuam em abas separadas.

As provas novas confirmaram lacunas do cliente em falha temporária e recuperação. Causa exata do erro/exclusão no perfil pessoal continua não confirmada. A mudança visual não basta: centro depende de contexto sem raiz e de anexos reais; Settings pode reutilizar o modal e os serviços atuais sem E1.

Prioridade consolidada: **persistência → centro e anexos → Configurações unificadas → discussão ainda não especificada → eventual extensibilidade**. Nenhuma implementação ou mudança canônica nesta rodada.

## Entregáveis

| Pedido | Documento |
|---|---|
| A — Diagnóstico | [Estado dos sintomas e provas](A_DIAGNOSTICO_PERSISTENCIA.md) + [SPEC P de estabilização](SPEC_PERSISTENCIA.md) |
| B — Inventário central | [Controles reais, parciais, mocks e referências](B_INVENTARIO_TELA_CENTRAL.md) |
| C — SPEC central | [Tela, Chat/workspace, modelos, modos, anexos e critérios](C_SPEC_TELA_CENTRAL_E_ANEXOS.md) |
| D — Inventário Settings | [Componentes, stores e categorias](D_INVENTARIO_CONFIGURACOES.md) |
| E — SPEC modal | [Modal único, reuso, navegação/drafts/foco e compatibilidade](E_SPEC_CONFIGURACOES_UNIFICADAS.md) |
| F — Plano | [Entregas pequenas, dependências e homologação](F_PLANEJAMENTO_E_DEPENDENCIAS.md) |
| G — Decisões | [G1/G2 aprovadas, condições e formalização futura](G_DECISOES_E_FORMALIZACAO.md) |
| H — Multimodalidade | [Investigação dos oito provedores/quatro protocolos, contratos, matriz e sequência progressiva](H_SPEC_MULTIMODAL_E_CAPACIDADES.md) |

[Índice de evidências](EVIDENCIAS_REPLANEJAMENTO.md) · [Manifesto de integridade](MANIFESTO_REPLANEJAMENTO.json).

## Verificado nesta rodada

Na investigação anterior, 17 testes aprovados: 13 existentes e quatro sondas de comportamento atual; não são correção ou homologação. **Nesta revisão G1/G2 não foram executados novos testes do produto**, pois código não mudou. Pesquisa local/documental oficial e validação de consistência das SPECs; sem build/inferência/dados pessoais/migração. A causa exata do incidente do perfil continua não confirmada. Vídeos anteriores e suas provas permanecem preservados.

Nove canônicos na mesma versão SHA-256 da leitura integral E0, com releitura dirigida dos contratos nesta rodada. Fontes do produto e sete fontes oficiais 1.146 registradas com hashes. Código-fonte, dependências e canônicos preservados; nenhum store de outro agente modificado.

## Avaliação da revisão e parada

G1/G2 já estão aprovadas como direções; não é necessário decidir extensão por extensão. Revisar os contratos atualizados: storage universal, capacidades por input/output/representação, adapters e apresentação separados. Persistência → centro com storage/partes e limites honestos → Configurações; modalidades nativas progressivas não bloqueiam todas essas entregas. Não há impedimento arquitetural geral comprovado ou nova decisão de produto indispensável para concluir esta revisão. Falta autorização explícita para formalizar canônicos e implementar **uma entrega por vez**.

**Execução encerrada nesta entrega documental. Aguardar revisão; não iniciar P-A, E1 ou outra fatia.**
