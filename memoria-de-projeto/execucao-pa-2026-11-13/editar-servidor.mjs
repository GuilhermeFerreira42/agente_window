import fs from 'node:fs';
const root='C:/Users/Usuario/Desktop/arena/agente_window/platform/apps/workbench-v2/src/';
const read=p=>fs.readFileSync(root+p,'utf8').replaceAll('\r\n','\n');
const write=(p,s)=>fs.writeFileSync(root+p,s);
let s=read('server/session-persistence/database.ts');
s=s.slice(0,s.indexOf('\nexport interface SessionWriteIntent'))+`\n/** Close the connection; disposing a synthetic profile is the test owner's job. */
export function resetDatabase(): void {
  database?.close()
  database = undefined
}
`;
const a=s.indexOf('    CREATE TABLE IF NOT EXISTS session_write_intents (');
s=s.slice(0,a)+s.slice(s.indexOf('  `)',a));
const b=s.indexOf('  // Migration: drop and recreate session_write_intents');
s=s.slice(0,b)+s.slice(s.indexOf('  database.exec(`',b));
write('server/session-persistence/database.ts',s);
s=read('server/session-persistence/index.ts');
s=s.replace("import { mkdir, rename, writeFile } from 'node:fs/promises'\n",'');
s=s.replace(', deleteWriteIntent, getWriteIntent, upsertWriteIntent, updateWriteIntentState, type SessionWriteIntent',', getDatabase');
s=s.replace("import { sanitizePath, resolveProjectDir } from './paths'","import { sanitizePath } from './paths'");
s=s.replace('writeTranscript, transcriptPath,','writeTranscript,');
s="import { PersistenceProblem, assertNoPendingPublication, receipt, confirmMutation, mutationOwner } from './sessionMutations'\n"+s;
const start=s.indexOf('async function saveSession('),end=s.indexOf('\n/**',start);
s=s.slice(0,start)+`async function saveSession(input: PersistedSessionPayload & { expectedRevision?: number; mutationId?: string; creationId?: string }, create: boolean): Promise<{ session: Session; mutationId: string; revision: number }> {
  const raw = input.session
  if (!raw || typeof raw.id !== 'string' || !/^[a-zA-Z0-9_-]{1,180}$/.test(raw.id)
    || !Array.isArray(raw.chats) || !raw.chats.length || typeof raw.mainChatId !== 'string'
    || !raw.chats.some(c => c.id === raw.mainChatId) || new Set(raw.chats.map(c => c.id)).size !== raw.chats.length
    || raw.chats.some(c => typeof c.id !== 'string' || !c.id || !Array.isArray(c.messages)
      || c.messages.some(m => !m || typeof m.id !== 'string' || !['user', 'assistant'].includes(m.role) || typeof m.content !== 'string'))
    || typeof raw.workspacePath !== 'string' || typeof raw.title !== 'string') {
    throw new PersistenceProblem(400, 'invalid_session', 'A conversa enviada é inválida.')
  }
  const expectedRevision = input.expectedRevision
  const mutationId = create ? input.creationId : input.mutationId
  if (typeof mutationId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(mutationId)
    || (!create && !validPersistenceRevision(expectedRevision))) {
    throw new PersistenceProblem(400, 'invalid_session_mutation', 'Informe a identidade da tentativa e a revisão de base válidas.')
  }
  let session = projetarSessaoPersistida(raw)
  // Ignore browser counters. The request digest proves identity of a retried operation.
  const digest = createHash('sha256').update(JSON.stringify({ ...session, persistenceRevision: undefined })).digest('hex')
  return withSessionPersistenceQueue(session.id, async () => {
    assertNoPendingPublication(session.id)
    const existing = getSessionRecord(session.id)
    const existingSession = existing ? JSON.parse(existing.sessionJson) as Session : undefined
    const storedRevision = existingSession?.persistenceRevision ?? 0
    const ack = receipt(session.id)
    if (mutationOwner(mutationId) && mutationOwner(mutationId) !== session.id) throw new PersistenceProblem(409, 'mutation_identity_conflict', 'A tentativa pertence a outra conversa.')
    if (create && ack?.creationId === mutationId) {
      if (ack.creationDigest !== digest) throw new PersistenceProblem(409, 'mutation_payload_conflict', 'Esta tentativa já confirmou outro conteúdo.')
      const revision = ack.creationRevision!
      return { session: { ...session, persistenceRevision: revision }, revision, mutationId }
    }
    if (!create && ack?.mutationId === mutationId) {
      if (ack.digest !== digest) throw new PersistenceProblem(409, 'mutation_payload_conflict', 'Esta tentativa já confirmou outro conteúdo.')
      return { session: { ...session, persistenceRevision: ack.revision }, revision: ack.revision, mutationId }
    }
    if (create && existing) throw new PersistenceProblem(409, 'session_exists', 'Já existe uma conversa com esta identidade.')
    if (!create && !existing) throw new PersistenceProblem(404, 'session_not_found', 'Esta conversa não existe. Preserve as edições e salve uma cópia se necessário.')
    if (!create && expectedRevision !== storedRevision) throw new PersistenceProblem(409, 'stale_session_snapshot', 'Uma versão diferente desta conversa está salva. Suas alterações locais foram preservadas.')
    // Existing identities retain their server-owned location. Workspace changes use their own route.
    if (existingSession) session = { ...session, slug: existing!.slug, workspacePath: existing!.workspacePath,
      worktreePath: existing!.worktreePath, branch: existingSession.branch }
    const revision = storedRevision + 1
    if (!Number.isSafeInteger(revision)) throw new PersistenceProblem(409, 'session_revision_exhausted', 'A revisão desta conversa atingiu o limite.')
    const slug = existing?.slug ?? session.slug ?? sanitizePath(session.workspacePath)
    const now = Date.now(), chatIds = new Set(session.chats.map(c => c.id))
    const anteriores = existing ? await readTranscript(existing.slug, session.id) : []
    if (existing && existing.messageCount > 0 && !anteriores.length) throw new PersistenceProblem(503, 'transcript_missing', 'O histórico desta conversa não está disponível. Os dados foram preservados.')
    const entries = transcriptEntries(session, anteriores)
    const eventos = anteriores.filter(entry => entry.type === 'agir_event' && chatIds.has(entry.chatId))
    const pasta = validateWorkspacePath(session.worktreePath || session.workspacePath)
    const planos = prepararOrigens(session, existingSession, anteriores, pasta.valid && pasta.exists && pasta.isDir ? pasta.realpath : null)
    const committed = { ...session, slug, persistenceRevision: revision }
    const metadata = { ...committed, worktreePath: session.worktreePath ?? null, chats: session.chats.map(c => ({ ...c, messages: [] })) }
    // Existing atomic writer also rolls back a live catalog failure. Crash recovery remains P-B.
    await writeTranscript(slug, session.id, [...entries, ...eventos], {
      expectedEntries: anteriores,
      commit: () => getDatabase().transaction(() => {
        publicarCatalogoComOrigens({ id: session.id, slug, title: session.title, workspacePath: session.workspacePath,
          worktreePath: metadata.worktreePath, messageCount: entries.length, createdAt: existing?.createdAt ?? session.createdSeq ?? now,
          updatedAt: now, sessionJson: JSON.stringify(metadata) }, planos, entries)
        confirmMutation({ sessionId: session.id, mutationId, revision, digest, creationId: create ? mutationId : null,
          creationDigest: create ? digest : null, creationRevision: create ? revision : null })
        if (existingSession?.chats.some(c => !chatIds.has(c.id))) removerCheckpointsDeChatsAusentes(session.id, [...chatIds])
      })(),
    })
    return { session: committed, revision, mutationId }
  })
}
`+s.slice(end);
const routeStart=s.indexOf("  if (url.pathname === API_PREFIX && request.method === 'POST')");
const routeEnd=s.indexOf("  const match = url.pathname.match",routeStart);
s=s.slice(0,routeStart)+`  if (url.pathname === API_PREFIX && (request.method === 'POST' || request.method === 'PUT')) {
    const input = await readJson<PersistedSessionPayload>(request)
    const result = await saveSession(input, request.method === 'POST')
    sendJson(response, request.method === 'POST' ? 201 : 200, { ok: true, sessionId: result.session.id,
      mutationId: result.mutationId, revision: result.revision, persistenceRevision: result.revision, session: result.session })
    return true
  }

  const byId = url.pathname.match(/^\\/api\\/sessions\\/([^/]+)$/)
  if (byId && request.method === 'GET') {
    const id = decodeURIComponent(byId[1])
    const result = await withSessionPersistenceQueue(id, async () => {
      assertNoPendingPublication(id)
      const record = getSessionRecord(id)
      if (!record) return undefined
      const entries = await readTranscript(record.slug, id)
      if (record.messageCount > 0 && !entries.length) throw new PersistenceProblem(503, 'transcript_missing', 'O histórico desta conversa não está disponível.')
      return { session: sanarStatusAposF5(restoreMessages(JSON.parse(record.sessionJson), entries)), ack: receipt(id) }
    })
    if (!result) sendJson(response, 404, { code: 'session_not_found', message: 'A conversa não existe.' })
    else sendJson(response, 200, result)
    return true
  }

`+s.slice(routeEnd);
s=s.replace('    const current = getSessionRecord(record.id)\n','    assertNoPendingPublication(record.id)\n    const current = getSessionRecord(record.id)\n');
s=s.replace("sendJson(response, error instanceof SnapshotGrandeError ? 413", "sendJson(response, error instanceof PersistenceProblem ? error.status : error instanceof SnapshotGrandeError ? 413");
s=s.replace("code: error instanceof SnapshotGrandeError ?", "code: error instanceof PersistenceProblem ? error.code : error instanceof SnapshotGrandeError ?");
s=s.replace("message: error instanceof SnapshotGrandeError ?", "message: error instanceof PersistenceProblem ? error.message : error instanceof SnapshotGrandeError ?");
write('server/session-persistence/index.ts',s);
