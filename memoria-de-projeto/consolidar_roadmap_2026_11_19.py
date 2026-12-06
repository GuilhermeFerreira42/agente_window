from pathlib import Path
import re

base = Path('C:/Users/Usuario/Desktop/arena')
docs = base/'agente_window/docs'
mem = base/'memoria-de-projeto'
def read(p): return p.read_text(encoding='utf-8-sig')
def write(p,s): p.write_text(s,encoding='utf-8')
def prepend(p,s):
    old=read(p)
    if not old.startswith(s): write(p,s+old)

p=docs/'01 - COMECE AQUI.md'
s=read(p)
entry='''> **Roadmap vigente (consolidado em 19/11/2026):** para responder “quais são as fatias e em que ordem?”, leia primeiro a [sequência vigente até a Fatia 16 no documento 06](06%20-%20PROXIMAS%20FASES%20E%20DIVIDAS.md#sequencia-vigente-ate-a-fatia-16). Ela inclui P-A/P-B/P-C, C-1, MM-0, C-2, C-3a/C-3b, U-1, MM-I/MM-O, a discussão reservada e a extensibilidade E1–E6 antes da retomada da Fatia 16. **Não responder apenas com a numeração antiga 13–20 nem deduzir a próxima tarefa pela D133 isolada.** Estado vigente em 03; aceite humano em 08. A memória externa contém evidências e SPECs detalhadas, mas não é necessária para conhecer esta sequência.

'''
assert '## 5. Estado em uma linha' in s
old=s[s.index('## 5. Estado em uma linha'):]
assert 'C-1 é a próxima fatia' in old
s=s[:s.index('## 5. Estado em uma linha')]+'''## 5. Estado em uma linha (detalhe no `03`)

**C-3a homologada pelo proprietário em 19/11/2026; próxima preparação desta frente: SPEC executável C-3b, ainda não autorizada nesta atualização documental.** Sequência completa e situação das entregas na [tabela vigente de 06](06%20-%20PROXIMAS%20FASES%20E%20DIVIDAS.md#sequencia-vigente-ate-a-fatia-16). P-B e C-2 têm conclusão técnica registrada, sem converter automaticamente isso em aceite humano; M1–M8/MC1 seguem com homologação própria pendente. A numeração 13–20 é a trilha original, complementada pelas microfatias anteriores à 16. Consulta de roadmap não autoriza execução.
'''
s=s.replace('# 01 - COMECE AQUI — Agente Window\n\n','# 01 - COMECE AQUI — Agente Window\n\n'+entry,1)
write(p,s)

roadmap='''# Sequencia vigente ate a Fatia 16

**Mapa canônico consolidado em 19/11/2026, por solicitação do proprietário.** Este é o ponto de consulta da ordem e do objetivo das fatias; `03` indica o trabalho atual, `08` registra os aceites humanos e `09` as provas. Os números 13–20 continuam sendo a trilha original, mas **não descrevem sozinhos o planejamento atual**. As microfatias abaixo foram intercaladas antes da retomada da Fatia 16, sem renumerar a trilha antiga.

## Como ler a sequência

Antecedentes: Fatia 13 (terminal para o agente), MICRO-FATIA DELETE, Fatias 14 e 15; o programa M1–M8/MC1 é uma frente distinta de memória do produto. As Fatias 14/15 têm aceite informado registrado em `08`/D186; M1–M8/MC1 continuam com homologação humana própria pendente. O replanejamento de 13/11 introduziu persistência, centro, multimodalidade e configurações antes de retomar extensibilidade e a Fatia 16. A skill de memória operacional **não é** uma fatia nem requisito funcional desse programa.

| Ordem de referência | Fatia | Objetivo | Situação confirmada nesta consolidação |
| --- | --- | --- | --- |
| 1 | **P-A — gravação e recuperação** | CAS/revisões, mutationId/ACK, fila de saves e rascunhos preservados em falhas/conflitos. | Concluída tecnicamente; homologação humana confirmada pelo proprietário. |
| 2 | **P-B — publicação recuperável** | Manter JSONL e catálogo SQLite coerentes após interrupção; reconciliar intenções e diagnosticar sessões indisponíveis. | Concluída tecnicamente e validada no Windows; não foi localizado aceite humano explícito próprio em 08. Não inferir aceite pela P-C. |
| 3 | **P-C — exclusão segura** | Exclusão idempotente, tombstone e limpeza retomável, sem gravação tardia recriar a conversa. | Homologada pelo proprietário em 15/11. |
| 4 | **C-1 — Chat e workspace imutáveis** | Separar Chat sem pasta de conversa com pasta real; preservar a raiz original e o alcance das ferramentas. | Homologada em 16/11; dívida aceita C1-EXCLUSAO-01 permanece separada. |
| 5 | **MM-0 — base multimodal neutra** | Contratos de mensagens/partes/artefatos/capacidades, avaliação conservadora e compatibilidade com texto. | Homologada em 16/11. Não implementa codecs nem geração por si só. |
| 6 | **C-2 — tela inicial e seletores reais** | Composer inicial, modelo/provedor exatos, modos/permissões, Chat/pastas recentes, estado e navegação coerentes. | Implementação encerrada e publicada, com validação Windows; registro de 17/11 ainda distingue encerramento técnico de aceite humano final não explicitado em 08. Não reabrir implementação nem conceder aceite por consequência da C-3a. |
| 7 | **C-3a — anexar, armazenar e baixar** | Upload de qualquer formato em Chat/Pasta, identidade/recuperação/lifecycle, download e cópia explícita em `uploads/` do projeto. | Homologada em 19/11, incluindo nome original com sufixo em colisão e opção de cópia na tela inicial. |
| 8 | **C-3b — apresentar conteúdo e respostas multimodais** | Partes/eventos de saída, artefatos gerenciados, apresentação passiva de imagem/áudio/vídeo/arquivo, Abrir/Salvar/reabrir e retenção, usando a mesma porta C-3a. | Não iniciada. Próxima preparação desta frente: consolidar SPEC executável contra o código atual. Existe alinhamento de fronteiras, não pacote de execução completo. Não confundir apresentação com IA interpretar/gerar mídia. |
| 9 | **U-1 — Configurações unificadas** | Reunir Configurações, Provedores e Personalizações reais no modal aprovado, reutilizando views e seus donos. | Planejada; requer pacote executável atualizado antes da implementação. Não depende de concluir todos os codecs nem de E1. |
| 10 | **MM-I — entrada multimodal por adapter** | Enviar ao modelo conteúdos/representações realmente suportados, com limites e capacidades comprovados. | Planejada, progressiva; sem implementação/aceite atribuído por MM-0 ou C-3a. |
| 11 | **MM-O — saída multimodal por adapter** | Integrar geração/saídas de mídia dos provedores e publicá-las como artefatos/partes persistidos. | Planejada, progressiva; não é geração já entregue pela C-3b. |
| 12 | **Discussão futura reservada pelo proprietário** | Reavaliar prioridade antes da retomada da extensibilidade. | Conteúdo e resultado ainda não definidos. Não inventar requisito nem pular a discussão por autonomia técnica. |
| 13 | **E0 → E1–E6 — extensibilidade** | Retomar investigação/recortes de agentes personalizados, skills, instruções, hooks, MCP, plugins, instalações, configurações e permissões na estrutura existente. | E0 tem investigação externa; E1–E6 são propostas a reavaliar e especificar, não arquitetura definitiva nem implementação autorizada. Ruflo permanece integração opcional, não runtime obrigatório. |
| 14 | **Fatia 16 — Terminal 2.0** | Retomar o plano original: paridade visual/comportamental do terminal, posicionamento/painéis, sessões preservadas e dívidas do terminal conforme SPEC própria. | Adiada até as prioridades anteriores serem tratadas e o proprietário confirmar a retomada. Não confundir com a Fatia 13 (terminal para o agente). |

**Dependências e prioridade:** P-A → P-B → P-C → C-1 → MM-0 → C-2 → C-3a → C-3b. Depois, U-1 é a prioridade de produto aprovada. MM-I/MM-O são subentregas progressivas com autorização/homologação individual; as posições da tabela não exigem concluir todas as modalidades/codecs para retomar extensibilidade. A discussão reservada vem após o centro/Configurações e antes da eventual retomada E1–E6; sua relação com cada subentrega MM-I/MM-O depende da priorização do proprietário, sem reordenamento automático. As setas C-3b→U-1 e U-1→discussão representam prioridade, não acoplamento técnico entre módulos.

**O que já existe não precisa ser reinventado:** persistência/fila/SQLite/JSONL, contratos MM-0, UI Personalizações e porta de artefatos C-3a são bases de reaproveitamento. A partir da C-3b, preparar uma SPEC executável por vez contra o código real, com critérios de aceite, testes Debian/Windows e parada para homologação. Não criar segundo store/composer, runtime externo obrigatório ou novas responsabilidades de domínio no App.

## Suficiência e proveniência

Esta tabela resume o replanejamento do proprietário de 13/11 e suas entregas posteriores, confrontadas com `03`/`08`/`09`, sem inferir implementação por existência de uma SPEC. O detalhamento e as evidências externas ficam em `memoria-de-projeto/replanejamento-2026-11-13/` (F/H/C/E), `especificacoes/C-3a/` e nas entregas de cada microfatia. **Quem recebe apenas este repositório já consegue recuperar ordem, propósito, situação e próxima preparação.** Os pacotes externos continuam necessários para executar os critérios detalhados que ainda não foram consolidados em SPEC da próxima fatia; sua ausência não autoriza inventá-los.

Esta consolidação não cria aceite humano para P-B/C-2/M1–M8/MC1, não invalida entregas posteriores já autorizadas pelo proprietário e não autoriza implementar ou fazer merge de outra fatia.

## Registros anteriores — histórico, não próxima ação vigente

As seções abaixo preservam decisões, descrições de dívidas e fotografias de cada rodada. Frases como “próxima C-1”, “MM-0 não iniciada”, “C-3 não iniciada” e títulos “Estado vigente” ou “Próximas fases” nas entradas datadas descrevem **aquela data**, não substituem esta tabela. A D133 e o mapa antigo 13–20 continuam referência da trilha original; o replanejamento intercalado acima prevalece para decidir o que consultar antes da Fatia 16. Uma dívida citada abaixo só é atual quando não sucedida por resolução/aceite posterior; não considerar toda anotação histórica uma pendência aberta.

---

'''
prepend(docs/'06 - PROXIMAS FASES E DIVIDAS.md',roadmap)
prepend(docs/'03 - ESTADO ATUAL.md','''# Leitura vigente do roadmap — 19/11/2026

**Ponto atual: C-3a homologada; C-3b não iniciada e ainda sem pacote executável consolidado.** A [sequência canônica completa até a Fatia 16 está no topo de 06](06%20-%20PROXIMAS%20FASES%20E%20DIVIDAS.md#sequencia-vigente-ate-a-fatia-16): inclui as microfatias intercaladas P-A/P-B/P-C, C-1, MM-0, C-2, C-3a/C-3b, U-1, MM-I/MM-O e a retomada condicionada da extensibilidade. Não responder ao roadmap apenas com o plano antigo 13–20. Esta atualização é documental, não inicia especificação ou implementação.

As entradas datadas abaixo são fotografias de suas rodadas. Use a mais recente aplicável a cada frente; títulos antigos “Estado vigente” não tornam simultaneamente atuais ordens já sucedidas. P-B/C-2: conclusão técnica não convertida em aceite humano não localizado; M1–M8/MC1 mantêm homologação própria pendente. Não inferir esses aceites do encerramento da C-3a.

---

''')
prepend(docs/'07 - HISTORICO.md','''# 19/11/2026 — sequência de microfatias consolidada antes da Fatia 16

A pedido do proprietário, corrigida a portabilidade do planejamento: 06 reúne ordem, objetivo, situação e dependências P-A→persistência/centro/multimodalidade/configurações→extensibilidade→retomada da Fatia 16; 01 aponta para essa fonte e deixa de apresentar C-1 como próxima; 03 identifica ponto atual e precedência das entradas históricas. Esclarecido o caráter progressivo de MM-I/MM-O, a discussão reservada e a ausência de aceite humano explícito próprio localizado para P-B/C-2. Sem novas decisões de produto, aceites inferidos, código alterado ou testes repetidos. Nenhum décimo documento canônico criado. Publicação autorizada pelo proprietário nesta conversa.

---

''')
p=docs/'05 - DECISOES.md'
write(p,read(p)+'''

## Consolidação documental do roadmap intercalado antes da Fatia 16 — 19/11/2026

Por solicitação expressa do proprietário, a sequência operacional replanejada a partir de 13/11 está consolidada no topo de `06 - PROXIMAS FASES E DIVIDAS.md`, com entrada em `01` e ponto atual em `03`. A leitura isolada da D133 ou da numeração 13–20 é insuficiente para a próxima ação: persistência P-A/P-B/P-C, centro C-1/C-2/C-3a/C-3b, MM-0/MM-I/MM-O, U-1 e a discussão/retomada de E1–E6 intercalam-se antes da Fatia 16 conforme aquela tabela. Esta nota torna portátil o plano já discutido; não cria ordem rígida para todos os codecs, conteúdo para a discussão reservada, nova aprovação arquitetural E1–E6 ou aceite humano por inferência. Cada execução futura continua sujeita ao escopo/autorização e homologação individual acordados. Preservados D133 e registros anteriores como proveniência histórica.
''')
prepend(mem/'ESTADO_ATUAL.md','''## Estado vigente — sequência canônica portátil consolidada, 19/11/2026

Proprietário pediu esclarecer todas as microfatias antes da Fatia 16 e autorizou push após atualização. Consolidada tabela vigente no topo do canônico 06 (objetivos/estados/dependências de P-A até E1–E6 e retomada da 16); 01 deixa de anunciar C-1 como próxima e aponta para a tabela; 03 separa atual/histórico; 05 registra consolidação sem nova decisão de produto; 07 registra mudança. C-3a homologada; C-3b por especificar, não iniciada. P-B/C-2 com conclusão técnica e aceite humano próprio não localizado; não inventado. MM-I/MM-O progressivas e discussão reservada preservadas. Nenhum código/teste alterado. Verificar diff/links e publicar apenas os cinco canônicos desta rodada na branch atual. Registros abaixo históricos.

''')
prepend(mem/'COMECE_AQUI.md','''## Retomada — roadmap completo agora dentro do repositório, 19/11/2026

A sequência vigente é o topo de `agente_window/docs/06 - PROXIMAS FASES E DIVIDAS.md`, apontado pelo 01; 03 indica C-3a homologada e C-3b por especificar. Não usar só numeração antiga 13–20 ou ordens antigas de execução. Memória externa preserva detalhes/evidências, sem ser necessária para descobrir as microfatias. Atualização documental e push autorizados; sem início de outra fatia. Detalhes no estado vigente.

''')
assert len(list(docs.glob('0[1-9] - *.md'))) == 9
assert 'C-1 é a próxima fatia' not in read(docs/'01 - COMECE AQUI.md')
for item in ['P-A','P-B','P-C','C-1','MM-0','C-2','C-3a','C-3b','U-1','MM-I','MM-O','E1–E6','Fatia 16']:
    assert item in roadmap
print('Consolidação concluída; nove canônicos preservados; ordem e referências conferidas.')
