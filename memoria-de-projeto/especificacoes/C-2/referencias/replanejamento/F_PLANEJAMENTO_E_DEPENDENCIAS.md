# F — Planejamento e dependências

13/11/2026 · base `6753cb6d015ce37d6b660a40200a12051a928d5b`. Substitui: somente a próxima ação operacional de extensibilidade, **adiada**, não seus relatórios ou decisões. Plano candidato; nenhuma entrega abaixo foi implementada nesta rodada.

**Revisão G1/G2:** direções aprovadas, G1 com condições; substituído o recorte UTF-8/16 MiB pela arquitetura multimodal progressiva H. A revisão anterior está preservada; aprovação de direção não autoriza executar este plano.

## 1. Ordem e dependências reais

A ordem do proprietário é tecnicamente viável: persistência antes de novos fluxos de criação/arquivos; centro antes da entrega de Configurações; depois discussão ainda não definida e, somente então, eventual retomada de extensibilidade.

```mermaid
flowchart TD
  R[Revisão das SPECs atualizadas e autorização de execução] --> PA[P-A: falhas e recuperação no cliente]
  PA --> PB[P-B: concorrência e publicação recuperável]
  PB --> PC[P-C: exclusão e restauração sem recriação]
  PC --> C1[C-1: Chat e workspace imutáveis]
  C1 --> MM0[MM-0: partes artefatos e capacidades]
  MM0 --> C2[C-2: composer inicial funcional]
  C2 --> C3A[C-3a: armazenamento universal workspace e Chat]
  C3A --> C3B[C-3b: respostas e apresentação base]
  C3B --> U1[U-1: Configurações unificadas]
  U1 --> DISC[Discussão do proprietário ainda não especificada]
  U1 -. subentregas autorizadas individualmente .-> MMI[MM-I e MM-O: adapters nativos progressivos]
  DISC --> EXT[Reavaliar e retomar E1–E6 somente se autorizado]
```

Setas C-3b→U-1 e U-1→Discussão são prioridade de produto, não acoplamento técnico. U-1 não depende de E1 ou de todos os codecs. C-3a/C-3b compartilham a mesma porta de artefatos; não criar dois uploaders/stores. MM-I/MM-O são progressivas: não exigir todas as modalidades simultaneamente para fechar centro/Configurações nem concluir todo codec antes de retomar extensibilidade. Sua posição após U-1 recomenda preservar a prioridade; alterar isso requer priorização do proprietário, sem inventar o conteúdo da discussão futura. Homologação individual é gate de cada entrega.

## 2. Entregas pequenas propostas

| Entrega | Objetivo e escopo fechado | Reuso / componente novo necessário | Dependência e risco | Aceite automatizado e humano |
|---|---|---|---|---|
| **P-A** | Revisão de base/CAS e ACK mínimos no servidor/cliente, criação distinta de atualização; distinguir indisponibilidade/conflito, reter drafts, retentar sem cópia obrigatória, recuperação com destino estável e ACK independente de GET global; idioma e dirty por sessão | Cliente/hook/recovery/notice e fila atuais; contrato de base/ACK e criação no mesmo serviço, estado tipado e consulta por identidade | Retry na mesma sessão só é liberado junto do CAS backend, nunca antes. Resultado incerto não significa falha do commit. Ainda não promete recuperação de crash entre arquivos/banco | S01–S03 convertidas em testes de comportamento corrigido, P-T01–04/10; Windows: falha controlada, recuperação/cópia única, conflito e drafts preservados |
| **P-B** | Publicação JSONL+catálogo recuperável, revisão/ACK sob reinício e diagnóstico por item | SQLite/JSONL/fila/projeção/origens atuais; intenção durável mínima e diagnóstico, conforme G1, sobre o contrato CAS da P-A | Migração/schema e janela de crash. Nenhum segundo banco/runtime. Coordenar campos server-side M/MC1 | P-T01/05/06/09, falhas injetadas antes/depois de cada fronteira e reinício de processo; Windows: dados sintéticos persistem/restauram e falha de um item não esvazia lista |
| **P-C** | Exclusão idempotente sem PUT/run tardio recriar, limpeza retomável e recovery local coerente; arquivo distinto de exclusão | Gestão atual, fila, cancelamento, DELETE/worktree e lifecycle/tombstone no mesmo catálogo | Proteção de worktree sujo/pastas comuns; limpeza que falha não vira sucesso. Preparar integração futura de anexos sem implementá-los agora | S04 ganha recusa esperada no caminho real; P-T07/08 e regressão P-T; Windows: excluir/arquivar/reabrir durante falha e com outra sessão preservada |
| **C-1** | Modalidade explícita, raiz nula de Chat, imutabilidade backend/UI, compatibilidade legada, escopo de histórico próprio e execução sem tools de workspace | Tipos/sessões/contexto/Agir/compositor atuais; adapter de modalidade e guardas de contexto. Seleção mínima Chat/pasta no centro existente | Mudança legítima de contrato, sem migrar legado por rótulo. Nenhuma raiz falsa. Não ampliar M5/MC1 | C-T01–05/08/16, negativos em todos os endpoints relevantes; Windows: Chat sem acesso implícito e pasta original imutável |
| **C-2** | Novo layout central, texto adaptativo, modelo/provedor exatos, modos/permissões/pickers/foco/estados e ações reais de menu | SessionLanding/ChatInput, Casa Provedores, seletores e serviços atuais; apresentação compartilhada do composer | Não copiar ambientes remotos, ações de conta falsas, Autopilot ou pauta de voz. `+` ainda indisponível de forma explícita até C-3 | C-T05–08/15/16, comparação visual equivalente e teclado; Windows: primeiro envio e retry sem perder texto ou mudar alvo |
| **MM-0** | Contratos neutros de partes/artefatos, inputs/outputs, representações, restrições e compatibilidade com texto legado | Tipos/portas atuais de Conversa/Agir/Provedores e composição | Token budget/protocolo não provam modalidade; pool desconhecido não vira suporte | MM-R03/05/06/15/16; fixtures e UI com capacidade desconhecida honesta |
| **C-3a** | Armazenamento de qualquer formato em workspace e Chat, referências comprovadas e transferência segura; sem interpretar por default | Sessões/fila/fs/SQLite, uma porta de artefatos/lifecycle, raízes aprovadas e UI existente | G2 nova: limites medidos/reserva de disco, sem teto geral UTF-8/16 MiB, nenhum exec/extract; storage não concede acesso ao modelo | C-T09–14/16, MM-R01/02/04/11–14; Windows: binário desconhecido, mídia, limites, links/colisões/falhas, arquivo/exclusão e isolamento |
| **C-3b** | Partes/eventos de saída, storage gerenciado, imagem/áudio/vídeo/arquivo, Abrir/Salvar/reabrir e retenção | Mesma porta C-3a, renderers passivos por contrato, cancelamento existente | URL efêmera não é histórico; mídia sem texto é válida; cópia salva no projeto não é gerenciada pela conversa | C-T17/18, MM-R06/08–14/16; fixtures de partes/codec indisponível e Windows: players/download/reabertura/limpeza exclusiva |
| **U-1** | Modal grande inicialmente expandido com Config/Provedores/Personalizações reais, menu único, dirty/foco e tradução de abas/rotas legadas | Frame do modal e três views/repos existentes; props de apresentação controlada, descriptor/nav e adapter de rota no shell | Substituição pontual de D151/04; uma instância por dono; nenhum store/permissão novo, nenhuma retirada E15-d | E-T01–10, suites atuais dos três donos/shell e regressão; Windows: salvar/navegar/fechar/reabrir com drafts e dados reais de fixture |
| **MM-I / MM-O** | Entradas/saídas nativas por protocolo/endpoint: visão/documentos, áudio/vídeo e geração/arquivos/jobs conforme H | Codecs/transportes atuais evoluídos, partes/storage/renderers anteriores | Capacidade documental não prova deployment; endpoint novo precisa SPEC focal/autorização. Sem conversão/serviço extra automático | MM-R03/07–10/13–15; unit/integração por codec, prova real autorizada sintética e homologação individual |

P-A não declara crash/transação ou exclusão completamente resolvidos antes de P-B/P-C. G1 aprovou a direção com condições, não executou migração. Centro fecha após C-3b e homologação dos controles disponíveis, com storage universal e limites de interpretação claros; **não depende de todos os codecs MM-I/MM-O**. Não expor `+` ativo antes de armazenar de fato; distinguir armazenado/não enviado de aceito pela API. Matriz MM-R01–16 em H.

## 3. Gates por entrega

Investigação/requisitos/SPEC desta rodada → revisão do proprietário → formalização autorizada → implementação de **uma entrega** → testes focados + regressão pertinente → pacote de prova → homologação humana → autorização da próxima. Não transformar a aprovação do planejamento em ordem automática para executar todas as linhas.

Cada implementação começa conferindo HEAD/diff, instruções canônicas vigentes e alterações de outros agentes; se divergirem da base, fazer análise de impacto em vez de reaplicar contratos antigos cegamente. Sem instalar/atualizar dependências sem necessidade demonstrada/autorização pertinente. Reutilizar runtime fixado e perfis sintéticos; um erro de TEMP é ambiente, não correção de produto.

Rollback: preservar alterações do usuário; schema aditivo/adapter e backups consistentes somente no escopo de migração aprovado; não restaurar banco inteiro sobre trabalho novo. Commit reversível de código não é prova de downgrade de dados. Ensaiar migração/crash/recuperação em fixture antes de tocar perfil pessoal.

## 4. Dependência de E1: resposta objetiva

**Não há dependência obrigatória de E1** para corrigir persistência, implementar Chat seguro, concluir os controles atuais e unificar o modal. Reutilizar política nativa de Agir, catálogo de Provedores e stores atuais. Contexto imutável/ownership de anexos são contratos desta frente, não autorização genérica de extensões.

Dependem de infraestrutura futura: agentes/instruções automáticas, MCP, hooks/plugins, catálogos/importação geral, perfis personalizados e hierarquia genérica de permissões/configurações. Essas categorias continuam indisponíveis. Não implementar pedaços de E1 para preencher menu.

Quando o proprietário autorizar retomar extensibilidade, reaproveitar E0/E1 preservadas e avaliar alterações de contexto/API/layout desta frente. A E1 anterior pressupunha alguns fluxos de troca de raiz e o modal Personalizações separado; precisará de ajuste de integração, sem reinvestigar tudo nem descartar suas evidências.

## 5. Riscos e informações que continuam abertas

- Causa exata do erro do perfil pessoal não confirmada. Não declarar P-A como cura universal para erro de DB/IO. Futuras provas devem capturar código/etapa sem conteúdo privado.
- CAS e intenções/lifecycle exigem compatibilidade com saves do próprio servidor, origens, eventos e interrupção de execuções. Não atualizar só o browser.
- Chat seguro exige adaptar todo consumidor que hoje pressupõe raiz, inclusive controles de histórico próprios exibidos; não satisfazer o requisito com `workspacePath=''`.
- Uploads são inexistentes além de metadata no HEAD. A arquitetura separa armazenamento universal, capacidade efetiva, transmissão e saída; formato sem codec pode ser guardado. Volume sem publicação exclusiva precisa diagnóstico/alternativa provada. ACK da API não prova compreensão do conteúdo.
- Navegação de settings precisa manter drafts/segredos no dono atual. Reparentar componentes sem preservar estado ou manter duas instâncias não atende.
- M1–M8/MC1 continuam sem aceite humano próprio; regressão técnica desta frente não homologa o programa. A discussão prioridade 4 permanece sem conteúdo especificado.

## 6. Resultado desta rodada

Plano preparado e dependências explicitadas. Não houve implementação de P-A, E1 ou qualquer fatia. Entregar A–G e aguardar revisão/autorização expressa.
