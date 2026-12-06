> **Atualização de prioridade · 04/12/2026.** O proprietário antecipou a discussão de arquitetura e pausou a MM-I com aceite em aberto. O saneamento do `App.tsx` vem antes da MM-O. Na discussão atual, usar OpenCode como referência para delegação com contexto, modelo e permissões próprios, e Agents Window como referência para acompanhamento de subagentes e vínculo do modo de voz com a sessão. A primeira proposta separa conversa, execução e voz. A implementação dessas frentes e a seleção dos motores permanecem decisões futuras. A ordem histórica ao final deste registro foi superada pela prioridade vigente no documento canônico `06`.

# Discussão Estratégica Pós-MM-O — Orquestração de Agentes, Voz Conversacional e Síntese de Voz

**Registro do proprietário · 27/11/2026.** Pauta futura para retomar após a conclusão e homologação humana da MM-O, antes de avançar para as próximas fatias. Os assuntos aguardam discussão, pesquisa, decisão e aprovação humana. A gravação desta pauta não autoriza pesquisa, implementação ou mudança de escopo agora.

Na retomada, conferir o planejamento canônico e a memória operacional. As pendências listadas são itens de revisão, com situação a confirmar por evidência e homologação. As referências de vídeo do proprietário são preliminares. Pesquisar fontes oficiais e testar quando houver autorização.


## 1. Orquestração inteligente de agentes — Verdent AI

Estudar a arquitetura e o funcionamento do Verdent AI como referência para a evolução do Agente Window.

A ideia é permitir que um modelo de inteligência artificial mais poderoso assuma o papel de coordenador, utilizando modelos menores, gratuitos ou mais econômicos para executar tarefas.

Investigar:

- Delegação inteligente de tarefas.
- Seleção de modelos conforme a complexidade do trabalho.
- Automação do processo de especificação, implementação e revisão.
- Validação e correção do trabalho realizado pelos agentes subordinados.
- Compartilhamento controlado de contexto e memória.
- Acompanhamento das atividades pelo proprietário.
- Autonomia supervisionada e pontos de aprovação humana.

A execução simultânea de múltiplos agentes poderá ser considerada em uma evolução posterior.

## 2. Modo de voz conversacional do Harness

Quero estudar a implementação de uma experiência de conversação por voz semelhante ao modo de voz do ChatGPT.

O objetivo é permitir que o proprietário converse naturalmente com o agente coordenador enquanto outros agentes executam tarefas em segundo plano, sem interromper a comunicação.

Investigar:

- Conversação contínua e natural.
- Transcrição e síntese de voz em tempo real.
- Reprodução de áudio enquanto o LLM ainda gera sua resposta.
- Interrupção da fala do assistente pelo usuário.
- Detecção automática de início e término da fala.
- Preservação do contexto durante a conversa.
- Comunicação sobre o progresso dos agentes.
- Independência entre o motor de voz e o modelo responsável pelo raciocínio.
- Possibilidade de utilizar modelos locais e provedores remotos.

Estudar o Harness da família Qwen, o Google, o Open WebUI e outras implementações relevantes como referências.

Considerar também a possibilidade de utilizar modelos da NVIDIA, através do LiteLLM, para raciocínio e geração textual, combinados com mecanismos especializados em voz.

## 3. Qwen3-TTS — Síntese e geração de voz

Registrar a família Qwen3-TTS, da Alibaba, como uma candidata para investigação futura, priorizando soluções abertas, gratuitas e executáveis localmente.

### Qwen3-TTS Base

Investigar:

- Clonagem de voz a partir de amostras de áudio autorizadas.
- Qualidade e naturalidade da fala.
- Consistência vocal entre diferentes gerações.
- Pronúncia em português brasileiro.
- Limitações de controle emocional e expressividade.

### Qwen3-TTS Custom Voice

Investigar:

- Vozes predefinidas.
- Controle de estilo por instruções textuais.
- Controle de emoção, velocidade, entonação e expressividade.
- Adequação para assistentes conversacionais.

### Qwen3-TTS Voice Design

Investigar:

- Criação de identidades vocais por descrições textuais.
- Geração de vozes personalizadas.
- Preservação e reutilização de identidades vocais.
- Consistência entre diferentes gerações.
- Combinação com outros modelos especializados em clonagem de voz.

### Avaliação técnica

Comparar as variantes de 0,6 e 1,7 bilhão de parâmetros, quando disponíveis para cada modalidade.

Avaliar:

- Execução em computadores de consumo.
- Execução exclusivamente por CPU e memória RAM.
- Execução com GPU dedicada.
- Consumo de recursos.
- Latência até o primeiro áudio.
- Velocidade de geração em relação ao tempo de reprodução.
- Suporte a streaming.
- Qualidade em português brasileiro.
- Licenciamento e condições de utilização comercial.
- Viabilidade para conversação em tempo real.

Não assumir que um modelo excelente para narração também seja adequado para conversação em tempo real.

Os resultados apresentados no vídeo pesquisado pelo proprietário são referências preliminares e deverão ser comprovados mediante documentação oficial e testes práticos.

## 4. Arquitetura de provedores de voz intercambiáveis

Estudar uma arquitetura que permita utilizar diferentes mecanismos de síntese e reconhecimento de voz, sem vincular o Agente Window exclusivamente a um fornecedor.

Considerar:

- Qwen3-TTS.
- Google.
- ElevenLabs.
- Parakeet.
- Whisper.
- Outros modelos abertos e gratuitos disponíveis no momento da investigação.

Separar claramente as responsabilidades de reconhecimento de fala (STT), síntese de voz (TTS), detecção de atividade vocal (VAD), gerenciamento da conversação e raciocínio do LLM.

Priorizar o processamento local quando apresentar qualidade e desempenho satisfatórios, mantendo a possibilidade de utilizar provedores remotos.

Avaliar o reaproveitamento dos contratos, configurações e mecanismos de seleção de provedores existentes no Agente Window.

## 5. Produção de conteúdo e narração

O proprietário também possui interesse na utilização dessas tecnologias para produção de conteúdo audiovisual, especialmente vídeos para YouTube, TikTok e outras redes sociais.

Registrar como possibilidade de estudo futuro:

- Narração automatizada de vídeos.
- Criação de identidades vocais exclusivas.
- Consistência de voz entre diferentes produções.
- Geração de diálogos com múltiplos personagens.
- Controle de emoções e estilos de narração.
- Geração de áudios longos.
- Integração com ferramentas e skills de edição audiovisual.

Uma possibilidade é utilizar o Voice Design para criar uma identidade vocal e, posteriormente, reutilizar uma amostra dessa voz em um mecanismo de clonagem que ofereça maior consistência.

Essa frente possui requisitos diferentes do modo de voz conversacional e não deve ser incorporada automaticamente ao escopo do Agente Window.

## 6. Revisão das pendências anteriores

Antes da reunião estratégica, verificar nos documentos canônicos e na memória operacional a situação das seguintes pendências:

- Duplicação do reconhecimento de voz no navegador.
- Indicadores visuais e animados distintos para gravação e transcrição.
- Ditado disponível na tela inicial.
- Validação do Whisper e dos fluxos relacionados ao LiteLLM.
- Pendências, limitações e evoluções futuras identificadas durante a MM-I e a MM-O.

Não presumir que essas pendências continuam abertas. Conferir as evidências e homologações existentes.

## 7. Momento de retomada

A sequência planejada deverá respeitar:

1. Conclusão e homologação humana da MM-I.
2. Tratamento das pendências e do saneamento arquitetural conforme o planejamento específico já registrado.
3. Implementação e homologação humana da MM-O.
4. Retomada desta discussão estratégica com o proprietário.
5. Pesquisa técnica e elaboração de especificações, quando autorizadas.
6. Revisão do planejamento das fatias E1 a E6 e, posteriormente, das fatias 16 a 20.
