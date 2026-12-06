# 04 — Matriz de aceite e testes adversariais

Cada ID abaixo exige teste ou evidência indicada; a entrega relacionará ID → arquivo/teste → resultado. Contagem total não substitui essa matriz. Fixtures são sintéticas, determinísticas e sem inferência/rede/dados do proprietário. Testes não devem apenas espelhar o código: verificar propriedades, negativos e integração de contratos.

| Teste | Requisito | Cenário e resultado obrigatório |
|---|---|---|
| MM0-T01 | R01/R08 | Importar barrel de domínio sem React/Node/SDK/fs/rede nem efeitos ao carregar; teste de fronteira verifica imports e bundle/typecheck continuam válidos |
| MM0-T02 | R02 | Texto legado Unicode, linhas vazias, CRLF, espaços extremos e string vazia: adaptar e voltar produz exatamente content original |
| MM0-T03 | R02/R09 | Duas chamadas com mesma entrada dão IDs/partes iguais; original congelado não é mutado; IDs diferentes não colidem por truncamento/normalização |
| MM0-T04 | R02 | Ordem texto→artefato→texto preservada; repetir partId na mensagem é erro; IDs iguais em mensagens diferentes não são confundidos |
| MM0-T05 | R02/R07 | Parte só de artefato é um envelope neutro válido. Tentar convertê-la em texto retorna erro explícito; nunca vazio, nome de arquivo ou String(objeto) |
| MM0-T06 | R07 | Versão futura, parte desconhecida e campo extra no payload de escrita retornam diagnóstico; não gravam nem retornam sucesso descartando conteúdo |
| MM0-T07 | R03/R04 | Pronto com tamanho/hash válidos passa; falta de bytes ou SHA falha no runtime **e no typecheck**. Valores negativos, fracionários, infinito/NaN, SHA inválido são recusados |
| MM0-T08 | R03 | Artefato em recebimento pode não ter tamanho/hash final; isso não muda para pronto. Arquivo desconhecido e MIME declarado contraditório não autorizam executar/interpretar |
| MM0-T09 | R03 | Campos url/path/apiKey/headers/base64/bytes binários não entram no DTO persistível. IDs de outro chat são somente dados: validador estrutural não deve declarar autorização de leitura |
| MM0-T10 | R05/R06 | Perfil ausente e perfil com evidência desconhecida não permitem modalidade; resultado tem motivo explícito |
| MM0-T11 | R05 | Evidência positiva remota + codec ausente/incompatível = indisponível; documentação do provedor não habilita parser inexistente |
| MM0-T12 | R05 | Suporte de entrada não habilita saída; conversa/gerar-imagem, URI/base64 e protocolos/API diferentes não são intercambiáveis |
| MM0-T13 | R06 | Mudar separadamente providerId, case do modelId, endpointIdentity, API/config/adapter revision invalida evidência antiga. Não ajustar identificador para caber em catálogo |
| MM0-T14 | R06 | Declaração manual isolada permanece não confirmada; não sobrepõe evidência negativa nem fabrica codec |
| MM0-T15 | R05/R06 | Positivo atual verificável + codec exato + limites conhecidos satisfeitos = disponível; prova positiva evita implementação que nega tudo para passar negativos |
| MM0-T16 | R05 | Tamanho/medida exatamente no limite passa; acima falha; desconhecido relevante não vira infinito; zero, NaN e unidade indevida tratados conforme 02 |
| MM0-T17 | R06 | Pool com dois destinos positivos admite só interseção; teto 10 e 20 resulta 10; não usa máximo |
| MM0-T18 | R06 | Pool com destino negativo, ausente/desconhecido, lista incompleta ou revisão antiga não fica disponível |
| MM0-T19 | R06 | Reordenar o mesmo conjunto de destinos não muda identidade; trocar um destino muda. Nome/alias de modelo não determina suporte |
| MM0-T20 | R08 | Fixtures importam tipos pelas portas públicas de Provedores/Conversa/Agir; um mesmo tipo/shape, sem cópias divergentes ou imports internos |
| MM0-T21 | R09 | Mensagem textual/adaptação volta pela projeção atual sem alterar conteúdo/anexos/flags/eventos existentes. JSONL/checkpoint/recovery anteriores continuam verdes |
| MM0-T22 | R09/R10 | Fluxo real `/api/agir` de texto puro, seleção exata e Chat sem workspace/tools mantidos; não aceitar teste só do decoder `/api/chat` como cobertura da tela |
| MM0-T23 | R09/R10 | UI/landing atuais continuam funcionando; metadata desconhecida não exibe mídia disponível nem novos botões funcionais fictícios. Sem ledger/endpoints/providers novos |
| MM0-T24 | R11 | Mesmo conjunto de testes novos roda Windows/Linux com IDs e resultados nominais; sem `/tmp` hardcoded, SIGSTOP, regex de path bruto ou busca em JSON não decodificado |
| MM0-T25 | R11/R12 | Baseline ampla no mesmo ambiente tem nomes/status comparáveis; nenhum fail novo fica escondido por skip, bypass, mudança de assertion ou fixture permissiva |
| MM0-T26 | R12 | Entrega distingue implementado, especificado e futuro; documentação não atribui aceite humano nem informa mídia funcionando por possuir tipos |

## Falhas que reprovam a entrega

- Algum requisito obrigatório sem evidência; teste não coletado ou ID substituído por comentário.
- Alteração do caminho real sob VITEST para passar, mock que aceita qualquer rota, teste novo disabled sem justificativa aceita, ou assert removido para esconder falha.
- Aceitar metadata externa/manualmente declarada como garantia de codec; permitir mídia por nome/marca.
- Acrescentar parts ao snapshot ativo e deixá-lo cair na projeção; reescrever históricos/dados pessoais para migrar só contratos.
- Novos stores/bancos/processos, chamadas pagas, conversão implícita, acesso de Chat a workspace ou crescimento de responsabilidades no App.
- Afirmar Windows validado por execução Linux ou inferir ausência de regressão comparando apenas números de rodadas diferentes.

## Autoauditoria exigida antes da entrega

A Arena deve revisar o diff como se não tivesse escrito a implementação. Tentar explicitamente: mídia sem texto; troca de endpoint mantendo mesmo modelId; pool parcialmente conhecido; objeto de versão futura; SHA pronto ausente; contenção de byte limite; campo secreto extra; mensagem congelada com CRLF; import público que inadvertidamente carregue servidor. Para bugs encontrados, capturar caso vermelho antes e verde depois. Não produzir vermelho artificial por helper inexistente e chamá-lo de reprodução do defeito do produto.

Para comportamento novo especificado, ausência anterior da API não é “bug legado”: usar testes de contrato novos, deixando claro que especificam a nova capacidade. Baseline negativa é prova de regressão somente se o cenário era suportado ou reproduz um defeito real. Não exigir múltiplas suítes redundantes depois que os gates passam sem alteração adicional.