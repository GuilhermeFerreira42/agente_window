# C-3b — pacote de especificação para a Arena

Preparado em **19/11/2026**, base de código/documentos **069dc3f**. O proprietário autorizou preparar este pacote; **não implementamos a fatia nem executamos seus testes futuros**. Uma autorização de implementação deve acompanhar a entrega à Arena. Este pacote é externo ao repositório e não cria décimo documento canônico.

## Resultado esperado

Ver imagens e reproduzir áudio/vídeo compatíveis na própria conversa; abrir visualização e baixar/salvar os arquivos. Mensagens ordenadas de texto+artefatos e respostas somente com artefatos devem persistir e reabrir offline. Preparar e exercitar a porta interna para saídas gerenciadas futuras, **sem conectar geração a provedores**. A C-3a homologada continua guardando/download/cópia de uploads; a C-3b reutiliza sua infraestrutura, sem segundo store.

## Ordem de leitura

1. No checkout: `AGENTS.md`, canônicos `01 → 02 → 03`, D140/nota de roadmap em `05`; fronteiras em `04`, sequência vigente no topo de `06`, aceites em `08`, ambiente em `09`. Histórico não é norma atual. A C-3a está homologada.
2. [SPEC](01_SPEC_C_3B.md) e [contratos](02_CONTRATOS_E_ESTADOS.md).
3. [mapa do código](03_MAPA_E_EVIDENCIAS.md), [matriz de aceite](04_MATRIZ_DE_ACEITE.md) e [referência visual](08_REFERENCIA_VISUAL.html).
4. [validação Debian/Windows](05_VALIDACAO_DEBIAN_WINDOWS.md), [execução/autorrevisão](06_EXECUCAO_E_AUTORREVISAO.md), [roteiro/entrega](07_ROTEIRO_E_ENTREGA.md) e [fontes](REFERENCIAS.md).
5. `PLANO_DE_VALIDACAO.json`, `VALIDAR_C3B.mjs`, wrappers `.sh`/`.ps1`, `VALIDAR_E2E_C3B.mjs` e `VERIFICAR_PACOTE.mjs`.

Código e nomes de arquivos **existentes** foram inspecionados; nomes de componentes/portas **novos** são propostas de responsabilidade, adaptáveis com justificativa antes da implementação. Não redesenhar a landing, a lateral ou o modal de Configurações. Não ampliar responsabilidades no App, alterar o runtime canônico ou executar inicializações de frameworks.

## Relação com a base canônica

O commit-base antecede a elaboração deste pacote; frases daquela fotografia dizendo que C-3b ainda está “por especificar” descrevem a situação antes desta preparação. Este pacote agora fornece a SPEC candidata. Isso não muda o fato de que a C-3b não foi implementada ou homologada. Na execução autorizada, atualizar o estado nos canônicos para a tarefa real; não usar esta diferença de data como sinal de funcionalidade já existente.

## Porta de entrada e ponto de parada

O pacote inteiro é a unidade de transferência. Execute primeiro o verificador de integridade. Registre HEAD real, desvios da base e baseline no seu ambiente. Se faltarem dependências, use os inicializadores existentes e o lockfile; não transporte node_modules nem credenciais.

Quando autorizado, implemente **somente C-3b**, reproduza falhas, corrija os defeitos encontrados no escopo, valide em navegador real no Debian e prepare o gate Windows. Não declarar visualização provada só por existir uma tag `<video>` ou um teste com o ID correto. Pare com entrega concreta para homologação humana. **Sem merge, sem U-1/MM-I/MM-O/E1–E6 e sem alterar 08 por conta própria.** Publicação depende da autorização vigente do proprietário para a branch de trabalho.
