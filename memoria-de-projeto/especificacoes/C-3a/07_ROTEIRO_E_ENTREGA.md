# Homologação e template de entrega

## Roteiro humano, apenas após gates técnicos

Usar perfil/arquivos descartáveis separados dos reais; a Arena fornece comando de inicialização isolada e como encerrar apenas esse processo. Não testar exclusão em documentos pessoais. Não há necessidade de cobrar API de IA para provar armazenamento.

1. Nova sessão Chat: escolher pequeno binário e arquivo de texto; conferir chips/estado. Abrir Provedores/voltar, conferir texto e Files. Remover um e enviar somente outro, sem texto. Ver estado guardado e não enviado ao modelo, sem pasta criada.
2. Recarregar e reabrir offline. Baixar e comparar hash com original; confirmar que o histórico não declara interpretação do conteúdo. Conferir arquivo pronto ainda sem mensagem na falha parcial preparada.
3. Workspace descartável: selecionar arquivo externo, confirmar destino uploads da raiz original. Escolher arquivo já no projeto pelo Explorer e conferir referência. Alterar essa referência externamente e pedir uso: deve exigir confirmação/atualização, sem ler alvo substituto silenciosamente.
4. Enviar dois arquivos com falha determinística no segundo (modo de teste fornecido, não falha artificial permanente no produto). Conferir texto e primeiro salvo; retry não duplica. Cancelar stream não apaga upload final nem original.
5. Texto + anexo sem codec: conferir explicação e escolha explícita de continuar só com texto. Texto sem anexo mantém seleção real do modelo e ferramentas do workspace. Chat continua sem ferramentas de projeto.
6. Arquivar/reabrir; excluir Chat com fixture de falha Lixeira, retry e sucesso. Arquivo final do projeto e original externo permanecem. Recuperação/cópia usa novo privado ou avisa fonte indisponível; não recupera bytes de dono excluído por ID do snapshot.
7. Temas claro/escuro, menus, teclado e 800x600. Reinício no meio da transferência segue roteiro técnico de kill preparado pela Arena e não envolve processo/dados reais.

Homologação é decisão expressa do proprietário, não consequência de testes verdes. Se algo divergir, registrar reprodução/log da fixture e devolver à Arena dentro do mesmo escopo.

## Template obrigatório da entrega da Arena

- SHA base/final, branch/ref/PR, árvore e arquivos alterados; nenhum merge implícito.
- Tabela R01–R14 → módulos donos → testes T01–T36/E01–E10 → evidência e resultado. Não usar “coberto” sem teste executado.
- Novos componentes versus reaproveitados; delta de App.tsx e regras que saíram/entraram. Se crescer, justificar apenas wiring e comprovar nenhuma regra nova concentrada.
- Layout/schema aditivo, compatibilidade legada, planos de crash/recovery/delete; destinos exatos conceituais e prova de ownership/sem overwrite.
- Política com valores finais, ensaio de tamanho >16 MiB, memória, disco/reservas e concorrência; limitações de volume/TOCTOU/energia e suporte real de cada SO.
- Resultados foco/ampla baseline/current, nomes de novas/antigas/resolvidas/puladas, tipos/build/lint nominal e E2Es C-1/C-2/C-3a. Versões e comandos reproduzíveis, logs sem segredos.
- Provas reais de bytes, HTTP/disco/SQLite, morte de processo e processo novo. Separar mock/fault injection de integração real e de chamada externa (não exigida).
- Lista do que **não** está disponível: codecs/envio multimodal, preview/players e geração, sem atribuir a C-3a entregas futuras.
- Runner Debian e Windows, comando único, requisitos, esperados, capturas, evidências portáveis com hash; ZIP sem node_modules/runtime/dados privados.
- Estado técnico: pronto para homologação / bloqueado com razão concreta. Homologação humana pendente até manifestação do dono. Próxima fase não iniciada.
