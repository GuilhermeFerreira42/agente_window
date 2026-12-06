# 06 — Execução autônoma e ponto de parada

## Responsabilidade da Arena

1. Ler pacote/canônicos, conferir HEAD e alterações locais, preparar ambiente oficial e registrar baseline antes de implementar. Preservar trabalho alheio; sem troca destrutiva de branch ou dados pessoais.
2. Mapear requisitos contra código atual; reutilizar componentes/portas antes de criar abstração. Registrar divergências do inventário. Resolver escolhas técnicas dentro do escopo sem consultas repetidas ao proprietário.
3. Implementar incrementalmente C-2, capturar regressão vermelha de defeito reproduzível antes do fix; para API nova, declarar teste de contrato novo em vez de simular bug com helper inexistente.
4. Validar a seleção no PRIMEIRO pedido efetivo, a ordem persistência/preparação/provider e a retentativa após sessão criada. Um botão abrindo menu não prova a fiação.
5. Fazer autorrevisão adversarial com os itens abaixo, corrigir o que encontrar dentro de C-2 e repetir só os gates afetados. Entrega não terceiriza à próxima auditoria a descoberta dos negativos já exigidos.
6. Rodar gates finais com logs e baseline nominal no mesmo ambiente. Falha nova, teste obrigatório não coletado ou mock permissivo impede dizer “concluída”. Problema preexistente provado e fora de escopo é registrado, sem consertar o projeto todo.
7. Documentar nos nove canônicos pertinentes, pela rotina existente. 08 permanece aceite do humano: não atribuir homologação. Logs/JSON/capturas ficam na memória externa. Produzir entrega pelo template.

## Autorrevisão obrigatória

- Forçar label/modelId igual em dois providers e escolher o segundo; capturar primeiro HTTP, não apenas callback.
- Escolher modo/permissão, manter await pendente, trocar sessão/contexto se a UI permitir, finalizar: nenhum estado do outro alvo vaza.
- Segurar create/persist/modo/permissão por gates distintos; clicar/Enter duas vezes, falhar após create e retentar. Um ID lógico, nenhum efeito remoto precoce.
- Mudar catálogo/default enquanto menu está aberto e devolver resposta velha; explícita permanece explícita, Auto resolve pelo dono atual.
- Texto longo + IME + teclado e viewport baixo. Testar cancelamento/erro do picker e foco após diálogo.
- Conferir Chat sem tools na requisição real e forja de workspace/modo rejeitada pelo backend; manter fix 055bbd4.
- Inspecionar diff do App e dos novos módulos: regra realmente transferida, sem monólito renomeado, dependência interna de outra Casa ou catálogo duplicado.
- Conferir que nenhum controle de anexos/voz/login/geração foi declarado funcional só pelo novo layout.
- Na lateral, misturar Chat/projetos homônimos/worktrees/grupos e títulos iguais; verificar seleção/ações/ordem/F5 e contagens por ID. Nenhuma operação de apresentação muda raiz, duplica item ou perde grupo. Verificar única entrada/instância de Personalizações e ausência de This Computer no centro.

## Limites de autonomia

Autorização para C-2 não é autorização para C-3, U-1, MM-I/MM-O, novas APIs pagas, migração massiva, mudança de política de exclusão, grants persistentes, alteração de referências do projeto ou merge. Tratar modelo remoto indisponível como erro real, sem trocar endpoint/credencial automaticamente.

Se uma decisão de produto indispensável surgir, apresentar o conflito concreto e alternativas; continuar trabalho independente que não depende dela. Não deixar pergunta vaga quando o contrato atual já resolve a escolha. Limite ambiental Windows pode permanecer pendente, mas nesse caso a entrega se chama **pronta para gate Windows**, não homologada nem totalmente validada em Windows.

Commits/push somente conforme o canal/branch autorizados pelo proprietário/plataforma. O pacote não concede publicação irrestrita nem criação de branch substituta da base. Não fazer merge. A primeira mensagem da entrega informa revisão e condição real: concluída para homologação, pronta para gate Windows, ou incompleta com bloqueio preciso.

**Ponto de parada:** concluir C-2 e provas, entregar roteiro e aguardar homologação individual. Não continuar a próxima fatia com base em sua posição no roadmap.
