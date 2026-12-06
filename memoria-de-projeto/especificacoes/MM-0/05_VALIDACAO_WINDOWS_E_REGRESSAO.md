# 05 — Validação Windows, baseline e roteiro humano

## Regras de execução

Usar runtime e launchers fixados no próprio repositório. Não copiar node_modules/binários de outra máquina nem usar alias nativo de uma sessão antiga como dependência da entrega. Preparação do ambiente é separada dos testes; ABI SQLite/PTY incompatível precisa diagnóstico e preparação oficial em cópia de trabalho adequada, sem alterar lockfiles apenas para resolver ambiente.

Todos os testes usam perfis sintéticos fora do repositório e dos diretórios ignorados por watchers, com HOME/dados/provedores/configurações separados e sem credenciais. Preferir o launcher oficial, que prepara perfil descartável. Nunca usar servidor/perfil pessoal do proprietário. A suíte de domínio não chama rede nem precisa provedor real.

## Runner fornecido neste pacote

`VALIDAR_MM0_WINDOWS.ps1` executa foco, regressão, typecheck/build/lint e, por padrão, ampla no Windows com perfil externo isolado. **O script foi preparado documentalmente; os gates só podem rodar após a implementação.** Ele recusa testes novos ausentes, não depende do perfil pessoal do Codex e não instala pacotes. Executar em processo PowerShell próprio para não reutilizar variáveis de outro trabalho.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\VALIDAR_MM0_WINDOWS.ps1 -Repositorio 'C:\caminho\agente_window' -Modo Completo
```

Dependências oficiais precisam estar preparadas antes. Script preserva perfil/logs para diagnóstico e não apaga nada. Comparação nominal com baseline e smoke humano são passos adicionais obrigatórios; qualquer falha retorna não zero, inclusive preexistente, que deverá ser classificada na entrega sem ser ocultada. `-Modo Foco` ainda executa regressão, typecheck/build/lint; omite somente a ampla para uma retentativa focal, nunca para a entrega final. A Arena deve ajustar/verificar o runner se alterar nomes autorizados dos arquivos de teste e apresentar resultado real Windows ou marcar pendência.
## Comandos de referência

Na raiz de `agente_window`, em PowerShell. Os nomes de teste devem existir; se houver mudança justificada no mapa, corrigir estes comandos na entrega, não aceitar coleta zero.

```powershell
# Preparação por máquina, conforme 01/09 canônicos (pode instalar dependências):
.\iniciar.cmd check
# Se o check informar preparação necessária, usar o procedimento oficial install,
# preservando código/lockfiles e separando resultado de ambiente de produto.

# Foco da nova implementação, com perfil isolado do launcher:
.\iniciar.cmd test src/domain/multimodal/__tests__

# Compatibilidade cliente, persistência e contratos existentes:
.\iniciar.cmd test src/__tests__/SessionLanding.test.tsx src/__tests__/App.test.tsx src/services/sessions/sessionRecovery.test.ts src/server/session-persistence/index.test.ts src/server/session-persistence/publicacaoRecuperavel.test.ts src/server/session-persistence/deletions.test.ts

.\iniciar.cmd typecheck
.\iniciar.cmd build

# Na pasta platform/apps/workbench-v2, com runtime fixado no PATH:
npx eslint src/domain/multimodal src/bairros/2-inteligencia/casas/conversa/contract.ts src/bairros/2-inteligencia/casas/conversa/index.ts src/bairros/2-inteligencia/casas/agir/contract.ts src/bairros/2-inteligencia/casas/agir/index.ts src/bairros/2-inteligencia/casas/provedores/contract.ts src/bairros/2-inteligencia/casas/provedores/index.ts
```

A lista de regressão acima não substitui testes de fronteira já existentes das três casas e projeção/checkpoint/capacidades existentes quando afetados. Confirmar caminhos reais antes de executar; um arquivo não localizado é erro de pacote/seleção, não teste aprovado. A Arena deverá entregar uma receita final de um comando ou script reproduzível com caminhos exatos, logs e retorno não zero em falha; esta receita documental não é prova de testes executados.

## Comparação ampla

Antes de alterar fontes, executar baseline ampla no ambiente de implementação com logs/JSON e lista nominal de falhas/skips. Após os gates focados, executar ampla nas mesmas condições. Se baseline ainda não foi medida, usar checkout/worktree isolado do mesmo commit de partida, sem stash/reset sobre alterações do usuário. Usar paths curtos no Windows e validar o destino de qualquer limpeza.

Comparar por arquivo+nome do teste+status, não apenas totais. Separar novo, resolvido, preexistente e erro de ambiente. Falha nova relacionada à MM-0 bloqueia entrega. Falha preexistente provada e fora do escopo fica registrada; não autoriza consertar o projeto inteiro. Não herdar automaticamente “4 Linux” ou “49 Windows”: esses números foram de outras revisões.

## Windows real e limites da Arena

Implementação pode ocorrer no Linux, mas os testes novos de domínio e o smoke textual devem rodar também no Windows antes da classificação “pronta para homologação”. Se a Arena não tiver Windows, entregar **pronta para gate Windows**, com comando único, perfil isolado, esperados e logs Linux. Não usar simulação de plataforma para afirmar execução Windows. O avaliador local executa o gate preparado; não é necessário refazer toda a auditoria se não houver novas evidências de defeito.

Não criar integração multimodal de produção apenas para ter uma E2E: nesta fatia não há mídia funcional. Para regressão visual/fluxo, pode-se reutilizar a bateria C-1 `platform/scripts/e2e-c1.ps1`, com seus próprios dados sintéticos/provedor fixture e isolamento completo do processo. Isso verifica texto/modalidade/terminal/migração, **não comprova mídia**. Sem novas chamadas pagas ou credenciais.

## Roteiro humano focal

1. Em perfil descartável, abrir landing Chat; nenhuma pasta implícita ou ferramenta de workspace. Criar conversa textual com fixture e reabrir.
2. Em Pasta sintética, selecionar raiz, enviar texto e reabrir; UI/modelo/controles atuais continuam coerentes.
3. Conferir que a implementação não apresenta imagem/áudio/vídeo como disponíveis só pelo novo contrato. Um modelo/capacidade desconhecido não oferece promessa falsa.
4. Inspecionar o relatório de domínio: roundtrip textual, unknown, pool e falta de codec. Não é necessário gerar imagem para homologar MM-0.
5. Registrar aceite pelo proprietário somente depois dos gates. Não confundir smoke com aceite M1–M8/MC1 ou correção da dívida C1-EXCLUSAO-01.

**Esperados:** zero falhas nos testes novos e foco pertinente; typecheck/build aprovados; lint sem problema novo nos alterados; ampla sem regressão nova nominal; Windows executado ou pendência explícita. Números de testes são os efetivamente coletados pela implementação, nunca fixados para parecer com uma entrega anterior.