# Referências, precedência e integridade

## Autoridade

1. Ordem atual do proprietário e limites da tarefa. A homologação MM-0 já está registrada; este pacote autoriza apenas o recorte C-2 quando entregue com a ordem de execução, não a sequência inteira.
2. Nove canônicos e código da base b478587, com suas decisões e homologações próprias. Código prevalece na descrição de implementado, não transforma bug em requisito automaticamente.
3. SPEC focal 01/02/04/08 deste pacote v2: centro e lateral de sessões conforme vídeo de 16/11, This Computer retirado por confirmação do proprietário, seletor real de LLM no lugar de Copilot; Chat ask/manual, U-1 posterior, sem anexos/mídia funcionais. Se houver divergência estrutural com decisão dura canônica, documentar o conflito, não enfraquecer segurança por conveniência.
4. Replanejamento C/E/F/G/H e investigação revisada como origem e direção; cópias abaixo são históricas/candidatas. Não tomar o inventário de 13/11 como estado atual.
5. Código/imagem VS Code como referência de desenho, adaptada aos contratos do Agent Window. Não copiar DI, serviços remotos, Copilot fixo ou framework externo.

## Material incluído

- `referencias/replanejamento/`: diagnóstico/inventário, SPECs C/E/H, decisões G, sequência F e índice de evidências de 13/11. Links locais antigos são proveniência, não pré-requisito para executar comandos. Não é espelho completo de todos os caminhos citados.
- `referencias/vscode-1.146/`: sete arquivos públicos já obtidos e fixados na investigação anterior, commit `69047191fc427f2f92828279aae1d90d8eeda7ab`. Reutilizados localmente, sem download ou execução do VS Code nesta preparação.
- `referencias/visual/v0944-060s.png`: frame original do proprietário, 1872×1080. Cloud/WSL/SSH na imagem estão fora de escopo; texto e seletores são os da SPEC focal.
- `referencias/visual/c2-20261116-*`: referência principal atual de centro/lateral, frames do novo vídeo e captura anotada. PROVENIENCIA_VISUAL.json registra a origem e o recorte autorizado. Imagem antiga de 13/11 fica como apoio.
- `referencias/MM-0/`: SPEC/contratos fundamentais homologados. Código real no repositório é a referência de implementação.
- `referencias/investigacao/07_ADENDO_DE_CORRECOES_E_LIMITES.md`: limites da pesquisa e separação storage/adapters/geração; não autoriza MM-O.
- `BASE_CODIGO.json`: HEAD, hashes dos canônicos/arquivos inspecionados e tamanho inicial do App. Detecta material desatualizado, sem rejeitar mudança legítima sem análise.

## Origem arquitetural do reuso

| Fonte fixada VS Code | Funcionamento | Adaptação local |
|---|---|---|
| newChatWidget.ts | Host de contexto/rascunho | Host fino, criação/ACK no dono local; App só compõe |
| newChatComposerInput.ts / sharedChatInputComposer.ts | Composer compartilhado e controles | Extrair peças de ChatInput, sem dois estados concorrentes |
| newChatModelPicker.ts / modelPicker.ts | Seleção de modelo por identidade | Catálogo de Provedores e par exato já existentes, sem importar cadastro externo |
| newSessionFolderQuickPickAction.ts | Recentes/Browse/cancelamento | Portas locais e contexto C-1, nenhum ambiente remoto |
| sharedChatInputComposer.css | Layout/constraints do input | Tokens e medição locais, sem transplante cego de pixels |

Links públicos fixados e hashes de origem constam de referencias/replanejamento/EVIDENCIAS_REPLANEJAMENTO.md. Não se afirma comparação pixel perfeita nem teste interativo do binário original nesta preparação.

## Integridade

MANIFESTO.json lista arquivos e SHA-256, exceto o próprio manifesto e VERIFICACAO_DOCUMENTAL.json para evitar autorreferência. A verificação documental informa somente existência, sintaxe e integridade conferidas; não equivale a unitários/build/E2E ou homologação C-2. O ZIP contém a pasta C-2; conferir hashes na transferência.
