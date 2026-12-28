# Integração no monolito modular

Candidata de 28/12/2026. Bases, situação e sequência em [Comece aqui](COMECE_AQUI.md). Preservar bairros, casas e portas existentes. As mudanças propostas não foram implementadas.

## Hierarquia de responsabilidades

    Agente Window — monolito modular existente
    ├── Composição e superfícies
    │   ├── App.tsx e shell — montagem e injeção de portas
    │   ├── SessionLanding e ChatInput — campo de mensagem
    │   └── ChatPanel — abas e ações visíveis
    ├── Seleção e ciclo de vida
    │   ├── useSessionCoordinator — seleção e criação atuais
    │   ├── Domínio sessão/chat — transições e capacidades
    │   └── Preferências e rascunhos por chat — donos atuais
    ├── Inteligência
    │   ├── Conversa — envio e resposta
    │   ├── Agir — execução e ferramentas autorizadas
    │   ├── Provedores — seleção e capacidades
    │   └── Orquestração de filhos — responsabilidade nova proposta
    └── Persistência e integração no servidor
        ├── session-persistence — catálogo e publicação
        ├── JSONL — mensagens identificadas por chat
        ├── attachments — fontes, upload, referências e limpeza
        └── autoridade e identidade — validação no servidor

O desenho mostra responsabilidades e seus donos atuais. Não exige mover todos os arquivos. A nova unidade de orquestração deve ficar no dono Agir ou ser uma casa própria se a revisão das dependências justificar. Não duplicar loop, provedores ou banco.

## Mapa de integração

| Função | Dono atual | Mudança proposta |
|---|---|---|
| Normalizar gestos | ChatInput e SessionLanding, hoje com regras duplicadas | Normalizador e aplicação ao rascunho compartilhados; UI com handlers finos |
| Consultar árvore | Explorer/Search e suas portas públicas | Consulta real para @ e adaptação do MIME existente, sem importar shell no módulo |
| Transferir fonte | domain/enviarAnexos, arquivosVivos, rascunhoTransferencia, anexosClient | Corrigir identidade de referência e convergir todos os gestos |
| Selecionar/criar chat | useSessionCoordinator e domínio de sessão | Acrescentar capacidades e visibilidade por portas |
| Excluir chat | session-persistence, fila, JSONL e attachments | Protocolo individual retomável, com autoridade contra save atrasado |
| Executar/cancelar | execucaoDeConversa e Agir/rotas | Expor operação por identidade capturada, sem duplicar mapas vivos |
| Delegar | Responsabilidade nova no servidor | Orquestrar pelo executor, autoridade, provedores e journal existentes |
| Renderizar | Componentes, shell e tokens existentes | Mesma ação em botão, menu e atalho |

## Fluxos

Arquivo — gesto → normalização → rascunho do destino capturado → transferência/referência existente → recibo → mensagem publicada → processamento conforme autorização e capacidade.

Chat — alvo sessão/chat → confirmação quando destrutivo → controle da execução do alvo → ciclo de vida → publicação coordenada de snapshot, transcript e limpeza → recibo → projeção visual.

Delegação — chamada autorizada do pai → registro durável da relação → filho pelo loop existente → eventos identificados → resultado persistido → entrega idempotente ao pai.

## Invariantes

- Manter um dono de catálogo e a fila existente por sessão. Não aguardar rede/modelo enquanto segura a fila.
- Fechamento visual, cancelamento e exclusão são comandos explícitos.
- Trocar seleção não muda o destino de uma operação iniciada.
- Retry, save atrasado e reinício não recriam chat excluído nem duplicam resultado de filho.
- Caminho vindo do cliente não é autoridade de acesso. Servidor valida dono, raiz, contenção e fingerprint.
- Limpeza preserva plano completo e política de Lixeira. Excluir um chat não remove fontes dos vizinhos.
- Filhos não ganham acesso ampliado por terem sido delegados.
- Terminal humano, PTY e core/server do Explorer conservam os contratos congelados. Alteração indispensável depende do protocolo vigente.
- Bairro 1 continua funcional sem IA. Ligações entre donos usam portas injetadas.
- App monta e injeta. Normalização, transições, limpeza, contexto e filas ficam com os módulos responsáveis.

## Dados, migração e reversão

Anexos mantêm o catálogo e o transporte existentes. Chats requerem metadata de visibilidade e exclusão individual compatível com snapshots legados. Multiagente requer relação pai/filho durável no mesmo SQLite e eventos no transcript existente.

Qualquer esquema novo deve ser aditivo, versionado e definido contra todos os escritores reais antes de implementar. A ausência de campos novos representa comportamento legado. Um rollback não pode ressuscitar exclusão concluída, apagar provas ou tornar filhos executáveis como chats comuns.

Provar perfil sintético legado, conflito de revisão, perda de ACK e reinício. Se o formato não for compatível com o cliente anterior, recusar escrita incompatível e preservar recuperação.

## Fronteira da preparação

Nenhum código foi alterado nesta rodada. Os contratos são candidatos. O próximo gate é o proprietário revisar as decisões de produto e autorizar uma fatia. Cada implementação deve fixar nomes finais de APIs, payloads, transições e migrações antes de escrever código.
