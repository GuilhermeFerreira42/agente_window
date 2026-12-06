# 03 — Fronteiras e alternativas arquiteturais

16/11/2026 · **recomendações candidatas**, não contratos aprovados nem serviços existentes.

## Donos e dependências

| Fatia | Responsabilidade proposta | Não deve assumir |
|---|---|---|
| MM-0 | Partes ordenadas, referência de artefato, evidência por direção/operação/representação, identidade e compatibilidade com texto legado | Rede, ledger pronto, scheduler, codecs de todos os provedores |
| C-3a | Recepção universal, referências de workspace, ingestão binária, reservas e ownership, na única porta de arquivos/artefatos | Interpretar, extrair ou transmitir automaticamente todo arquivo recebido |
| C-3b | Completar o mesmo serviço de artefatos para saídas; materialização, publicação, entrega/Range, renderers passivos, abrir/salvar/reabrir/lifecycle | Chamar uma marca/modelo, estimar resposta do provedor ou criar outro storage |
| MM-I | Codificar entradas autorizadas por alvo/rota/codec efetivo | Reimplementar upload/ledger ou fazer conversão implícita |
| MM-O | Solicitar geração, traduzir parâmetros/resultados, controlar operação e política de custo/cancelamento remoto | Escrever diretamente paths de storage ou persistir segundo histórico |
| E1–E6 | Descoberta/instalação/execução de extensões, agentes/MCP/plugins e autorização correspondente | Tornar extensão/framework obrigatório para geração nativa |

As fronteiras seguem a direção C/H/F, mas o material original chamava C-3b de storage separado. **Upload e output são origens/papéis diferentes no mesmo serviço**, não justificativas para duas infraestruturas. Metadata no SQLite existente; bytes em destinos já propostos por C/H; UI/transcript recebem referências seguras.

## Materialização remota: combinação delimitada

**MM-O conhece o provedor; a porta compartilhada de artefatos conhece a publicação local.**

1. Prefeitura resolve sessão/chat/run vivos, alvo exato e admissão/custo, sem segredo no navegador.
2. Adapter MM-O normaliza a origem: bytes, stream, base64, referência remota ou job. Mantém autenticação/URL assinada somente no servidor e apenas pelo tempo necessário.
3. Serviço compartilhado admite reserva, aplica política de origem/download por operação, lê bytes com backpressure/limite, valida metadata e escreve stage exclusivo no volume de destino. O adapter fornece contexto e credencial estritamente vinculados ao destino autorizado; não transfere cabeçalhos gerais a hosts de terceiros.
4. O mesmo serviço calcula integridade, publica sem overwrite, registra ownership e coordena com a persistência da mensagem. Somente então anuncia artefato durável.
5. Agir, Conversa, geração direta e uploads consomem essa porta. Nenhum deles escreve diretamente o caminho físico final.

Se a parte de download só for necessária na MM-O.1, sua implementação pode ocorrer nessa microfatia **dentro do dono compartilhado**, com contrato previsto em C-3b e validação focal. Isso não exige terminar players/visualizadores de toda modalidade antes da primeira imagem, nem criar um segundo materializador no MM-O.

## Caminho real e três entradas

O envio visível atual passa por App → `/api/agir` → `agir/server/vizinho.ts`; `/api/chat` também existe, mas não é o único nem o principal caminho da tela. A futura MM-O.4 deve integrar eventos/partes no caminho usado, preservando tools e modo ask, e manter coerentes as duas superfícies quando ambas continuarem públicas. Não refatorar apenas `conversa/server/conversar.ts` e declarar a UI pronta.

Geração direta, saída nativa e ferramentas podem convergir para uma operação/porta comum. Não são três motores ou três runtimes. Endpoints dedicados podem ser usados por tools: a API do provedor não impede agenticidade. A comparação original confundia transporte, origem da ação e apresentação. Recomenda-se começar com um caminho efetivo e acrescentar outra entrada só na microfatia correspondente. Full-duplex/realtime não é requisito para texto+imagem em SSE.

## Contratos a levantar — lacunas, não SPEC definitiva

| Tema | Mínimo a especificar / reuso |
|---|---|
| Capacidade | provider/model/endpoint/API/config/adapter, operação, direção, representação, evidência/data/revisão, limites e desconhecido; Provedores é dono |
| Pedido | identidade opaca de operação e tentativa, sessão/chat/mensagem/run, alvo congelado, parâmetros validados por modalidade, limites/custo aceitos; rejeitar chaves desconhecidas perigosas |
| Parâmetros | imagem: tamanho/qualidade/formato/quantidade; fala: texto/voz/formato; vídeo: duração/resolução/referências; constraints por adapter, sem union universal de parâmetros de modelos incompatíveis |
| Adapter | resultado inline/stream/job; erros normalizados; request remoto e origem transitória; status/poll/result/cancel apenas quando a API suporta |
| Estado | distinguir geração remota, materialização local e parte persistida. Um job pode gerar vários artefatos; preview parcial não é arquivo final |
| Eventos | identidade e ordem de parte/chunk/operação, deduplicação, snapshot recuperável, resposta só de mídia e falha parcial sem apagar texto/artefatos confirmados |
| Persistência | ledger, publicação de bytes e referência no JSONL coordenados com revisão/ACK e intenção; arquivo+SQLite+JSONL não formam uma transação atômica por usar SQLite |
| Reinício | intenção antes do efeito pago, remoto aceito mas ACK perdido = estado incerto; recuperar resultado conhecido, nunca regenerar automaticamente para resolver dúvida |
| Autorização | validar ownership e lifecycle em start/status/cancel/download/export; ID não é permissão. Revalidar tombstone antes de publicar ou retomar |
| Observabilidade | IDs de operação/tentativa/provedor, etapa/tempo/bytes/status e custo conhecido; sem prompts privados, buffers, tokens ou URLs assinadas nos logs |
| Memória | partes/referências sobrevivem projeção, checksum e recovery; resumos não analisam mídia sem codec; nenhuma autoridade transferida por referência entre chats |

Não é necessário um framework genérico de workflows, novo processo, event bus paralelo, scheduler distribuído ou framework de plugins. Para o primeiro endpoint inline bastam contratos focais, fila/lifecycle existentes e porta de artefatos. Persistência específica de job só quando houver operação longa real; no mesmo banco, registro de operação não duplica o objeto de artefato.

## Falhas e ciclo de vida

Antes de chamar API paga, registrar identidade/intenção e controlar concorrência. Requisição aceita com resposta perdida não permite prometer exactly-once: usar idempotência remota comprovada ou estado de resultado incerto, sem reenvio cego. Persistir job conhecido com identidade do alvo; revalidar configuração/autorização na retomada sem trocar deployment silenciosamente.

Artefato pronto exige bytes/hash e referência recuperável. Crash entre stage, rename, ledger e JSONL precisa de reconciliação explícita, inspirada em P-B/G1. Reutilizar a fila por sessão e tombstone P-C, sem presumir que o journal textual atual já cobre mídia. Fechar aba/SSE não equivale a cancelar operação remota durável.

Na exclusão, worker não pode republicar conteúdo nem recriar sessão tombstonada. Limpar somente gerenciados exclusivos, preservar referências vivas e cópias salvas no projeto. Não deduplicar globalmente por hash sem ownership. Publicação e GC devem reconhecer intenções pendentes e tratar limpeza falha de forma retomável.