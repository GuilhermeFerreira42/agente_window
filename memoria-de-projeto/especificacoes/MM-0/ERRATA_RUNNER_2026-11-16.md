# Errata do runner preparado pelo Codex — 16/11/2026

Versão de pacote 1.1, após executar o gate Windows da implementação Arena em 47c9a77. Não é alteração de produto.

O runner original deste pacote, de autoria do Codex, montava NODE_OPTIONS com barras invertidas Windows; o parser do Node eliminava barras ao ler o caminho de preload. Corrigido para caminho com separadores `/`. Uma cópia com essa correção carregou SQLite/PTY e executou os gates: foco 81/82 (falha nova de portabilidade), regressão com falhas classificadas na revisão, typecheck/build/lint exit0.

Uma pasta longa fornecida a `-Evidencias` também produziu fixture Git com caminho longo demais. O perfil agora nasce com nome curto no diretório do usuário, separado da localização dos logs, e é preservado para diagnóstico. A exclusão passou19/19 com perfil curto na revisão; isso não é correção de produto nem falha da Arena.

Estas duas falhas de infraestrutura são de responsabilidade do Codex. Não podem ser atribuídas ao domínio MM-0 da Arena. A implementação ainda exige correções conforme parecer externo em validacao-MM0-2026-11-16. O runner não mascara suas falhas nem concede homologação. Esta versão teve sintaxe conferida; a execução completa deste arquivo final deve ser repetida após corrigir a implementação. O ZIP original é snapshot anterior; preferir o pacote v1.1 para novo envio.
