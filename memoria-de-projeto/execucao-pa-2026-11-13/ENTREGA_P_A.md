# Entrega técnica da P-A — 13/11/2026

**PRONTA PARA HOMOLOGAÇÃO TÉCNICA. Aceite humano pendente.** A autorização de implementação foi cumprida no perímetro P-A. P-B/P-C e M1–M8/MC1 não foram homologados ou iniciados como novas entregas. Os nove canônicos permaneceram intactos.

## Código e Git

Projeto: `C:/Users/Usuario/Desktop/arena/agente_window`. Branch `arena`, base `6753cb6d015ce37d6b660a40200a12051a928d5b`.

- `09a28f3` — `fix(persistence): preserve live rollback and isolate pending publications`: writer coordenado, compensação de falha SQL, retenção dos bytes anteriores se a compensação falhar, bloqueio das intenções antigas e recibo mínimo reutilizado na etapa seguinte.
- `e0b337c` — `fix(sessions): complete P-A CAS, queued saves and stable recovery`: servidor/cliente atualizados juntos para o contrato P-A, fila, recuperação, integração do App e regressões.

Árvore rastreada limpa ao encerrar. `.test-home/` continua não rastreado: já estava presente antes desta execução e não foi usado, removido ou incluído em commit. Identidade técnica dos commits: `Codex <codex@local.invalid>`, aplicada por comando porque o Git não possuía identidade configurada; nenhuma configuração global alterada. Sem push, merge ou rebase.

## Causas corrigidas e desenho final

| Bloqueio do parecer | Correção entregue |
|---|---|
| R1: perda de `agir_event` | Save voltou ao writer existente com mensagens projetadas e eventos confirmados; o teste conserva evento/ID/ordem. |
| R2: base zero na hidratação | A primeira hidratação registra a revisão confirmada. Atualizar a lista não autoriza trocar a base de edições locais pendentes. Troca de workspace reconhecida pelo servidor também atualiza a base local. |
| R3: PUT-criação, contador e ACK | POST com chave de criação; PUT só para identidade existente; revisão incrementada pelo servidor; 400/404/409 distintos; recibo mínimo e replay vinculado à identidade, base e digest. UUID para novas identidades; adapter exato para IDs legados existentes, sem criar aliases sanitizados. |
| R4: ausência de fila/dirty | Serviço de sessões tem uma operação em curso e próximo snapshot coalescido por identidade. ACK atualiza a base da operação confirmada; edições posteriores continuam dirty. Sessão intacta não é reenviada, e pagehide usa a mesma fila. |
| R5: falha temporária exigia cópia | Avisos e ações diferentes: **Tentar novamente**, **Recarregar versão salva** com confirmação e **Salvar uma cópia separada**. Resultado incerto é consultado por ID antes de repetir a mesma tentativa lógica. |
| R6: mapa órfão no App | Cópia confirmada é inserida por helper que preserva a origem e as demais sessões; lookup da origem pode substituí-la somente se não houve edição concorrente. Seleção/mapas permanecem consistentes. |
| R7: duplicação/ACK oculto | Identidade da cópia e chave de criação são preservadas no mecanismo de backup existente. Consulta da identidade reconhece cópia confirmada, inclusive após F5; conteúdo remoto divergente não é atualizado com snapshot velho. ACK fica visível antes de consultar a origem/limpar backup. |
| R8/R9: P-B antecipada e migração destrutiva | Removida a produção de novas intenções e o DROP da tabela. Intenções existentes são preservadas e bloqueiam uso da sessão na fronteira compartilhada de leitura do catálogo. Não há reconciliação automática ou interpretação de plano P-B nesta fatia. |
| R10: reset perigoso | Reset fecha a conexão; não apaga banco/WAL/SHM. O teste HTTP cria seus próprios perfis e caminhos sintéticos. |

Reaproveitados SQLite/JSONL, transação de catálogo/proveniência, fila de servidor, projeção P30, writer, serviços de sessões e aviso existentes. Não há segundo catálogo, banco, runtime ou interface. `session_persistence_receipts` contém somente último ACK/digest e identificação mínima da criação, sem corpos de mensagens, e é finalizado na mesma transação de catálogo/origens. Nenhum `user_version` global foi alterado.

O writer prepara a versão anterior em temporário próprio para compensar uma falha SQL **com o processo vivo**, sob a mesma coordenação de arquivo. Se a compensação também falhar, conserva os artefatos e bloqueia novas operações daquela publicação em processo. Limpeza de temporário após commit é independente do ACK. Isso não implementa retomada automática de crash entre os arquivos e o banco: esse trabalho continua reservado à P-B.

Também corrigidos dois problemas revelados pelos ensaios: escrita da preferência de seleção não pode derrubar a recuperação quando `localStorage` falha; limpeza de issue inexistente não pode disparar renderizações desnecessárias e interferir em ações da conversa. A diferença nominal no teste de copiar código foi reproduzida nas duas bases, corrigida no hook e revalidada, sem enfraquecer sua asserção.

## Evidências de execução

Todos os ensaios usaram **Node 26.13.0**, perfis externos descartáveis, dados sintéticos, configuração/home/TEMP desviados e provedores sem credenciais reais. Não foram feitas requisições ao aplicativo pessoal 5174. Os servidores próprios de prova/homologação foram encerrados ao final; perfis/evidências foram conservados.

| Verificação | Resultado |
|---|---|
| Testes específicos P-A na suíte consolidada | **54/54**: servidor 19, writer 12, cliente 9, aviso/recuperação 12, restauração 2. |
| Dois testes de servidor anteriormente falhos | Ambos passam. Concorrência usa criação confirmada seguida de CAS na mesma base; não exige vencer o maior contador local. A injeção de publicação volta a atuar no writer usado; há testes adicionais de falha real de filesystem e SQL. |
| Suíte ampla atual | **1.686 passam / 49 falham / 31 ignorados**, 1.766 testes. |
| Suíte ampla do HEAD anterior, checkout isolado | **1.666 passam / mesmas 49 falham / 31 ignorados**, 1.746 testes. Comparação nominal: **nenhuma falha nova ou resolvida**; 20 regressões adicionadas e aprovadas. |
| Typecheck `tsc -b --force` | **Passou**, inclusive após consolidação dos tipos dos testes. |
| Compilação de backend `server/tsconfig.server.json` | **Passou**, emitida fora do produto. |
| Build frontend Vite | **Passou**, emitido fora do produto; aviso de chunks grandes permanece. |
| Lint dos 20 arquivos da entrega contra os correspondentes do HEAD | **Nenhum diagnóstico novo**. 33 diagnósticos atuais versus 35 da base; dois removidos. O lint geral não é anunciado como verde. |
| Navegador real Chrome/Playwright | **4/4 cenários aprovados**, sem exceções de página: ACK perdido + F5 + cópia única; ACK visível com falha de origem/quota; 500 + retry na mesma chave + F5 sem reenvio; lista indisponível + conteúdo local preservado + retomada. |
| Reinício de processo após ACK | **Passou**: processo diferente, duas conversas/recibos idênticos e replay de criação reconhecido. Não houve interrupção entre rename e SQL. |
| Launcher de homologação Windows | **Executado**: servidor isolado e duas conversas sintéticas preparados com sucesso. |

Logs e resultados estruturados: [suíte consolidada](regressao-consolidada.log), [comparação nominal](comparacao-consolidada.json), [base](regressao-base-final.log), [tipos](typecheck-entrega.log), [backend](typecheck-server.log), [build](build.log), [lint comparativo](lint-comparacao-final.json), [navegador](browser-resultados.json), [reinício](reinicio-resultado.json), [encerramento dos servidores](servidores-encerrados.json). As tentativas intermediárias foram mantidas como histórico e não substituem esses resultados finais.

As 49 falhas amplas são preexistentes **nesta comparação reproduzida no Windows**, não apenas por declaração de relatório antigo. Incluem premissas POSIX/shell/symlink, casos de caminhos/URIs e contratos visuais fora da P-A. O inventário nominal está no JSON comparativo. Nenhum desses testes foi removido, ignorado adicionalmente ou ajustado para mascarar falha. As 54 verificações do perímetro P-A passam.

## Ambiente nativo e reprodução

O `better-sqlite3` existente no produto tinha ABI 137 (Node 24), enquanto o runtime oficial requer ABI 147. Um rebuild local reproduziu `EBUSY/EPERM`: o binário estava carregado pelo aplicativo aberto. Nenhum processo pessoal foi encerrado para substituí-lo. A mesma versão **12.11.1** foi preparada fora do repositório com o npm **11.20.0** e Node **26.13.0** do projeto; a carga em memória passou com ABI 147. O PTY também importou no runtime oficial.

Vitest usa configuração de prova com a dependência isolada; o servidor integrado usa preload restrito ao processo de prova. Código fonte, formato do banco e versão da dependência são os do produto. Isso resolve a execução reproduzível dos testes no runtime suportado sem instalar globalmente ou trocar bibliotecas de um processo aberto. Não se certifica o processo pessoal antigo como Node 26: para trocar sua instalação depois da homologação será necessário encerrá-lo e usar o inicializador oficial. A P-A é homologável agora pelo launcher sintético fornecido.

Reprodução a partir desta pasta:

```powershell
# Só se a dependência isolada precisar ser preparada novamente:
& './preparar-native.ps1'
# Todos os testes, com perfil novo e comparação disponível em JSON:
& './testar.ps1' -Name nova-regressao
# Só o perímetro P-A:
& './testar.ps1' -Name pa -Filters @('src/server/session-persistence/index.test.ts','src/server/session-persistence/transcripts.test.ts','src/services/sessions')
```

O checkout de base foi mantido em `base-6753cb6/`, detached, para inspeção; contém junctions para dependências/runtime existentes. Não usar remoção recursiva indiscriminada dessas junctions. Não foi feita instalação/inicialização de framework externo no repositório principal.

## Homologação, riscos e parada

Siga o [roteiro manual Windows](ROTEIRO_HOMOLOGACAO_WINDOWS.md), usando [homologar-pa.ps1](homologar-pa.ps1). O perfil é novo a cada execução, com duas conversas sintéticas. Backend/frontend precisam ser usados juntos nesta entrega; abas antigas podem usar o contrato anterior.

Limites mantidos: crash entre JSONL e SQLite, retomada/diagnóstico parcial por item e interpretação de intenção antiga são P-B; tombstone durável, cancelamento de run e limpeza retomável de exclusão são P-C. P-A recusa PUT inexistente e conserva a barreira local após exclusão neste cliente, mas isso não equivale a resolver toda exclusão entre abas/processos. Falha extrema de compensação exige preservar os arquivos e revisão antes de reiniciar; não há promessa de recuperação automática desse estado.

Nenhuma operação de migração/recuperação foi executada no banco pessoal. Este resultado não declara resolvido o incidente pessoal sem sua validação. M1–M8/MC1 seguem com homologação própria pendente.

**Próximo gate: homologação humana da P-A. Parar aqui; não iniciar P-B/P-C, alterar canônicos ou publicar commits.**
