export class PersistenceProblem extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string, public readonly correlationId?: string) { super(message) }
}
