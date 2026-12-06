# Replanejamento — entrega para revisão

13/11/2026 · produto `6753cb6d015ce37d6b660a40200a12051a928d5b`, branch `arena`, árvore limpa. Substitui a próxima frente operacional de extensibilidade por este novo planejamento; **preserva E0/E1 e seus arquivos**.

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
| G — Decisões | [Já decididas, G1/G2 pendentes e formalização futura](G_DECISOES_E_FORMALIZACAO.md) |

[Índice de evidências](EVIDENCIAS_REPLANEJAMENTO.md) · [Manifesto de integridade](MANIFESTO_REPLANEJAMENTO.json).

## Verificado nesta rodada

17 testes aprovados: 13 existentes de cliente/recuperação e quatro sondas externas de comportamento atual. Não são testes de uma correção já aplicada nem homologação. Sem build/suíte global, inferência de produto, dados pessoais ou operações destrutivas reais. Vídeos fornecidos analisados visualmente e com transcrição automática local auxiliar; referência concreta 1.146 e commit confirmados pelo About e tag pública. Não foi afirmada fidelidade pixel a pixel.

Nove canônicos na mesma versão SHA-256 da leitura integral E0, com releitura dirigida dos contratos nesta rodada. Fontes do produto e sete fontes oficiais 1.146 registradas com hashes. Código-fonte, dependências e canônicos preservados; nenhum store de outro agente modificado.

## Avaliação solicitada e parada

Revisar o conjunto e fechar G1 (protocolo durável/compatibilidade) e G2 (recorte inicial dos anexos). As regras funcionais de modalidade, destinos, ordem e modal já foram dadas pelo proprietário e não estão sendo reabertas. Depois da revisão será necessária autorização explícita para formalizar canônicos e implementar **uma entrega por vez**.

**Execução encerrada nesta entrega documental. Aguardar revisão; não iniciar P-A, E1 ou outra fatia.**
