const original = require.resolve('C:/Users/Usuario/Desktop/arena/agente_window/platform/node_modules/better-sqlite3');
const isolated = require('./native/node_modules/better-sqlite3');
require.cache[original] = { id: original, filename: original, loaded: true, exports: isolated };
