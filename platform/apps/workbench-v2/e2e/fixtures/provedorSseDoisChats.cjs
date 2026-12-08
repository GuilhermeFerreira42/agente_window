// Fixture E2E descartável — provedor SSE openai-compat com respostas CONTROLÁVEIS.
// Usada pelos cenários de produção (spawn separado do server.mjs):
//   node e2e/fixtures/provedorSseDoisChats.cjs <porta>
// Protocolo mínimo: POST /v1/chat/completions -> stream de 10 pedaços SSE,
// 450 ms entre pedaços, conteudo "Resposta lenta <ALFA|BETA> pedaco N ".
// Responde 401 sem cabeçalho Authorization Bearer; /healthz -> 200.
// NÃO é produto; nenhum dado real; sai de processo ao matar o pai.
const http = require('node:http')
const fs = require('node:fs')
const LOG = process.env.STUB_LOG
const log = (...a) => { if (LOG) try { fs.appendFileSync(LOG, a.join(' ') + '\n') } catch {} }
const port = Number(process.argv[2])
if (!Number.isInteger(port) || port <= 0) { console.error('porta inválida'); process.exit(2) }
const CHUNKS = 10, DELAY_MS = 450, MARKER = /ALFA|BETA/
const server = http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/healthz') { res.writeHead(200, { 'content-type': 'text/plain' }); res.end('ok'); return }
  log('REQ', req.method, req.url)
  if (req.method === 'POST' && req.url === '/v1/chat/completions') {
    const auth = req.headers.authorization || ''
    let body = ''
    req.on('data', (c) => { body += c })
    req.on('end', () => { log('BODY', body)

      if (!auth.startsWith('Bearer ')) { res.writeHead(401, { 'content-type': 'application/json' }); res.end(JSON.stringify({ error: 'sem credencial' })); return }
      let marco = null
      try {
        const parsed = JSON.parse(body)
        const texto = (parsed.messages || []).map((m) => (typeof m.content === 'string' ? m.content : JSON.stringify(m.content))).join(' ')
        const match = texto.match(MARKER)
        marco = match ? match[0] : 'CHAT'
      } catch { marco = 'CHAT' }
      res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-cache', connection: 'keep-alive' })
      res.write(`data: ${JSON.stringify({ choices: [{ delta: { role: 'assistant', content: '' } }] })}\n\n`)
      let i = 0
      const tick = () => {
        i += 1
        const payload = { choices: [{ delta: { content: `Resposta lenta ${marco} pedaco ${i} ` }, ...(i === CHUNKS ? { finish_reason: 'stop' } : {}) }] }
        res.write(`data: ${JSON.stringify(payload)}\n\n`)
        if (i < CHUNKS) { timer = setTimeout(tick, DELAY_MS) } else { res.write('data: [DONE]\n\n'); res.end() }
      }
      let timer = setTimeout(tick, DELAY_MS)
      res.on('close', () => clearTimeout(timer))
      return
    })
    return
  }
  res.writeHead(404, { 'content-type': 'application/json' }); res.end(JSON.stringify({ error: 'rota desconhecida' }))
})
server.listen(port, '127.0.0.1')
