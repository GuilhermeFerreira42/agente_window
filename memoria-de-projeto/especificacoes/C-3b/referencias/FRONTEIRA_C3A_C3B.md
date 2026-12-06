# Contratos compartilhados com C-3b e fases futuras

Este arquivo alinha dependências; **não é pacote de execução C-3b**. Não implementar C-3b antecipadamente para concluir C-3a.

| C-3a entrega | C-3b detalha depois | MM-I/MM-O depois |
|---|---|---|
| Upload bytes de qualquer formato, privado/projeto, safe metadata, ownership/lifecycle/recovery | Partes/eventos de saída, artefatos gerados gerenciados, apresentação passiva imagem/áudio/vídeo/arquivo, Abrir/Salvar e persistência | Codecs/limites efetivos por API/modelo e entrada/saída multimodal de provedores. |
| Artefato MM-0 pronto com bytes/hash e ID escopado | Mesmo contrato/porta, origem modelo/run/parte e diretório gerenciado `getAppDir()/artifacts/...`, inclusive em workspace | Capacidade comprovada, sem inferir suporte pela modalidade ou branding. |
| Receber e baixar upload para verificar bytes; chips seguros, sem preview ativo | Players/preview passivo, codec ausente com download, retenção e proteção SSRF/URL | URL externa só por adapter controlado, política e materialização segura; nenhum fetch arbitrário nesta C-3a. |
| Mesmo SQLite/ownership/protocolo, sem rawpath no DTO | Reaproveitar serviços; novos produtores de artefatos, não segundo store | Publicar parte final de modelo sem exigir texto não vazio; normalização progressiva. |

C-3a deixa a porta suficientemente neutra para `origem:modelo` e `papelArmazenamento:gerado-gerenciado`, mas não habilita esses produtores. Cópia do usuário explicitamente salva no projeto pertence ao usuário e sobrevive à exclusão; artefato gerenciado exclusivo segue lifecycle. U-1 não precisa ser implementada para fornecer política técnica validada local desta entrega.

Após homologar C-3a, revisar código/decisões medidos e preparar SPEC executável C-3b. Evitar congelar hoje codecs/players/integrações ainda não verificados. Ordem geral permanece a aprovada, sem declarar funcionalidades existentes porque constam do planejamento.
