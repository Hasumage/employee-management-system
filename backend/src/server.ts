import { app } from './app.js';
import { port } from './config.js';
import { db } from './db.js';
const server = app.listen(port);
server.once('listening', () => console.log('Портал запущен на порту ' + port));
function stop() {
  server.close(() => {
    void db.$disconnect().then(() => process.exit(0));
  });
}
process.once('SIGINT', stop);
process.once('SIGTERM', stop);
