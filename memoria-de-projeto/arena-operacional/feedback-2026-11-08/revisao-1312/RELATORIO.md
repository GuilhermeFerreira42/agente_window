# Revisão do editor após inspeção — D180, 08/11/2026

HEAD 8276ac4a0a9f7fbd0e4bfaa2a4bd3915f1d35664; tree bbf7a32d89cee2d5e9bf8b86ce01dd87e609ea6b; base 36cba54. Commit local «fix(editor): size the real surface and support successive groups», sem push. F1 aprovado visualmente pelo dono e preservado. A Fatia 15 continua sem homologação formal.

## Diagnóstico e correção

O print demonstra centro ampliado com Monaco estreito. A gravação atual (2min20s) foi analisada localmente em quadros; a narração fornecida pelo dono orientou os cenários. Texto incidental dos documentos vistos não foi tratado como instrução.

A prova anterior conferia apenas a largura do pai, o que deixou esse defeito passar. baseline.json reproduz: centro 1216px, editor 224,375px, diferença 991,625px. Também reproduz quatro divisões produzindo apenas duas vistas. O X isolado já ocultava no cenário limpo: não se declara reproduzida a ocorrência adicional do dono sem prova. A nova cobertura exige cinco ciclos com cinco vistas e nenhuma visível quando ocultas.

O portal estável ganhou host com dimensão real e preenchimento de largura/altura. O seletor antigo de filho direto não alcançava o editor através do portal. A regressão de Replace All detectou que a primeira correção não definia a altura no modo normal: corrigida explicitamente, sem force em cliques ou truque no teste.

EditorService continua único dono dos grupos, ordem, foco e dirty; não existe serviço paralelo. Cada divisão cria um grupo à direita do foco; modelo e undo são únicos por sessão/arquivo, e cada vista tem cursor/apresentação próprios. Compatibilidade principal/secundário e split legado preservadas. Fechar grupos limpa cache de vistas encerradas, conserva modelos com outro dono e protege a última vista dirty. Ordem/foco são metadados aditivos para F5, sem persistir rascunhos.

Breadcrumb passou a ter botões e picker de pastas/arquivos, raiz/caminho legível e endereço completo no tooltip. Símbolos são obtidos pelo mesmo provedor do Outline. O rastreador agora troca de posse no foco e devolve a posse no dispose, evitando permanecer ligado ao editor fechado. Nenhuma função é inventada para linguagem sem provedor.

O teste de caminho com espaço/Unicode encontrou codificação indevida no adaptador do diálogo. O serviço utiliza URI interna com caminho literal; o adaptador deixou de transformar espaços/acentos/%/# em escapes. Nenhum ajuste no fs/server foi necessário. Preview Markdown/texto foi demonstrado no botão de livro e em edição lado a lado. F1 não foi alterado.

Referências primárias: [Interface do VS Code](https://code.visualstudio.com/docs/editing/getting-started/userinterface), [Navegação e breadcrumbs](https://code.visualstudio.com/docs/editing/editingevolved). A implementação entrega grupos horizontais sucessivos e navegação solicitada; não equivale a toda a grade bidimensional/janelas flutuantes da referência.

## Provas

- gate-final.log / gate.json: **196 = 183 aprovados / 0 falhas / 13 ignorados**, 19 arquivos, 333,15s. Nenhum skip novo. Uma execução mais antiga foi interrompida durante alterações de fontes e não foi contada como sucesso.
- Após a limpeza final do cache de vistas/foco: suplementar.json **31/31** em quatro arquivos (modelResources, editorServiceViews, outlineCandidates, frontier). Inclui um teste adicional. Não somar repetições ao placar do gate.
- typecheck-final.log: **EXIT 0**.
- navegador.mjs / navegador.log: **11 verificações**. Monaco utilizável e dimensionado em normal/maximizado; quatro cliques => cinco grupos; edição/undo sincronizados; cinco ciclos ocultar/reabrir; outro arquivo no grupo focado; F5 com ordem/ativa; fechamento sucessivo sem fantasma; preview vivo; caminho com espaço/Unicode abrindo irmão; símbolo TypeScript real revelado e gravação na linha escolhida.
- smoke-regressao.log **10**, avancado-regressao.log **6**, regressao/resumo.json **49** em oito roteiros (24 teclado + 25 fluxos). **76 verificações reais em 11 roteiros**, sem contar reruns. Incluem Alt+Z sem dirty, clipboard/multicursor/formatação/F2/F12, Replace All, IO concorrente, erro/retry, isolamento de sessões, Search/SCM, Browser, Provedores e Config.
- A cópia do replay funcional ganhou espera pela prontidão do Explorer antes de Ctrl+P. O teste da função passou a aguardar o Save antes da leitura imediata do disco. Logs dos problemas de boot/caminho/altura/breadcrumb/posse preservados. Nenhuma regra de arquitetura foi afrouxada.
- lint-final.json compara o mesmo perímetro com a base: **21 erros idênticos herdados** (17 App, 3 index, 1 teste outlineCandidates), nenhum novo; 10 avisos. O perímetro anterior de 26 erros é diferente e permanece histórico.

## Limites e entrega

A suíte integral histórica 1535/1469/36/30 não foi repetida; não fica verde por inferência. Canceled/Delayer do Monaco nativo continua nos PAGEERRORS, sem supressão e sem perda de texto demonstrada. Símbolos dependem da linguagem/provedor; BAT pode mostrar apenas caminho. Preview omite HTML executável e mostra imagens pelo texto alternativo. F5 só restaura o conteúdo salvo. Dois grupos deixaram de ser limite; não se promete remapeamento de teclas ou a grade completa do VS Code.

Todos os testes de navegador usaram o perfil descartável 5199. O perfil pessoal 5174 não foi automatizado; apenas disponibilidade HTTP foi consultada. Sem chave/provedor real, inferência, build de produção ou homologação de terminal. E15-d física não foi removida. Documentos existentes, painel e ponto de recuperação existente foram atualizados. Restauração por clone/HEAD/tree/fsck e extração/SHA256; hashes finais no README da recuperação.

Para inspecionar, salve rascunhos antes de recarregar a página e use http://127.0.0.1:5174/. O X principal esconde o conjunto mantendo abas; o X interno fecha aquele grupo. Roteiro atual no canônico 08. Screenshots: maximizado-depois.png, cinco-grupos-depois.png, preview-depois.png e breadcrumb-depois.png.
