# B — Inventário funcional da tela central

13/11/2026 · base `6753cb6d015ce37d6b660a40200a12051a928d5b`. Substitui: nenhum aceite histórico. **Estado observado no código**, separado da proposta [C](C_SPEC_TELA_CENTRAL_E_ANEXOS.md).

Referências P/V: [índice verificável](EVIDENCIAS_REPLANEJAMENTO.md). “Funcional” significa fluxo real encontrado; não significa homologação humana nesta rodada.

Revisão G1/G2: inventário do HEAD permanece válido. A capacidade futura de anexos foi ampliada para aceitar qualquer formato como armazenamento, com interpretação/transmissão e saídas condicionadas ao alvo/adapter. Ver [H e matriz MM-R](H_SPEC_MULTIMODAL_E_CAPACIDADES.md); chips/markdown/preview atuais não comprovam esse pipeline.

| Controle/fluxo | Estado atual | Evidência | Reuso e encaminhamento |
|---|---|---|---|
| Texto da landing | **Parcial/defeituoso na falha** | P14 mantém texto, Enter envia/Shift+Enter permite linha; `submit` chama callback void e limpa imediatamente | Preservar draft até ACK de criação/envio; transportar estado/erro real |
| Expansão vertical na landing | **Ausente no componente** | `rows=1`, sem ajuste por `scrollHeight`; CSS P33 | Reusar comportamento de ChatInput, que mede altura e limita 50–200 px; não alegar que a landing já o faz |
| Enviar inicial | **Funcional com lacunas** | P14/P11/P05: cria sessão, persiste, depois inicia Agir; sem pasta usa `workspace-local` e endpoint worktrees resolve `repoRoot` | Criar modalidade explícita; evitar duplo envio e perda de texto em falha |
| Processando/Parar na landing | **Parcial** | Há estado de picker, não ciclo completo de submit; após criar, chat usa fluxo real de Agir/cancelamento | Mesma máquina de envio e cancelamento; não simular processamento por timer |
| `+` inicial | **Demonstrativo** | P13 chama `notify('Adicionar contexto (mock)')` | Reusar UI de seleção; implementar armazenamento/consumo real na entrega de anexos |
| Anexos no chat existente | **Parcial; não é upload** | P15 transforma File em `{id,name,kind}`; P16 não contém bytes/handle. P11 envia nomes no texto; P30 só persiste metadata | Seleção/chips/remoção úteis; não há transporte/arquivo administrado ou leitura garantida pelo modelo |
| Arquivos do workspace no chat | **Parcial/demonstrativo como origem** | P15 usa `workspaceFiles` de `data.ts`; referência `workspace:path` ainda é metadata | Popular pelo FS port existente e validar referência no servidor; não confiar em lista fixa/ID textual |
| Modo inicial | **Demonstrativo** | P13 notifica “Seletor de modo (mock)” | Reusar IDs `ask/plan/edit/agent` e seleção server-side do chat real |
| Modos no chat existente | **Funcional no fluxo rastreado** | P15/P20: Perguntar, Planejar, Editar, Agente; seleção de modo separada da mensagem | Preservar nomes/semântica; não confundir com agente personalizado |
| Permissões na landing | **Somente apresentação** | P14 renderiza `span` “Permissões manuais” | Reusar `manual/allow-all` de Agir; Chat não ganha tools por trocar preset |
| Permissões no chat | **Funcional no fluxo rastreado** | P15/P20: seleção explícita, aviso e grant/DELETE com contratos distintos | Não persistir autonomia nem simplificar DELETE na reorganização |
| “Interativo” na landing | **Status textual, sem controle** | P14 renderiza span; não há política backend nova de execução não interativa | Mostrar como status sem affordance; não copiar Autopilot/Autônomo inexistente |
| Modelo inicial | **Demonstrativo** | P13 chama aviso; P14 exibe Auto fixo | Reusar catálogo dinâmico e seleção do ChatInput |
| Modelos no chat | **Funcional** | P15 consulta Casa Provedores, lista pares habilitados e Auto; P18 valida alvo exato sem substituto silencioso | Levar a mesma seleção ao primeiro envio e ao backend; não refazer cadastro |
| “Copilot” inicial | **Apresentação fixa** | P14 é `span`, não é seletor real de harness/provedor | Substituir por informação/seleção real do catálogo do produto; sem falso Copilot obrigatório |
| Perfil/conta | **Misto** | P28 usa nome/e-mail fictícios; Perfil/Conta/Sair viram toast em P11. Provedores/Config abrem telas reais | Encaminhar entradas reais ao modal; ações sem serviço ficam indisponíveis, sem inventar login |
| Microfone inicial | **Demonstrativo** | P13 notifica “Ditar por voz (mock)” | Não puxar a futura pauta de voz para esta entrega. Só oferecer ditado existente quando suportado/validado; caso contrário indisponível |
| Ditado no chat | **Parcial/dependente de plataforma** | P15 usa API SpeechRecognition do navegador | Não prometer offline/Windows sem prova; não criar sistema de voz paralelo |
| Escolher nova pasta | **Funcional, com limite de plataforma** | P09: IFileOpenDialog via PowerShell; cancelamento devolve null; P11 atualiza draft somente se houve seleção | Preservar; restaurar foco explicitamente e impedir associações por retorno atrasado |
| Digitar caminho | **Funcional parcial** | P14/P11 validam caminho; sugestões opcionais não são passadas no wiring atual da landing | Reusar validação; interface não precisa copiar caminho manual se picker/recents cobrirem, mas fallback existente deve continuar honesto |
| Pastas recentes | **Backend implementado; ausente no menu inicial** | P05/P09 têm GET `/api/workspaces/recent`, persistência e filtro de existência | Consumir no menu inicial; diferenciar entrada inacessível de lista vazia |
| Chat sem pasta | **Não implementado como modalidade segura** | Session exige workspacePath; P05 `/api/worktrees` faz `input.workspacePath || repoRoot`; P19 exige raiz | Dependência real de contrato/persistência, não mero ajuste de layout |
| Troca da pasta de conversa criada | **Implementada, agora incompatível com a decisão nova** | P34/P11 chamam `/api/session/change-workspace`; P05 altera registro e revoga grants | Futuro backend recusa; UI oferece Nova conversa. Não basta retirar menu |
| Preservação de foco/cancelamento | **Parcial** | Modal atual tem trap/restauração; picker da landing só muda flags, sem vínculo de geração/foco completo | Aproveitar mecanismos existentes e acrescentar testes reais Windows |

## Referência visual e o que ela prova

Vídeo `09_44`: 133,91 s, 1872×1080. Menu Chat/pastas recentes visto no início e ao redor de 60–80 s; menus de modos/permissões no trecho seguinte; About ao redor de 125 s confirma **1.146.0**, commit `69047191fc427f2f92828279aae1d90d8eeda7ab`, igual à tag pública consultada. A versão 1.145 também foi localizada nas notas oficiais, mas a régua concreta fornecida é 1.146.

Vídeo `08_15`: 271,30 s, mesma resolução; alterna o aplicativo no navegador com Configurações do ChatGPT. Confirma incômodo com avisos em inglês e exclusão entre aproximadamente 27–70 s, comparação de Configurações/Provedores entre 82–123 s e escolha de modal unificado grande entre 152–238 s. Falas exploratórias anteriores sobre manter separado não substituem o pedido consolidado final de unificar.

Contatos e frames selecionados estão em `videos/`; áudio transcrito localmente com modelo base já em cache, sem instalação ou envio a terceiros. A transcrição é auxiliar e contém erros de reconhecimento; não é fonte literal nem fundamento para inventar requisito. O texto consolidado resolve as ambiguidades. Não se afirma comparação pixel a pixel ou teste interativo do binário original nesta rodada.

## Adaptações de origem verificável

- **V01/V04, VS Code 1.146:** `NewChatWidget` hospeda seleção/rascunho; `SharedChatInputComposer` reutiliza o input e concentra texto/anexos/pickers. Adaptar separação host/composer ao React atual, sem copiar DI/Workbench ou migrar nossas Casas.
- **V07:** `newSessionFolderQuickPickAction` monta recentes e Browse, retorna sem seleção quando menu/dialog é cancelado. Adaptar sobre endpoints locais já existentes; excluir ambientes remotos/WSL/cloud.
- **V02/V03:** contrato assíncrono de envio e seleção real de modelos. No Agent Window, reutilizar Casa Provedores e contratos P18/P20, sem identidade derivada do label.
- **V04:** altura/layout, draft e foco são tratados como estado do input, com envio delegado ao host. Reutilizar o ChatInput existente e sua medição; medidas exatas do VS Code não são transplantadas como valores mágicos.

Fontes públicas fixadas e SHA-256 no índice. Não houve cópia de código para o produto nem build/instalação do VS Code.
