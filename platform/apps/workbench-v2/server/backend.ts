// Entrada única do backend: usa os mesmos plugins e o mesmo SQLite do Vite.
export { sessionPersistencePlugin } from '../src/server/session-persistence'
export { explorerContextualPlugin } from '../src/server/session-persistence/explorerContextual'
export { getAppDir, getDataDirOrigin, setDataDirOverride } from '../src/server/session-persistence/paths'
export { getDatabase } from '../src/server/session-persistence/database'
