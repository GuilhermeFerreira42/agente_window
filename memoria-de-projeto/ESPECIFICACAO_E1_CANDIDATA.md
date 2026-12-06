# E1 — Inventário, Configurações e Autorização Compartilhada

Especificação técnica candidata · 12/11/2026 · base `6753cb6d015ce37d6b660a40200a12051a928d5b` · branch `arena`.

**Estado: pronta para avaliação; não aprovada, não implementada e não homologada.** Código e nove canônicos permanecem intactos. A palavra “deve” abaixo define o contrato candidato de uma implementação futura; não descreve capacidade já entregue.

## 1. Leitura executiva e objetivo verificável

Hoje Personalizações descobre skills locais e filtra o anúncio das sete tools nativas. O ID da skill de projeto não contém workspace; o estado é um JSON global sem controle de revisão; o despacho não confere genericamente esse liga/desliga. E1 deve permitir que uma preferência seja identificada, gravada sem perder outra escrita e aplicada pelo servidor à próxima admissão de ferramenta, inclusive se a chamada vier de resposta antiga do modelo.

Proposta: ampliar a **mesma Casa Personalizações**, manter seus formatos v1, acrescentar identidade contextual e projeção explicável; persistir apenas as preferências de extensibilidade no **SQLite já existente**, por uma porta da Prefeitura; integrar uma única decisão de política ao compositor/anúncio/despacho de Agir. Reutilizar os grants, modos, cartões, cancelamento e proteções atuais. Não criar um cadastro paralelo de grants nem importar runtime das referências.

Mudanças de produto que exigem aceite estão em §14: nova persistência, precedência de bloqueios, migração legada ambígua, revogação em andamento e compatibilidade da API de escrita. As escolhas de organização/algoritmo são tecnicamente resolvidas aqui, sujeitas ao conjunto dessas decisões. A implementação só começa após aprovação expressa e atualização canônica autorizada separadamente.

Esta especificação sucede o [confronto das duas E0](COMPARACAO_E0_COMPLEMENTAR.md). Para pesquisa extensa das cinco referências e planejamento geral E1–E6, usar a [E0 anterior](RELATORIO_E0_EXTENSIBILIDADE_AGENT_WINDOW.md); não é preciso repeti-la.

## 2. Base observada e referências normativas

**Fatos verificados no código, não promessas de segurança:**

| Fonte | Comportamento atual e implicação |
|---|---|
| [P01 — contrato Personalizações](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/personalizacoes/contract.ts>) e AW01 | `usuario:nome`/`projeto:nome`; duas raízes; desabilitados em listas. Não há ID de workspace. |
| [P02 — estado](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/personalizacoes/server/estado.ts>) e AW03 | JSON, temporário por PID, read/merge/rename; sanitização pode eliminar valores desconhecidos. Não há CAS ou fila. |
| [P03 — skills](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/personalizacoes/server/skills.ts>) e AW02 | Parser/frontmatter/nome ASCII, limite 256 KiB; `/nome` manual; projeto válido e ligado vence usuário. `mkdir`+`wx` não é transação de instalação. |
| [P04 — composição](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/composicaoContexto.ts>) e AW08 | Prefeitura compõe instruções e lista anunciada; falha de leitura do estado atualmente degrada para defaults permissivos. |
| [P05 — loop](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/agir/server/agir.ts>) e AW10 | Guarda de política, aprovação de mexidas, revalidação/cancelamento e executores no loop único; ligação genérica ao estado de Personalizações falta. |
| [P06 — rotas Agir](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/agir/server/rotas.ts>) e AW11/AW16 | Guardas de modo, M6, MC1, docs protegidos, aprovações com geração e cancelamento. Não podem ser substituídas por um simples allowlist. |
| [P07 — contexto da sessão](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/agirContext.ts>) | Confere sessão/chat e raiz real ativa, worktree se houver; busca grants por sessão e raiz. Raiz do browser não é autoridade. |
| [P08 — banco](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/database.ts>) | `better-sqlite3`, conexão existente, WAL/FK. `session_tool_grants` para criar/escrever; `session_command_grants` para executar; FK de sessão. Não há tabela genérica de extensibilidade. |
| [P09 — paths/workspaces](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/paths.ts>), [validação](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/server/session-persistence/workspaces.ts>) | Diretório de dados desviável para testes; raiz por `realpathSync`. Slug/hash curto de pasta não serve como identidade de autorização. |
| [P10 — Config](<C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/config/server/repo.ts>) e AW19 | Config v1 possui teto e autoScroll; sua persistência também é JSON. E1 não migra ou amplia esses ajustes por conveniência. |
| AW04/AW07/AW20 | Já há rotas, cliente, modal e composição de Casas por contratos. Não criar outra interface nem importar internos de persistência em uma Casa. |

Regras canônicas aplicáveis: D68–D70 (monolito modular/portas), D84 (Provedores), D113 (servidor local e fronteira da mesma conta), D121 (workspace não é sandbox e limite TOCTOU), D125/D126 (SO/one-shot), D138/D139 (DELETE), D141 (compositor/Personalizações), D183/D186 (UI existente/aceite), D188 (privacidade de conteúdo), D201 (consentimento MC1 separado). O pedido atual limita a autorização dos agentes construtores; D140 histórico não autoriza implementar esta proposta.

## 3. Limite da microfatia e resultado observável

**Dentro de E1:** inventário tipado das skills já descobertas e sete tools nativas; preferências globais e por workspace; migração de estado v1; revisão/CAS/recuperação; decisão compartilhada efetiva; diagnósticos e controles de escopo na mesma Personalizações; portas/testes necessários; consulta e revogação dos grants nativos existentes na seção de ferramentas.

**Fora de E1:** novos formatos/raízes/importação/referência/cópia, catálogo remoto, atualização/desinstalação de pacotes (E2); agentes/instruções automáticas (E3); conexão MCP, SDK/protocolos/transporte/tools dinâmicas/Ruflo (E4); hooks/plugins/código de terceiros/sandbox (E5); marketplace/gestão abrangente (E6). Não reescrever criação v1 de skills como instalador transacional nesta E1. Não implementar memória operacional, M1–M8, compactação ou checkpoints. Não alterar credenciais/ambiente de Provedores ou terminal humano.

Seções hoje indisponíveis continuam indisponíveis e identificadas como tal. O contrato pode reservar nomes de categorias futuras, mas não fabricar recursos nem cartões “instalados” sem adaptador funcional. O suporte confirmado continua sendo skills textuais manuais v1 e ferramentas nativas.

## 4. Identidade, escopo, revisão e inventário

### 4.1 Contrato candidato

```ts
type Escopo = { tipo: 'global' }
  | { tipo: 'workspace'; chave: string } // raiz resolvida pelo servidor
type Categoria = 'skill' | 'ferramenta' // demais não instanciadas em E1
type Procedencia = {
  fonte: 'arquivo-local' | 'nativo'
  escopoOrigem: Escopo
  localizador: string // nome da pasta v1 ou ID nativo; não fornecido livremente pelo cliente
  versaoDeclarada?: string // ausente em SKILL.md v1
}
type Recurso = {
  resourceId: string // awr1:<sha256 da tupla canônica>
  legacyId?: string // compatibilidade de leitura; nunca chave de autorização
  categoria: Categoria
  nome: string
  procedencia: Procedencia
  revisaoConteudo: string // sha256:<bytes> ou native:<revisão do contrato>
  presenca: 'presente' | 'ausente'
  validade: 'valido' | 'invalido' | 'incompativel' | 'indeterminado'
  diagnosticos: { codigo: string; mensagem: string }[]
  habilitacao: {
    global: 'herdar' | 'habilitado' | 'desabilitado' | 'nao-aplicavel'
    workspace: 'herdar' | 'habilitado' | 'desabilitado' | 'nao-aplicavel'
    efetiva: boolean
    motivo: string // código estável, texto localizado separado
  }
  resolucao: 'efetivo' | 'sombreado' | 'nao-disponivel'
}
type Revisoes = { global: number; workspace?: number }
type Inventario = {
  schemaVersion: 2
  contexto: Escopo
  revisoes: Revisoes
  recursos: Recurso[]
  estadoPersistencia: 'ok' | 'legado' | 'bloqueado'
}
```

O DTO é projeção, não tabela de corpos de skills. Caminho para abertura/diagnóstico pode continuar no DTO local atual; não entra em logs remotos ou em recibos do modelo. “Atividade de execução” vem do fluxo Agir, não é estado persistente do inventário. Skill textual não ganha processo “running” próprio. Integridade não prova autoria; nenhum campo de frontmatter concede trust.

**Tools internas existentes:** `historico` e as três tools MC1 não fazem parte das sete ferramentas configuráveis de Personalizações. Continuam no catálogo interno fechado de Agir, com IDs/contratos atuais e guardas especializadas. O gate distingue explicitamente `nativa-configuravel` de `interna-especializada`: as internas passam por contexto/cancelamento e política atual de memória, sem preferência E1 ou cadastro fictício na UI. Isso não é fallback para ID desconhecido; somente os IDs internos já declarados no código entram nessa ramificação. Desligar todas as sete tools não concede nem remove consentimento M/MC1. Uma falha do store E1 não altera a autoridade especializada de uma execução exclusivamente interna que não selecionou skills ou tools configuráveis.

### 4.2 Cálculo e estabilidade

Tupla de identidade: `['awr1', categoria, fonte, escopoOrigem.tipo, raizCanonicaOuGlobal, localizador]`. Serialização **JSON de array de strings UTF-8**, sem ordem de objeto nem concatenação com delimitador ambíguo; SHA-256 completo usando `node:crypto` já disponível. Preservar a tupla no registro da preferência para validação e diagnóstico; rejeitar divergência de tupla mesmo se um digest coincidir. `resourceId` não é segredo nem autorização.

Raiz canônica vem exclusivamente de P07/P09. Para o digest, normalizar separadores Windows para `/` e a letra de unidade para maiúscula, remover separador terminal salvo raiz; preservar o restante do `realpath` devolvido pelo SO. Não aplicar lowercase geral nem NFC a nomes de arquivos: podem distinguir entradas em sistemas sensíveis a caixa/Unicode. UNC e pastas Windows com case sensitivity precisam de teste real; se duas representações não puderem ser demonstradas equivalentes pelo resolvedor atual, recusar a operação ambígua e diagnosticar, sem fundir grants. O caminho original retornado por P07 continua sendo a chave dos grants atuais; não renomear essas chaves durante E1.

`chaveWorkspace = 'aww1:' + sha256(JSON.stringify(['aww1', raizNormalizada]))`; guardar também a raiz canônica para comparação integral. O perfil é implicitamente o banco escolhido por `getAppDir`: não se compartilham preferências/grants entre bancos. Nenhum ID autoriza migrar dados entre perfis.

Recurso de usuário ou tool nativa tem escopo de origem global; uma preferência local para ele **não muda** seu ID. Skill de projeto inclui a raiz ativa real (worktree separada, quando aplicável). Corpo/descrição alterados mantêm ID e mudam `revisaoConteudo`; renomear pasta ou mover raiz cria nova identidade. Sem semver inventado, UUID em arquivo do usuário ou reescrita de SKILL.md. Apagar/recriar no mesmo caminho reutiliza a identidade de preferência, mas nunca um cartão consumido, geração de execução ou recibo de DELETE. Trata-se de identidade lógica por localização, não prova de incarnação física contra processo hostil da mesma conta (D113/D121).

Revisão da skill = digest dos bytes do `SKILL.md` efetivamente lidos e validados, respeitando 256 KiB. Arquivos auxiliares ainda não participam: E1 não os injeta nem executa. Revisão nativa é constante explícita por contrato de tool, alterada quando schema/efeitos mudarem. Não usar mtime como revisão confiável.

### 4.3 Conflitos e compatibilidade

1. Preservar nomes, parser, raízes e `/nome` v1. Descoberta não executa conteúdo ou instala dependências.
2. Entre skills **válidas e efetivamente habilitadas**, projeto vence usuário, como P03. Se projeto estiver desabilitado/inválido, usuário elegível pode resolver a invocação; UI mostra a origem efetiva e o motivo. Desabilitar uma origem não equivale a banir o nome em todas as origens. Mudança dessa semântica exigiria outra decisão do proprietário.
3. Duplicidade de identidade/mesma origem que o resolvedor não possa distinguir é diagnóstico bloqueante para os candidatos conflitantes; não escolher pelo tempo de scan ou ordem do SO. As demais skills válidas continuam disponíveis.
4. Entradas inválidas não somem: aparecem com erro e nunca são injetadas. Preferência de recurso ausente vira órfã visível em diagnóstico, preservada até remoção explícita; não é aplicada por nome a outro recurso.
5. `legacyId` não resolve sozinho uma mutação de projeto. APIs que ainda o exibem devem fornecer também `resourceId` e contexto. Não reescrever arquivos, slugs de sessões ou origens MC1 para compatibilizar extensibilidade.

## 5. Hierarquia de preferências e responsabilidades

### 5.1 Regras efetivas

Configuração comum de extensibilidade, se vier a existir: default do contrato → global explícito → workspace explícito. Nesta E1, a única configuração nova é habilitação; para ela a segurança exige a composição abaixo, e não um merge genérico de objetos:

| Condição | Resultado |
|---|---|
| Recurso ausente/inválido/incompatível ou estado persistente não confiável | Indisponível; nunca habilitar por fallback |
| Bloqueio global explícito de recurso global | Desabilitado em todos os workspaces; local não pode reabilitar |
| Sem bloqueio global; workspace desabilitado | Desabilitado só nessa raiz |
| Workspace habilitado e sem bloqueio global | Habilitado nessa raiz, sujeito às demais guardas |
| Workspace herdar | Usar global/default e regra legada específica abaixo |
| Skill de projeto | Somente preferência de sua própria raiz; global por recurso não se aplica |

Default, quando o estado foi lido e validado: comportamento v1 habilitado. **Estado inexistente legitimamente não é estado corrompido.** Habilitar não autoriza tool: só permite que a política de modos/grants/aprovação seja avaliada. Para skills, habilitar permite seleção textual atual, não autoativação nem comandos.

Bloqueio global explícito é uma ação de “todos os projetos” na UI, distinta de desabilitar somente o projeto atual. Global e workspace são armazenados localmente no perfil; não gravar preferências de autoridade em arquivo versionado de projeto. Frontmatter, AGENTS.md, conteúdo de skill, env e texto histórico não podem criar grants ou sobrescrever bloqueios.

### 5.2 Donos e portas

- **Personalizações:** parser/descoberta, identidade de recursos, preferências de extensibilidade, resolução/diagnósticos e UI existente. Expor contratos públicos puros e uma porta de persistência injetada; não importar `database.ts` da Prefeitura.
- **Config:** mantém teto/autoScroll e sua UI/validação atuais. Pode apresentar navegação para Personalizações; não duplica o valor nem vira segundo store de extensibilidade. E1 não altera a duração/escopo desses ajustes.
- **Provedores:** modelos, credenciais, protocolos e fallback próprios; E1 não muda sua hierarquia. Segredos nunca são procedência ou preferência do inventário.
- **Agir:** catálogo/argumentos/efeitos das tools, decisão específica de modo e aprovações, execução/cancelamento/resultados. Continua dono da semântica das operações, incluindo DELETE.
- **Prefeitura:** resolve contexto da sessão, adapta persistência existente, compõe os fatos das Casas e injeta a política no loop. Não implementa novamente parser, catálogo ou aprovação.

A projeção atual Personalizações→barrel público puro de Agir pode continuar. Evitar dependência circular: Agir recebe porta de decisão, não importa implementação de Personalizações; a fiação fica em `server/session-persistence/index.ts`/compositor existentes. Não criar outro bairro, serviço HTTP, loop ou barramento de plugins.

## 6. Persistência, revisão e concorrência

### 6.1 Alternativa recomendada e escopo da mudança

**Recomendação sujeita ao aceite A1:** usar o SQLite do perfil, já aberto em P08, com tabelas aditivas e repositório interno de preferências. Justificativa: transação/CAS/rollback já disponíveis, sem nova dependência ou journal caseiro; mesmo proprietário/conexão da infraestrutura atual. Isso não transfere regra da Casa para o banco e não migra Config/Provedores/memórias.

Alternativa avaliada: JSON v2 com fila, temporário exclusivo e revisão. Resolve parte do caso de um processo, mas CAS entre processos e commit de migração passam a exigir lock/journal próprio. Não é a recomendação. Usar somente `tmp + rename` atual foi rejeitado no confronto C07.

Esquema lógico candidato (DDL definitivo poderá ajustar nomes sem mudar semântica):

```text
extensibilidade_meta
  singleton PK=1, schema_version=2, migration_id UNIQUE,
  legacy_path, legacy_sha256, legacy_backup_path, migrated_at
extensibilidade_escopos
  scope_key PK ('global' ou aww1:...), canonical_root NULL só em global,
  revision INTEGER NOT NULL >=0
extensibilidade_preferencias
  scope_key FK -> escopos, resource_id, identity_tuple_json,
  value CHECK IN ('habilitado','desabilitado'), updated_at,
  PRIMARY KEY(scope_key, resource_id)
extensibilidade_legado_projeto
  legacy_id PK, disabled CHECK=1, source_migration_id
```

`herdar` remove apenas a linha explícita; não apaga o legado preservado. Campos desconhecidos permanecem nos bytes originais e na cópia de recuperação referenciada por digest/caminho; não duplicá-los no banco nem lhes atribuir capacidades. Não armazenar corpos, argumentos, saída de shell ou segredos; caminhos de dados e metadados de configuração permanecem locais, sob permissões normais do perfil (D125).

Tabelas nativas de grants continuam sendo a única fonte de suas concessões. Não duplicá-las nessas tabelas. Adicionar revisão de autorização **em memória por execução/sessão** para invalidar pendências; reconsultar grants atuais no momento de decidir, não confiar em `Set` capturado no início do run. Persistência de preferências e grant existente não é o mesmo objeto.

`schema_version` acima pertence somente ao namespace de extensibilidade; não redefinir `PRAGMA user_version` do banco compartilhado nem a versão dos contratos de memória. Alterações DDL devem seguir a inicialização/migração já existente da Prefeitura, em transação e sem reconstruir tabelas alheias.

### 6.2 Protocolo de leitura/escrita

1. Ler global e workspace em uma transação curta consistente. Retornar ambas as revisões, inclusive workspace sem linha (projeção de revisão 0). Catálogo de arquivos é snapshot de descoberta, não snapshot atômico do SO.
2. Mutação traz patch por recurso, escopo explícito e revisões esperadas **global e workspace quando contextual**. O servidor resolve contexto novamente e valida tupla/escopo/categoria contra inventário; não aceita raiz arbitrária do corpo.
3. No mesmo `transaction.immediate()` do `better-sqlite3`, ler/validar revisões, aplicar patch validado e incrementar revisão do escopo alterado uma vez. Conflito não grava parcialmente e retorna 409 com revisões atuais. Não substituir arrays completos nem fazer merge silencioso de uma tela velha.
4. Mudança global concorrente invalida patch local que foi decidido sobre global anterior. Duas alterações no mesmo escopo com a mesma revisão: exatamente uma vence; a outra exige recarregar. Escopos distintos não sobrescrevem linhas um do outro.
5. Um pedido tem até 128 alterações únicas. Duplicidade de ID no patch é 400. Requisição idempotente após resposta perdida não cria segunda habilitação/concessão: reenviar com revisão antiga retorna conflito e a UI consulta o estado confirmado antes de concluir.
6. Não manter transação aberta durante scan de disco, resposta do usuário ou chamada de provedor. Busy/locked encerra com 503 recuperável; espera limitada a 1 segundo no repositório/conexão configurada, sem loop infinito. Uma mudança desse pragma compartilhado precisa verificar impacto nas persistências existentes.

O produto continua com um servidor escritor por perfil; E1 não promete múltiplos runtimes concorrentes. CAS e SQLite protegem contra duas telas/requisições e disputa de escrita detectável; não contra adulteração direta do banco por processo da mesma conta. No dispatch, ler política corrente do repositório, sem cache de permissões com validade indefinida.

### 6.3 Falhas, corrupção e durabilidade

Transação interrompida antes do commit não publica metade do patch ou da migração; depois do commit, leitura revela o estado confirmado mesmo se o HTTP se perdeu. Reutilizar recuperação WAL do SQLite. Não mudar o modo global de sincronização sem decisão; não prometer resistência adicional a perda de energia além das garantias configuradas do SQLite/SO.

Schema futuro desconhecido, JSON legado inválido ou falha ao ler o store ativo são **estado bloqueado**, com código e orientação de recuperação; não deletar arquivo automaticamente, não criar defaults permissivos e não truncar dados. A UI pode exibir inventário com ações indisponíveis e diagnóstico. Chat sem skills/tools pode continuar se a composição conseguir provar ausência de uso; execução que dependa da política indisponível termina de forma explícita antes de ferramenta ou envio de skill. Não afirmar que a skill foi aplicada quando foi omitida.

Backup prévio para futura implementação: usar API de backup consistente do SQLite existente, abrangendo WAL corretamente, mais cópia binária do JSON legado, em destino local de recuperação escolhido no perfil de teste/homologação. Não copiar somente `.db` aberto com `copyFile` nem restaurar banco inteiro sobre histórico novo. Recuperação cirúrgica de tabelas E1 em transação, após parar escritor, tem ensaio obrigatório em fixture; nunca executar em perfil pessoal para validar.

## 7. Migração das preferências e compatibilidade

### 7.1 Plano candidato sem perda de dados

Migração aqui é contrato futuro, **não execução nesta rodada**. O arquivo legado vem da função atual de resolução de `AGENTE_WINDOW_PERSONALIZACOES_PATH`/home, independentemente do diretório SQLite. Caminhos e bytes são registrados para impedir importação do arquivo errado em perfil desviado.

Em perfil com `AGENTE_WINDOW_DATA_DIR` desviado, o migrador exige também caminho legado explicitamente desviado/injetado; na ausência dele, não lê o JSON do home para “achar defaults”, e retorna diagnóstico de configuração. Raiz de skills de usuário de teste também precisa ser injetada. Isso evita que a simples ativação da migração copie preferências pessoais para fixture.

1. Antes de ativar o writer v2, ler bytes legados com limite de 1 MiB e parser estrito; validar os campos conhecidos sem usar a sanitização permissiva como prova de integridade. Em listas válidas de strings, aplicar trim/deduplicação como a leitura atual, mantendo os bytes originais no backup; elemento de tipo errado bloqueia em vez de ser descartado silenciosamente. Acima do limite ou valor conhecido malformado: parar com diagnóstico, preservar arquivo. Campos desconhecidos são preservados sem efeito. Arquivo inexistente é legado vazio legítimo.
2. Preparar cópia de recuperação exclusiva com digest e obter backup SQLite consistente. Sem ambas as salvaguardas aplicáveis, não iniciar commit. Relê-se o JSON e confere-se digest imediatamente antes da transação. Produto permanece sob contrato de um escritor; escrita externa simultânea é risco detectado, não condição suportada.
3. Numa única transação aditiva, criar schema/escopos, importar flags e gravar marcador/digest/referência da cópia integral, que preserva também campos desconhecidos. Falha desfaz tudo. O arquivo original permanece byte a byte intacto; não dual-write. Importação repetida com marcador válido não reaplica defaults nem ressuscita bloqueios removidos explicitamente depois.
4. `usuario:nome` desabilitado → preferência global desabilitada do ID novo da skill de usuário, mesmo se ausente. `ferramentasDesligadas` → bloqueio global das tools conhecidas; IDs desconhecidos preservados como legado sem efeito. Não inventar tool pelo ID da lista.
5. **`projeto:nome` é ambíguo:** não há prova de qual workspace o originou. Preservar como regra legada desabilitada por nome de pasta para skills de projeto em qualquer raiz, reproduzindo o alcance anterior, sem criar grant. Exibir “bloqueio herdado do estado anterior”. Ação explícita de habilitar **neste projeto** cria exceção local para o novo ID; outras raízes permanecem sob o bloqueio legado. `herdar` volta a aplicar essa regra. Não convertê-lo silenciosamente em habilitado nem atribuí-lo só ao workspace aberto durante a migração.
6. Revisões e marcador iniciam estado determinístico; conferir semanticamente contagens e flags antes/depois. A ativação v2 é global por perfil, não por aba. Leitura legada de compatibilidade projeta o estado efetivo contextual, sem ser fonte de escrita.
7. Se o JSON antigo mudar após migração (versão anterior rodando, edição manual), detectar digest divergente no startup e antes de mutações. Não reimportar automaticamente nem conceder defaults; exigir recuperação deliberada e manter a política v2 previamente confirmada somente se sua integridade estiver demonstrada. Mutação fica bloqueada até resolver a divergência. Não alegar coordenação contra processo hostil alterando o arquivo no intervalo final.

O backup preserva inclusive strings/campos desconhecidos e IDs órfãos; nenhuma limpeza automática durante E1. Skills continuam no disco original, sem conversão de formato ou renomeação. Grants e histórico existentes não são migrados para uma “memória de extensibilidade”.

### 7.2 Downgrade

Versão antiga ignora bloqueios por workspace e nova barreira de dispatch. Portanto **downgrade não preserva as garantias da E1**, mesmo com JSON original intacto. O rollback de homologação usa perfil sintético pré-E1 e backup verificado. Em perfil usado depois da migração, parar o servidor, preservar backup atualizado e solicitar avaliação de compatibilidade; não restaurar automaticamente todo o banco nem exportar exceções locais para um JSON que não as representa. Produto só poderá prometer downgrade após uma estratégia específica aprovada. Essa limitação deve aparecer no aceite A1/A3, não ficar escondida na implementação.

## 8. Autorização compartilhada e validade

### 8.1 Operações e resultado

Inventário e habilitação não constituem concessão. A decisão utiliza fatos dos donos existentes, nunca a opinião do modelo:

```ts
type OperacaoE1 = 'skill:selecionar' | 'tool:anunciar' | 'tool:executar'
type Decisao =
  | { tipo: 'permitir'; motivo: string }
  | { tipo: 'negar'; motivo: string }
  | { tipo: 'aprovar'; motivo: string; permiteSessao: boolean }
type Vinculo = {
  sessionId: string; chatId: string; runId: string; generation: number
  raiz: string; resourceId: string; revisaoConteudo: string
  revisoes: Revisoes; revisaoAutorizacao: number
  pedidoId?: string; digestArgumentos?: string
}
interface PortaPoliticaE1 {
  avaliar(operacao: OperacaoE1, vinculo: Vinculo): Decisao
  // Vinculo/fatos criados pelo servidor; não aceitar objeto pronto do cliente.
}
```

O contrato acima é semântico; a implementação pode dividir consultas puras e leitura de fatos, sem expor tipos Node ao browser. `aprovar` se aplica somente à operação executável que já admite cartão; não pedir aprovação para usar bloqueio explícito como se ele fosse contornável. `tool:anunciar` usa projeção de disponibilidade: ferramenta habilitada e elegível ao modo pode ser anunciada mesmo que sua execução exija cartão. Anúncio nunca consome uma aprovação.

Na ramificação de tools internas de §4.1, `resourceId` do vínculo é uma chave técnica `awi1:<id-interno-existente>`, produzida pelo registro fechado de Agir, não um recurso configurável ou string aceita do cliente. Ela continua exigindo suas guardas especializadas; mutações de preferências recusam esse namespace. Isso mantém a autoridade M/MC1 intacta ao tornar o gate obrigatório.

Gestão humana (`preferencia:alterar`, `grant:revogar`) é rota local validada por contexto/precondição, não ferramenta anunciada ao modelo. Não criar `grant:conceder` genérico: concessão nativa continua passando pelo cartão atual de Agir. Skills textuais não podem pedir grants para si nem concedê-los a ferramentas que mencionem.

### 8.2 Ordem obrigatória da decisão de execução

1. **Contexto autêntico local e vivo:** servidor local/origem permitida, sessão existente, chat pertencente, run/generation ativos, raiz atual coincidente, sem cancelamento/terminalização. Reusar P06/P07, D113; isso não é login remoto.
2. **Operação conhecida:** ID, contrato e executor reconhecidos; argumentos com validação atual; recurso presente/válido/revisão compatível. Categoria futura ou metadados de efeito desconhecidos → negar. Não classificá-los como leitura por default.
3. **Disponibilidade persistente:** para recursos configuráveis, bloqueio global/local, legado ou store indisponível → negar. `Permitir tudo`, grant e aprovação não sobrepõem desligado. Tools internas especializadas seguem a ramificação fechada de §4.1, sem fabricar preferência E1.
4. **Guardas específicas existentes:** modos Ask/Plan, retomada de planejamento, M6/MC1, recuperação de contexto/repetição de efeitos e proteção dos canônicos. Todas permanecem. Gate de extensibilidade é aditivo, nunca substitui esses guardas.
5. **Autoridade específica da tool:** avaliar regras atuais de permissão ampla/modo, grant de sessão e exigência de confirmação individual. DELETE passa por preparação/recibo/reconfirmação próprios; comando de alto risco mantém recusa de grant de sessão. Se não houver autorização suficiente, cartão atual; se usuário negar, nenhum efeito.
6. **Admissão final:** após todos os awaits (aprovação, persistência pré-efeito, continuação), revalidar contexto, cancelamento, revisões de política, resource/revisão e grants correntes. Nenhuma dependência ausente pode significar permitir. Somente então invocar executor reconhecido uma vez.

Um deny em qualquer etapa vence allow de outra. Permissão de arquivo não é permissão de shell; grant de uma tool não se transfere a outra. ID de modelo, texto de skill/AGENTS.md, histórico e manifestos não podem alterar essa ordem. As sete tools mantêm classificação concreta; não habilitar ferramentas arbitrárias pelo fato de o schema reservar categorias futuras.

### 8.3 Duração e revogação

| Autoridade | Validade candidata em E1 | Revogação/invalidação |
|---|---|---|
| Habilitação global/workspace | Persistida no SQLite; sobrevive F5/reinício | Patch explícito com CAS; bloquear não apaga histórico nem grants existentes, mas os sobrepõe enquanto bloqueado |
| Aprovação individual de Agir | Um pedido, run/generation, contexto e argumentos; uma utilização | Negar, consumir, cancelar, término, mudança de raiz/modo/política/revisão relevante invalidam. Não converter em concessão permanente |
| Grant nativo de sessão criar/escrever/executar | Tabelas atuais, sessão e raiz; compartilhado pelos chats daquela sessão, conforme contrato vigente | Remover sessão ou trocar raiz já invalida; E1 expõe revogação das concessões da sessão/raiz atual, sem autoridade para outra sessão |
| Modo/permissão ampla | Continuam voláteis por sessão/chat e raiz, P06/AW16 | Mudança explícita/raiz inválida/reinício; E1 não os torna persistentes |
| DELETE | D138 integral: recibos específicos ou opção automática explicitamente admitida e permissão ampla, revalidação de alvo | Reutilizar invalidação/cancelamento existentes; grant comum não o autoriza |
| Consentimento de histórico M6/MC1 | Autoridades específicas atuais, fora do store E1 | E1 não cria, migra, amplia nem revoga esses consentimentos |

Negar cartão significa negar aquele pedido. Desabilitar na Personalizações é bloqueio persistente explícito. Revogar grant significa retirar uma concessão de sessão; se o modo atual ou `Permitir tudo` ainda autorizar a ação, pode haver outra autoridade válida. A UI deve explicar isso e oferecer o bloqueio da ferramenta para quem deseja impedir sua execução. Não prometer que apagar uma linha de grant bloqueia todas as fontes de autorização.

Revogação das concessões nativas E1 é **todas as tools de sessão na raiz ativa** (escopo fechado, sem seletor arbitrário de outra raiz). A transação exclui ambas as tabelas sob o mesmo contexto; não reaproveitar como se fossem atômicos os dois DELETEs avulsos de P08. Em seguida incrementar revisão de autorização em memória e invalidar pendências dos runs daquela sessão/raiz, em todos os seus chats. Novo grant recebe nova revisão, impedindo cartão anterior de atravessar conceder→revogar→conceder. Concessão por cartão também deve verificar novamente política/contexto antes do commit, sob a mesma serialização curta usada na revogação.

### 8.4 Revogação em andamento e limite de isolamento

O GET de concessões retorna `revisaoConcessoes = { epocaServidor, contadorSessao, raiz }`, gerada no servidor: UUID novo em cada boot, contador monotônico por sessão aumentado em toda concessão/revogação/troca de raiz, raiz validada por P07. O POST compara esse vínculo sob a mesma serialização e relê o contexto; divergência → 409 sem efeito. O contador não é segredo nem concessão; sua finalidade é precondição/anti-ABA. Após reinício, vínculo antigo expira pela época nova. Dados de grants continuam nas tabelas existentes, sem segundo ledger persistente. Todos os caminhos atuais de conceder/revogar devem passar pelo adaptador que atualiza esse contador; sessão removida invalida seus vínculos.

**Recomendação A4:** linearizar mutação/revogação e admissão final no servidor. Não há `await` entre a última decisão e a chamada do executor; o início dessa chamada é a admissão. Se bloqueio/revogação for confirmado antes dela, o executor não é chamado. Se o executor já tiver sido admitido, a operação pode concluir; revogação não desfaz escrita, leitura ou processo já disparado. Continua obrigatório obedecer ao sinal de cancelamento e aos checks de efeito já existentes, especialmente DELETE. Não desabilitar o cancelamento nem fazer rollback de efeito de SO por conta própria.

Essa fronteira é de **despacho**, não transação atômica entre SQLite e sistema de arquivos: um executor admitido pode estar aguardando IO quando o bloqueio chega. A UI informa “bloqueado para novas ações; uma ação já iniciada pode terminar”. Parar usa o cancelamento já existente; não confundir com alteração de preferência. A proteção vale para chamadas diretas, resposta antiga do modelo, reconfirmação DELETE e retomada/continuação; não apenas para a próxima tarefa.

Skill selecionada tem revisão vinculada ao run. Antes de cada nova chamada ao provedor e de cada nova admissão de tool, conferir se as skills selecionadas seguem habilitadas e com a mesma revisão. Se foram desligadas/alteradas/removidas, encerrar a continuação desse run com motivo explícito, preservando resultados já produzidos; nova tarefa recompõe contexto. Não reenviar silenciosamente instrução antiga ou trocar seu corpo no meio da execução. Conteúdo já enviado ao provedor não pode ser recolhido; uma resposta em voo pode chegar. Desabilitar uma skill não apaga histórico nem neutraliza texto que já apareceu no chat.

Isolamento E1: preferências por raiz real, execução por sessão/chat/run, grants pelo escopo já contratado. **Não é sandbox de disco/rede/processo.** D121 continua permitindo caminhos externos nas ferramentas irmãs e shell sob credenciais da conta. Um processo hostil da mesma conta pode adulterar arquivos/banco; `executar` não fica limitado por capabilities declaradas. A E1 garante a fronteira de protocolo/dispatch do backend, não isolamento contra o SO ou o dono da máquina. Não sugerir que um projeto pode conceder execução por trazer um arquivo de configuração.

## 9. Aplicação no fluxo real e caminhos de integração

```text
sessão persistida → resolverContextoAgir → raiz/contexto verificados
         ↓
Personalizações (inventário + preferências + resolução) ← porta SQLite
         ↓
compositor atual → skills selecionadas/revisões + catálogo elegível
         ↓
anúncio nativo de protocolo → resposta do provedor → extrator atual
         ↓
política atual + gate E1 → aprovação atual quando necessária
         ↓
awaits/registro → revalidação E1/contexto/cancelamento → executor atual
```

O primeiro catálogo é snapshot de disponibilidade, **não ticket de execução**. Resposta do modelo pode citar ferramenta que nunca foi anunciada ou foi desligada após o anúncio; o gate de dispatch decide com estado corrente. Cada tool call de um lote tem decisão própria. A primeira permitida não autoriza as seguintes.

| Ponto atual | Modificação futura mínima e verificável |
|---|---|
| `personalizacoes/contract.ts`/barrels | DTOs aditivos, identidade, diagnósticos e patch revisionado; manter contratos puros |
| `personalizacoes/server/skills.ts` | Preservar parser/scan/criação v1; projetar novo ID/revisão e resolver preferências sem reescrever SKILL.md |
| `personalizacoes/server/estado.ts` | Evoluir para fachada da porta de preferências e leitor estrito de migração; desativar escritor v1 após migração, sem dual-write |
| `personalizacoes/server/ferramentas.ts` | Projetar catálogo nativo real e estado explicável; remover classificação permissiva de ID desconhecido no novo caminho |
| `personalizacoes/server/rotas.ts` e cliente atual | Inventário/patch com contexto/revisões e tratamento de conflito/corrupto; não confiar no root recebido do browser |
| `personalizacoes/ui/PersonalizacoesView.tsx` e seções atuais | Mesmos modal/cards/listas; seleção Global/Projeto atual, herança, bloqueio efetivo, erro e recarregar conflito; sem janela nova |
| `server/session-persistence/database.ts` + repositório interno focal | Schema/transações/backup pelos mecanismos já existentes; não expor conexão à Casa nem alterar tabelas de memória |
| `server/session-persistence/index.ts` | Fiação das portas no mesmo dispatch; exigir dependências do gate na rota real e no servidor empacotado |
| `composicaoContexto.ts` | Estado/revisões efetivos, seleção skill e anúncio, sem fallback permissivo na falha do novo store |
| `agir/server/rotas.ts` | Compor gate E1 com guardas atuais; reconsultar grants; vincular cartão/revogação à revisão atual |
| `agir/server/agir.ts` | Exigir política no caminho de execução; chamá-la na admissão final inclusive após `antesDeExecutar`, reconfirmação e continuations. Ausência da porta nega execução, inclusive em harness de teste |
| `agir/server/extracao.ts`, `anuncio.ts`, `ferramentas.ts` | Preservar IDs/protocolos e união nativa; atualizar somente tipos/metadados necessários. Não aceitar string arbitrária para “preparar MCP” |

Não criar executor de “gerenciamento de permissões” para a LLM. Não recuperar o antigo fluxo `domain/agentPlugins.ts` desconectado (AW17/AW18). Verificar rota em dev e servidor empacotado: teste só de função pura não prova que produção usa a política.

## 10. API e comportamento da interface

### 10.1 Contratos HTTP candidatos

As rotas continuam sob `/api/personalizacoes`, registradas no dispatch existente. Contratos são novos/aditivos para leitura; a escrita antiga sem precondição será deliberadamente recusada após migração.

| Método/rota | Pedido | Resposta/efeito |
|---|---|---|
| `GET /api/personalizacoes/inventario` | `escopo=global` ou `escopo=workspace&sessionId=…&chatId=…` | 200 Inventario, revisões, estado da persistência; workspace inválido nunca cai silenciosamente para global |
| `PATCH /api/personalizacoes/preferencias` | `{schemaVersion:2, escopo, sessionId?, chatId?, revisoesEsperadas, alteracoes:[{resourceId, valor}]}` | 200 projeção confirmada/revisões; `valor` = habilitado/desabilitado/herdar; patch todo transacional |
| `GET /api/personalizacoes/concessoes` | sessão/chat atuais | Apenas grants nativos da sessão/raiz e descrição de outras autoridades ativas; nunca expõe consentimentos MC1 |
| `POST /api/personalizacoes/concessoes/revogar` | sessão/chat, intenção `todas-da-sessao-na-raiz`, vínculo/revisão de sessão emitidos pelo servidor | Retira grants nativos nesse escopo, invalida pendências e devolve projeção atual; não concede nada |
| GET legado `/api/personalizacoes` | Contrato atual de consulta | Manter campos v1, acrescentar IDs/contexto/revisões; `id` legado só para exibição/compatibilidade de leitura |
| PUT legado `/api/personalizacoes/estado` | Listas antigas sem revisão | 428 `precondition_required` após ativar v2, sem escrever. Cliente atual deve ser atualizado na mesma entrega; não adivinhar escopo |
| POST atual `/api/personalizacoes/skills` | Contrato atual de criação | Mantido, com projeção aditiva do ID/revisão ao retornar; raiz contextual; sem concessão implícita e sem prometer instalação transacional |

`escopo=workspace` não aceita `chave`/caminho como autoridade: o servidor calcula pela sessão/chat; se o cliente incluir chave observada, ela é só precondição comparada. No global, proibido apontar recurso cujo escopo de origem seja projeto. No workspace, recurso de projeto de outra raiz é recusado, mesmo que o ID seja conhecido. Conhecer hash/caminho não dá direito a mutá-lo.

Erros estáveis: 400 schema/campo inválido; 409 `revision_conflict`/`context_changed`/`resource_changed`/`legacy_changed`; 413 corpo excedido; 428 precondição ausente; 503 `state_unavailable`/`store_busy`; rota de leitura pode retornar estado bloqueado sem revelar conteúdo bruto de erro. Usar limite de 64 KiB para pedidos de preferências/concessões e limite compatível com skill de 256 KiB mais envelope na criação (máximo HTTP 512 KiB). Rejeitar propriedades desconhecidas de mutação, nomes/IDs fora dos limites e tipos coercíveis; não usar spread de objetos de cliente como configuração.

Estas validações reforçam rotas tocadas por E1; não constituem reescrita geral dos parsers HTTP. Reutilizar proteção de host/origem local existente nas montagens reais; testar endpoints de mutação diretamente, sem depender da UI.

### 10.2 UI existente

Na mesma Personalizações, o usuário vê escopo Global/Projeto atual, origem do recurso, valor efetivo e causa de bloqueio/herança. Projeto indisponível não é gravável. Desabilitar global é identificado como afetando todos os projetos; local não mostra switch ativo que contradiga bloqueio global. Recurso inválido tem erro, não toggle que prometa execução.

Conflito de revisão preserva a intenção ainda não confirmada na tela, recarrega estado e solicita nova ação; nunca repete silenciosamente patch sobre a revisão nova. Estado só aparece salvo após confirmação do servidor. Falha não vira sucesso por otimismo. Atualizar inventário ao abrir, trocar sessão/raiz, terminar mutação ou acionar Recarregar; E1 não exige watchers, polling ou uma nova Central.

Na seção de ferramentas, mostrar concessões da sessão atual e revogação no escopo definido; explicar diferença entre habilitado, permitido pelo modo e grant de sessão. Navegação, teclado, foco, labels de acessibilidade e dimensões D183 permanecem; nenhum redesenho geral do modal. Global pode listar skills de usuário/tools; workspace acrescenta as skills de projeto e preferências locais dos recursos globais.

## 11. Critérios de aceitação e provas futuras

Todos os testes abaixo são **requisitos da implementação**, não resultados obtidos nesta rodada. Usar perfis sintéticos com todos os desvios necessários: `AGENTE_WINDOW_DATA_DIR` não desvia sozinho o JSON antigo de Personalizações, configurações, provedores ou raiz de skills de usuário. Cada fixture deve injetar/resolver explicitamente suas raízes, impedir acesso ao home real e destruir apenas suas próprias pastas verificadas. Nenhum teste usa chats/credenciais pessoais ou altera M/MC1 para obter aprovação.

### 11.1 Matriz de testes automatizados

| ID | Cenário e observação exigida |
|---|---|
| T01 | Mesmo nome de skill em A/B: IDs distintos; alternar A não muda B. Mesmo arquivo de usuário tem ID único com preferências locais separadas. ID estável em F5/restart/corpo alterado; revisão muda com bytes. |
| T02 | Windows: letra da unidade, separadores, espaços/acentos, raiz, worktree e junction para raiz já resolvida. Alias comprovadamente equivalente não cria autoridade diferente; ambiguidade/UNC/case-sensitive não funde escopos por lowercase. |
| T03 | V1 `/nome`, projeto>usuário entre válidos/ligados; projeto inválido/desligado permite fallback atual; sombreado e erro visíveis. Invocação não transforma skill em tool. |
| T04 | Global desabilitado vence workspace habilitado; local desabilitado só afeta sua raiz; `herdar` remove override. Preferência órfã/ID desconhecido não vira capacidade nem é apagada. |
| T05 | Duas escritas mesma revisão: uma confirma e outra 409; patches de escopos distintos não se perdem; mudança global invalida patch local velho; temporários por PID deixam de ser mecanismo do estado E1. |
| T06 | Crash/falha SQL antes/depois do commit de patch/migração; estado ou todo antigo ou todo novo. Resposta HTTP perdida→releitura honesta. Store busy limitado, disco cheio/corrompido/schema futuro nunca habilitam defaults. |
| T07 | Migração com usuário/projeto/tools, nomes ausentes, campos desconhecidos, JSON inválido, tipo errado, arquivo grande e env desviado. Cópia e original têm hashes iguais; reaplicar não altera; grants/histórico intactos. |
| T08 | Legado `projeto:x` sem origem: A/B permanecem bloqueados, habilitar A libera só A, herdar em A volta ao legado, B continua bloqueado. Nenhuma atribuição retrospectiva de projeto inventada. |
| T09 | JSON v1 alterado após migração→diagnóstico/conflito sem importação automática. Backup/restore de tabelas E1 ensaiado em fixture sem apagar sessões criadas depois; limitação de downgrade documentada. |
| T10 | Tool desligada antes da resposta do modelo: ausente no novo anúncio e executor spy com **zero chamadas** para resposta antiga/forjada. Repetir nas sete tools, nos protocolos nativos suportados e em chamada direta do endpoint. |
| T11 | Bloqueio/revogação enquanto cartão espera ou `antesDeExecutar` aguarda: cartão obsoleto 409, nenhum grant/efeito. Liberar novamente não reativa cartão antigo. Barreira determinística, sem depender de sleep para criar corrida. |
| T12 | Cancelamento, troca de raiz/sessão/chat/generation, run terminado e pedido repetido: negar sem efeito e sem repetir ação. Outro chat não consome aprovação individual; grants de sessão mantêm compartilhamento já contratado. |
| T13 | Revogar grants da sessão/raiz atual remove criar/escrever/executar transacionalmente; sessão B inalterada. Novo grant exige caminho humano atual. Permissão ampla ainda ativa é explicada, sem falso bloqueio geral. |
| T14 | Ask/Plan, retomada, M6, MC1 e documento canônico protegido continuam recusando o que já recusavam, mesmo se o recurso estiver habilitado e com grant. Consentimento MC1 nunca autoriza shell/escrita. |
| T15 | DELETE mantém território/links/Lixeira/recibo/reconfirmação/cancelamento e não ganha grant de sessão. Comando de alto risco mantém aprovação individual e processo não nasce com decisão negada. |
| T16 | Skills desligadas/alteradas/removidas durante chamada ao modelo: próxima admissão/iteração encerrada; sem novo envio de corpo antigo. Resultado já concluído é preservado; aviso não promete apagar dados enviados. |
| T17 | Fronteira em andamento: revogação antes da admissão→zero executor; após admissão→próxima chamada bloqueada e ação em voo segue cancelamento existente. Sem promessa de rollback do SO. |
| T18 | GET workspace inválido não degrada para global; mutação com resourceId de B a partir de A, root forjado, valores coercíveis, propriedades extras, tamanho excedido, sem revisão e host/origem indevidos é recusada. |
| T19 | Dependência da política ausente/falha: rota real e loop não executam. Unknown tool/metadados não viram leitura. Todos os callsites produtivos dos executores passam pela admissão; testar servidor dev e empacotado. |
| T20 | UI existente: Global/Projeto, herdar, erro, conflito, órfãos, foco/teclado e rótulos. Duas abas→conflito visível; F5→estado confirmado; sem segunda Personalizações. |
| T21 | Privacidade: nenhum corpo/argumento/saída/token em novos registros de preferência/diagnóstico; erro não vaza conteúdo bruto. Descoberta não faz rede, spawn, import de JS ou conexão MCP. |

Reaproveitar suites AW21/AW22 e testes atuais de rotas/modos/grants/DELETE. Testes de integração devem espionar o executor e observar escrita/processo real em fixture limitada quando necessário; assert de lista anunciada isoladamente não satisfaz T10. Simulações de crash usam processo filho/perfil de teste, nunca matar o servidor do usuário.

### 11.2 Regressão e gates

Após implementar: typecheck, testes focados, integração das rotas, build/empacotado e regressão prevista em `docs/09`. Testes de regressão M/MC1 verificam não regressão, sem produzir aceite humano dessas fatias. Se houver falhas preexistentes, medir baseline na mesma base/ambiente e comparar nominalmente; não usar contagens históricas da Arena Operacional como resultado atual. Lint dos arquivos tocados e limites de arquitetura/imports devem passar sem novas ocorrências.

Antes de entregar implementação para aceite: todos T01–T21 demonstrados ou exceção explicitamente negociada; nenhum teste novo ignorado para obter verde; nenhum caminho produtivo de execução sem política. Verificar Git e escopo: somente arquivos autorizados à microfatia, canônicos atualizados apenas após autorização. A presente especificação não executa esses gates.

### 11.3 Homologação humana no Windows

1. Em perfil de teste isolado, abrir **Personalizações atual**, registrar versão/base e preparar duas raízes A/B, uma skill de usuário e skills de projeto de mesmo nome. Confirmar que não há tela paralela e que os diagnósticos são compreensíveis.
2. Desligar skill e tool só em A; consultar B, F5 e reiniciar. Observar IDs/escopo/estado e fallback `/nome`. Desligar global e verificar que B/local não o contorna; restaurar preferências conscientemente.
3. Duas abas editando a mesma revisão: uma salva, a outra mostra conflito; recarregar e decidir de novo. Verificar que não aparece “salvo” após falha.
4. Fixture migrada com `projeto:x` ambíguo: confirmar bloqueio herdado, exceção só em A e preservação do original. Inspecionar recuperação sintética e explicação da limitação de downgrade.
5. Modelo de teste determinístico retorna tool após desligamento; observar recusa e ausência do arquivo/processo. Cartão aberto→revogar/desabilitar→aceitar cartão antigo deve ser recusado. Reabilitar não executa pedido antigo.
6. Exercitar grant de sessão em duas conversas da mesma sessão e outra sessão independente; revogar no painel atual e observar escopo correto. Verificar explicação quando modo/permissão ampla ainda autorizar.
7. Verificar Ask/Plan, comando de alto risco, DELETE em descartáveis e Parar, sem tocar dados pessoais. Revalidar a proteção dos nove canônicos e o comportamento visual/acessível do modal.
8. Em cenário sem rede, inventário/preferências/diagnóstico funcionam; nenhum MCP/hook/framework inicia. Ensaiar store indisponível sem tornar tools ativas. Modelo real é opcional para confirmar experiência, não substitui provas determinísticas.

O proprietário registra aceite/reprovação desta microfatia e ressalvas após a implementação futura. Esta rodada entrega somente os critérios; não há homologação E1 executada.

## 12. Sequência de implementação futura e dependências

| Passo | Escopo e reutilização | Condição para avançar |
|---|---|---|
| I0 | Aprovação das escolhas A1–A5; conferir HEAD/diff e atualizar somente canônicos autorizados com contratos definitivos | Nenhuma implementação antes desse aceite |
| I1 | Identidade/DTOs/regras puras em Personalizações; metadados nativos existentes | T01–T04; nenhuma alteração de formato SKILL.md |
| I2 | Porta/repositório SQLite, revisão/transação/backup/migração e leitura bloqueada na falha | T05–T09, T21; fixture de recuperação; sem ativar writer parcialmente pronto |
| I3 | Política composta com modos/grants/DELETE, vínculo/revisão de aprovação e revogação no repositório atual | T11–T15; nenhuma nova autoridade paralela |
| I4 | Integrar compositor/anúncio/loop/dispatch e todos os caminhos de reconfirmação/continuação | T10–T19 em rota real; ausência de dependência falha fechada |
| I5 | Evoluir rotas/cliente/UI existentes como entrega coerente; ativar migração v2 junto com cliente compatível | T18–T21; cliente antigo não grava sem revisão |
| I6 | Gates de regressão, build, verificação de ambiente e pacote de provas para Windows | Resultados verificáveis, sem novas falhas atribuíveis |
| I7 | Homologação humana E1 | Aceite individual; parar antes de especificar/implementar E2 |

I1–I5 são partes de **uma** E1, sem liberar ao usuário uma metade que migra estado mas não impõe a política. Não são novas microfatias aprovadas. Dependências externas: nenhuma nova biblioteca; `better-sqlite3`, Node crypto/fs e infraestrutura React/HTTP/testes já existentes. E2 depende dos IDs/portas definidos; E3/E4 usarão a mesma política, sem obrigar a evolução para strings arbitrárias ou runtimes nesta entrega.

## 13. Referências adaptadas e riscos

| Origem e módulos fixados | Funcionamento aproveitado | Adaptação/limite técnico |
|---|---|---|
| VS Code, VS01–VS03: `customizationHarnessService`/registry de seções; VS07 `agentPluginEnablement` | UI projeta capacidades reais e origem/enablement | Mesmo modal Personalizações, seções indisponíveis honestas; sem Extension Host ou nova janela |
| VS Code, VS10 `mcpRegistry` | Trust associado à definição/revisão | E1 associa decisão à revisão; conexão/trust MCP só em E4 |
| OpenCode, OC03/OC04/OC09: `skill/instructions`, `tool/plugin/skill`, `permission.ts` | Catálogo/ativação e execução submetidos à permissão; deny configurado precede concessão salva | Adaptar ordem de decisão e teste de executor; não importar Effect/SDK/runtime nem linguagem de regras inteira |
| DeepSeek Harness, DS01 e DS11: catálogo de skills e `permission-presets` | Catálogo e seleção distintos; aprovação não equivale a sandbox | Preservar seleção manual v1 e declarar limites D121; sem Cordis ou inicialização de preset |
| Qwen Code, QW01/QW02/QW03 | Precedência/configuração e política explícita de origem/links | Não deduzir recusa universal de links; identidade pela raiz atual, migração sem conversão de formato |
| Qwen `utils/atomicFileWrite.ts` no commit E0 | Temporário, flush/retry/guard de commit, com fallbacks documentados | Referência de falhas de filesystem; não é solução de CAS do estado E1 nem prova de `renameat2`. SQLite existente é mais compatível para preferências |
| Agent Window, P07/P08/P09 e AW10/AW20 | Contexto validado, conexão/transação, loop e fiação existentes | Reutilização principal. Não trocar autoridades de grants nem mecanismos de memória |
| Ruflo, RF01–RF09 | Runtime/CLI próprios e ferramentas de agentes via MCP | Nenhum componente necessário em E1; integração opcional posterior |

Todos os IDs acima apontam a [EVIDENCIAS_E0.md](EVIDENCIAS_E0.md), exceto o utilitário adicional Qwen, cujo [permalink](https://github.com/QwenLM/qwen-code/blob/70a487be84b2a14daae21b9c2369b0ad243646dd/packages/core/src/utils/atomicFileWrite.ts#L60) foi reconferido no clone fixado. São adaptações de princípios/contratos, sem incorporação de código externo; copiar código futuramente exige verificar licença/atribuição do arquivo, não só da raiz.

| Risco | Tratamento e limite residual |
|---|---|
| Persistência central afeta o perfil existente | Tabelas aditivas, porta municipal, backup/restore sintético, não tocar memória/Config. WAL não resolve compatibilidade de downgrade. |
| Legado de projeto não tem procedência suficiente | Preservar bloqueio anterior e permitir exceção explícita por raiz; nunca inventar escopo ou liberar silenciosamente. |
| Estado/recurso muda durante modelo ou aprovação | Revalidar revisão/contexto na admissão; invalidar cartões velhos e continuação com skill alterada. Conteúdo já enviado não pode ser recuperado. |
| Chamadas alternativas escapam da política | Dependência obrigatória, busca de callsites, teste de rota/servidor empacotado; não confiar apenas em anúncio ou componente UI. |
| Mesma raiz reaparece/aliases/symlinks | Política baseada em realpath atual e testes Windows; não confundir com isolamento físico ou incarnação MC1. Risco da mesma conta/SO permanece D113/D121. |
| Global compartilhado vs expectativa local | Seletor explícito e motivo efetivo; mudança global com alcance declarado; local não supera bloqueio global. |
| Regras existentes são regressadas durante centralização | Composição aditiva, reaproveitamento dos grants e suites de DELETE/modos/MC1, comparação nominal de falhas. |
| Logs tornam-se outra memória de conteúdo | Somente metadados de configuração/decisão, sem retenção arbitrária ou cópia de conteúdos; manter D188. |

## 14. Escolhas técnicas e decisões do proprietário

**Escolhas técnicas resolvidas nesta proposta:** reutilizar a Casa/modal atuais, contratos públicos e DI; separar identidade/revisão/estados; tupla serializada + SHA-256 de Node; manter parser e seleção v1; patches por recurso com CAS; guardas aditivas e porta obrigatória; testes por barreiras determinísticas; nenhuma dependência nova, runtime, bairro ou suporte fictício a categorias futuras. São recomendações técnicas concretas, não alterações já aplicadas.

As mudanças abaixo precisam do proprietário porque alteram persistência, compatibilidade ou comportamento de segurança. Há uma recomendação explícita para cada uma, evitando transferir detalhes de implementação ao usuário:

| Decisão | Recomendação candidata | Efeito observável e alternativa |
|---|---|---|
| **A1 — Persistência** | Preferências de extensibilidade no SQLite atual; migração transacional aditiva, original/backup preservados; demais stores intactos | Remove concorrência do JSON para esta frente. Downgrade não preserva garantias novas. Alternativa JSON revisionado requer outro desenho de locking/recuperação; não implementar por suposição. |
| **A2 — Alcance de habilitação** | Global desabilitado é bloqueio para todos; local só restringe/herda ou habilita sem bloqueio global; recurso de projeto pertence só à raiz | Evita contornar bloqueio global. Alternativa local sobrepor global é outra política de segurança e precisa ser escolhida expressamente. |
| **A3 — Legado e API** | Preservar bloqueio ambíguo `projeto:nome` em todas as raízes até exceção explícita local; leitura v1 aditiva e escrita v1 sem revisão recusada | Não libera recurso antes bloqueado, mas exige ajuste consciente quando o usuário quiser diferenciar projetos. Clientes antigos deixam de escrever; não há migração transparente possível para escopo que nunca foi registrado. |
| **A4 — Revogação** | Bloquear novas admissões, invalidar cartões/continuações velhos; ação já admitida pode terminar sob cancelamento atual; skill alterada encerra continuação do run | Não promete desfazer SO/provedor. Alternativa de cancelamento automático geral mudaria contratos e requer estudo adicional, especialmente efeitos parciais/DELETE. |
| **A5 — Gestão humana** | Escopo na mesma Personalizações e revogação das concessões nativas da sessão/raiz, com explicação de outras autoridades | Não persistir `Permitir tudo`, não adicionar grant global permanente nem converter Negar em deny durável. Novas modalidades exigem outra decisão de produto. |

Aprovar o documento deve indicar aprovação ou ajustes dessas cinco escolhas. Não há necessidade de escolher framework/runtime para aprovar E1. Discussões de instalação/E2, MCP/E4 e sandbox/E5 permanecem para suas respectivas especificações. Uma aprovação de E1 não autoriza homologar M1–M8/MC1, avançar E2 ou modificar os nove canônicos sem o escopo de execução posterior acordado.

## 15. Entrega, validação desta rodada e retomada

Entregues: confronto C01–C28 e especificação candidata com identidade, precedência, persistência/migração, autorização/revogação, fiação, API, testes T01–T21, sequência I0–I7 e decisões A1–A5. As evidências adicionais e a integridade documental ficam em `MANIFESTO_E1.json`; o resultado da consolidação operacional fica em `CONSOLIDACAO_OPERACIONAL.md`.

Nesta rodada foi realizada apenas validação estática dos documentos/fontes, revisão da base Git e conferência de integridade. Não foram implementados contratos, tabelas ou endpoints deste texto; não há testes do produto executados ou aceite humano E1. Nenhum resultado histórico da Arena Operacional foi reclassificado como prova atual.

**Ponto de parada:** aguardar avaliação e aprovação expressa do proprietário. A próxima sessão deve começar por `COMECE_AQUI.md`, conferir HEAD/diff, ler esta especificação e as escolhas aprovadas; não usar os próximos passos históricos da Arena Operacional como autorização para executar código ou migrar o produto.
