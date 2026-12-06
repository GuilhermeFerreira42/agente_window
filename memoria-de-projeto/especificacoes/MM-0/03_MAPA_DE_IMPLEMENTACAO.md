# 03 — Mapa de implementação e responsabilidades

Todos os caminhos de código abaixo são relativos a `platform/apps/workbench-v2/`. Esta tabela autoriza localização, não obriga alteração em arquivos fora do escopo funcional.

| Local | Mudança esperada / limite |
|---|---|
| `src/domain/multimodal/contrato.ts` | Uma definição dos tipos neutros e resultados de validação |
| `src/domain/multimodal/mensagens.ts` | Adaptação textual, projeção inversa e validação de envelope |
| `src/domain/multimodal/artefatos.ts` | Validação pura de metadata; sem fs, crypto, DB ou resolução por path |
| `src/domain/multimodal/capacidades.ts` | Identidade, resolução e interseção puras; sem rede/descoberta ativa |
| `src/domain/multimodal/index.ts` | Porta de domínio pública, sem carregar UI/servidor |
| `src/domain/multimodal/__tests__/{mensagens,artefatos,capacidades,integracao}.test.ts` | Casos mínimos do documento 04, com negativos e fixtures sintéticas |
| Contratos e barrels públicos de `casas/{conversa,agir,provedores}` | Import/reexport **de tipos** por composição; nenhuma cópia divergente do esquema; contratos ativos legados não se tornam multipart nesta fatia |
| `src/domain/projecaoTranscript.ts`, `src/server/session-persistence/checkpoint.ts`, clientes/recovery | Ler e testar compatibilidade; não adicionar persistência nova nem regravar dados para justificar a MM-0 |
| `src/App.tsx` | **Nenhuma regra nova nem integração de geração.** Glue existente deve continuar funcionando; não mover o escopo para o App |
| Editor/Explorer, terminal, renderer, rotas de execução, DB, configs pessoais | Fora do escopo de alteração funcional |

Arquivos podem ser agrupados se isso reduzir trivialidade, mas o barrel público e as responsabilidades devem permanecer claros. Caso altere os nomes sugeridos de teste, atualizar todos os comandos e rastreabilidade na entrega; nunca entregar runner que seleciona zero arquivos e se diz verde.

## Contratos existentes a preservar

- Conversa: `contract.ts` mantém protocolos, content e eventos textuais. Um alias multimodal novo não significa que o endpoint aceite mídia.
- Agir: fluxo visível passa por `iniciarAgirReal` e `vizinho.ts`. MM-0 não muda tools, política de aprovação, seleção/configuração congeladas ou o modo ask no Chat.
- Provedores: CapacidadeContexto é token budget. PerfilMultimodal é composição adicional de domínio, não substitui `limites`, fontes de D198 ou schema v4 do arquivo salvo.
- Persistência: projeções whitelisted, revisão/mutation/ACK, recovery copies e tombstone continuam reais e inalterados. Nenhuma tabela, coluna ou protocolo de arquivo novo é necessário para tipos/funções puras.

## Provas de integração que cabem na MM-0

Fixture importa tipos públicos pelas portas de Provedores/Conversa/Agir, representa o mesmo contrato e verifica compatibilidade/assignability no typecheck. Teste de legado adapta uma mensagem, projeta o texto e passa pela projeção atual sem mudar o objeto original. Fixture multimodal é validada pelo núcleo e devolve diagnóstico ao tentar reduzi-la a texto; não a envia à API atual.

A UI continua textual e não anuncia mídia; smoke da landing/Chat confirma isso com dados sintéticos. Não criar label/checkbox que “ative” um adapter inexistente, nem exigir servidor de mídia fake em produção para preencher a demonstração.

## Disciplina de alteração

Conferir diff e base antes de editar. Corrigir autonomamente testes e implementação que falharem dentro deste escopo. Não afrouxar fronteiras/validadores ou bypassar caminho real no ambiente de teste. Erro de ambiente deve vir com diagnóstico reproduzível; não atribuir falhas a legado sem comparação nominal. Sem novos frameworks, pacotes ou dependências de runtime para validação de tipos simples.

A dívida de tamanho/responsabilidades do App e C1-EXCLUSAO-01 continuam registradas; não incorporá-las silenciosamente. Se novo defeito de alto risco impedir MM-0, mostrar a reprodução e a relação causal antes de ampliar trabalho. Não apagar dados nem esconder falha preexistente ao validar.