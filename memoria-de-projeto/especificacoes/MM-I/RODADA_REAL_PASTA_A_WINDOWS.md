# MM-I — rodada real de validação com os arquivos da pasta A

## Objetivo e ambiente

A rodada deve produzir evidência do fluxo atual do Agente Window no Windows e um relatório que sustente o aceite humano. O checkout de referência é `C:/Users/Usuario/Desktop/arena/agente_window`, na branch `0f2e5de2-agente-window`, publicada no checkpoint `9a35243`. Essa revisão tem o mesmo conteúdo de `5f6885a`, que passou no build de referência. A execução deve preservar alterações locais e seguir o [roteiro canônico](../../../agente_window/docs/VALIDACAO_MM-I_WINDOWS.md).

O Nemotron da porta 4000 conduz a rodada e serve de controle textual. A rota de análise real é `meu-pool-4001`, selecionada explicitamente no modo Agente. O destino deve aparecer nos recibos. A rodada usa servidor de produção e perfil de teste separado. A porta 5226 pertence ao aplicativo de teste na suíte de vídeo. O simulador escolhe sua própria porta dinamicamente.

## Arquivos autorizados para a rodada real

Os quatro arquivos já existentes em `C:/Users/Usuario/Desktop/a` são as fontes autorizadas para análise na rota configurada de teste. São um JPEG, um PNG, um MP3 e um MP4 de cerca de 122 MiB. A rodada por caminho usa os arquivos existentes. Para anexos, mutações, exclusão, isolamento e reinício de servidor, a rodada usa cópias ou fixtures em perfil e diretório descartáveis. Os originais permanecem no lugar. Nenhuma mídia ou chave entra no Git. A pasta inteira fica fora de qualquer publicação.

## Matriz e critérios de aceite

| Cenário | Evidência necessária |
| --- | --- |
| JPEG e PNG por caminho | O modelo descreve um detalhe visível em cada imagem e o cartão comprova a leitura. O arquivo já presente no Explorer funciona sem upload. |
| MP3 por caminho e por anexo | O resultado identifica uma frase ou informação que só está na gravação. Uma referência obtida por audição ou transcrição local independente permite comparar a resposta. O relatório distingue áudio nativo de texto transcrito e identifica a rota efetiva. |
| MP4 por caminho em 12:13 | O cartão mostra inspeção direcionada e o PTS efetivamente lido perto de 733 s. A resposta descreve detalhes do apresentador que estejam no quadro desse instante. A comparação usa evidência do mesmo trecho. |
| Segundo turno, F5 e reinício | O pedido faz referência ao mesmo vídeo sem repetir o caminho. Depois de F5 e em rodada separada depois de reiniciar o servidor de teste, aparece uma nova leitura e um novo recibo. O histórico por si só não vale como prova de nova inspeção. |
| MP4 sem informar horário | O agente localiza um trecho útil e o inspeciona quando o panorama for insuficiente. Se não localizar evidência suficiente, comunica a limitação. O relatório distingue panorama de inspeção direcionada. |
| Permitir tudo no primeiro envio | Numa sessão nova, a seleção na tela inicial é comparada com a permissão efetiva que a primeira tarefa recebeu do servidor. Uma leitura de mídia autorizada dentro da pasta deve seguir a política da opção selecionada. Uma segunda sessão em Manual verifica recusa explícita, expiração e mudança de contexto separadamente. |
| Rota textual da porta 4000 | Mídia incompatível permanece guardada e o turno informa o bloqueio uma vez. O teste detecta repetição de chamadas equivalentes e tentativas de conversão pelo terminal após a falha de capacidade. |
| Demais regressões do roteiro | PDF, WAV, ZIP, isolamento, download e Lixeira usam os descartáveis do roteiro. Registros ou exclusões reais ficam fora dessa rodada. |

## Evidência a entregar

Cada cenário deve registrar revisão, arquivo de referência, destino, ação observada, resultado esperado, resultado efetivo e condição de passou, falhou ou bloqueado. Falha do E2E exige cenário, mensagem de erro e diagnóstico reproduzível. Testes unitários, E2E com simulador, E2E com provedor real e observações manuais são evidências distintas. Uma falha em um cenário não encerra as outras verificações.

A rodada é de validação. Defeitos no produto ficam acompanhados de reprodução e evidência. O relatório e a memória do projeto registram o resultado, a homologação fica com o proprietário e a MM-O aguarda autorização.

## Regra de encerramento da MM-I

Esta é a rodada definitiva para o escopo atual da MM-I. A recomendação de aceite exige evidência de sucesso em todos os cenários obrigatórios da matriz e do roteiro canônico, no mesmo checkpoint entregue. Cenário obrigatório com falha, execução bloqueada, teste pulado ou resultado inconclusivo mantém a fatia aberta. Para a rota multimodal real, testes unitários e provas do simulador complementam a evidência de produção. Correções feitas depois da rodada exigem revalidação dos cenários afetados antes do aceite. Após a aprovação do proprietário com a matriz completa, a MM-I se encerra.
