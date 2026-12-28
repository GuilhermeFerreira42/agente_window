export class PersistenceProblem extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string, public readonly correlationId?: string,
    /** C-CHATS — revisão do tombstone quando a falha deixa uma exclusão de UM
     * chat PENDENTE: o cliente precisa dela para a retomada correta (a CAS da
     * retomada vale contra o tombstone, não contra o registro). */
    public readonly deletionRevision?: number) { super(message) }
}
