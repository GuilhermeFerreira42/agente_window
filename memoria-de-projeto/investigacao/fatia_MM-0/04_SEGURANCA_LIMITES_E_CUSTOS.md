# 04 — Segurança, confiabilidade e custo

16/11/2026 · requisitos recomendados para a futura SPEC; nenhuma vulnerabilidade nova do produto foi testada ou explorada nesta auditoria.

## Download e origem

- Separar endpoint configurado de geração/polling do endereço externo de output. LiteLLM/Ollama/NIM locais podem ser alvos explicitamente autorizados; isso não libera URLs locais arbitrárias retornadas por modelo/provedor.
- Para output externo: protocolo/origem permitidos por adapter, URL sem credenciais embutidas, parse canônico e validação de A/AAAA na conexão; negar redes não públicas relevantes (IPv4/IPv6/mapped, link-local, metadata e formatos alternativos). Resolver e depois fazer fetch independente não fecha DNS rebinding.
- Bloquear redirects ou verificar cada salto, inclusive credenciais e destino efetivo. `polling_url` também precisa de validação; não concatenar/comandar URL livre. Cabeçalho de autenticação só no host/rota autorizado. URL assinada não é transcript ou log.
- Wildcards amplos de nuvem não provam que o recurso pertence ao provedor: subdomínios podem ser controlados por terceiros. Reusar política central de transporte seguro, com perfis de origem por endpoint; não criar downloader paralelo por modalidade.

Fundamento: [OWASP SSRF](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html). A restrição deve proteger a conexão real, sem impedir provedores locais expressamente configurados.

## Bytes, MIME e publicação

Contar bytes efetivos e overhead base64; não confiar em MIME, extensão ou Content-Length. Streaming/backpressure, limite por transferência, quota agregada/reservas atômicas e disco livre no volume real. Evitar buffers integrais ilimitados e dimensionar decoded bytes/frames/pixels/duração. Magic bytes são evidência parcial, não sanitização nem prova universal de formato. Arquivo desconhecido continua armazenável como inerte, conforme G2.

Valores 25/50/250 MiB, 60s e 10min do original eram propostas sem ensaio; não são limites aprovados. Definir limites medidos por adapter/operação, tempo total/ociosidade, orçamento de polling e erro de indisponibilidade. Esgotar observação não prova que o job remoto terminou ou foi cancelado.

UUID evita colisão, não substitui checagem de ownership/path. Validar raiz canônica, basename Windows (ADS, reservados, dots/spaces, separadores), junctions/links, volume e ausência de overwrite. Somente serviço compartilhado escolhe caminho físico. Guardar upload não permite executar/extrair nem modificar original.

## Apresentação e HTTP

Primeira entrega deve ser passiva: imagem confiável por superfície restrita, players sem autoplay e fallback de arquivo. SVG via img não executa script naquele contexto, mas isso não protege navegação direta, abertura em nova aba ou resposta HTML/SVG servida ativamente na origem do app. Disposition, MIME detectado, nosniff, políticas de resposta e rotas de download/preview precisam ser coerentes.

O iframe antigo com `allow-scripts allow-forms` e somente atributo `csp` foi retirado como receita segura: origem opaca não bloqueia toda comunicação de rede e o [atributo csp tem disponibilidade limitada](https://developer.mozilla.org/en-US/docs/Web/API/HTMLIFrameElement/csp). HTML/JS desconhecidos devem baixar como inertes na primeira entrega. Preview interativo futuro exige SPEC própria de sandbox e CSP de resposta, isolamento de origem, rede e mensagens; não habilitar scripts/forms por padrão.

Range pertence à mesma rota autorizada de artefatos: validar unidade, intervalos, tamanho vazio, limites e cancelamento; tratar prefixo/sufixo/intervalo aberto e 416 quando aplicável; ranges múltiplos podem ser ignorados com resposta completa ou implementados conforme contrato, não parseados parcialmente como um intervalo válido. HEAD, Content-Length/Content-Range e MIME devem concordar. O exemplo original com parseInt sem validação foi removido. Referência: [RFC 9110 §14](https://www.rfc-editor.org/rfc/rfc9110.html#section-14).

## Autorização e efeitos pagos

O servidor, não o cartão, governa geração/custo. Bind de consentimento a operação, alvo/configuração, parâmetros, quantidade e limite aceito; alteração invalida autorização. Decidir política explícita em Chat, Manual e Permitir tudo: o código atual não autoriza novas tools pagas automaticamente. Dar grant de filesystem não concede geração nem vice-versa. Exportar para projeto só por ação humana com destino validado; Chat privado não ganha workspace.

Preço pode ser desconhecido: mostrar essa condição e exigir decisão definida na SPEC, sem inventar orçamento ou custo zero. Estimativa não é cobrança final; registrar unidade/revisão/moeda e uso final se fornecido. Não fragmentar ou truncar TTS automaticamente; informar limite e obter escolha explícita, sem mudar conteúdo/custo silenciosamente.

## Cancelamento, retenção e restart

AbortController interrompe a conexão local. Não comprova cancelamento remoto nem evita cobrança. Registrar pedido local separado do estado remoto conhecido; consultar/cancelar remotamente somente se o adapter tiver contrato comprovado. Eliminar parciais próprios ou marcar limpeza pendente se IO falhar, sem prometer ausência absoluta de órfãos.

Reusar publicação/ACK/tombstone com coordenação explícita de artefatos. Resultado confirmado sobrevive offline; falha de download não deve regenerar output pago. Exclusão impede retomada tardia e preserva dados exportados/referências compartilhadas. Jobs e artefatos não persistem segredo ou URL assinada; credenciais são resolvidas/revalidadas no servidor.

Gates futuros: DNS/redirect/credential leakage; ID de outro chat; traversal/junction/ADS; mídia ativa por preview e navegação direta; quota concorrente/disco cheio; crash em cada fronteira; duplicação de evento/ACK; cancelamento remoto não suportado; sessão excluída durante polling/download/commit; offline após materialização. Usar fixtures e perfis isolados no Windows e Linux, sem inferência paga sem autorização.