import { createServer } from 'node:http';
import { PORT } from './config.mjs';
import { handleRequest } from './app.mjs';
import { ensureLanyard, stopLanyard } from './services/lanyard.mjs';

const dev = process.argv.includes('--dev');
const server = createServer(handleRequest);
let frontend;

for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, async () => {
  stopLanyard();
  setTimeout(() => process.exit(0), 5000).unref();
  await Promise.all([new Promise(resolve => server.close(resolve)), frontend?.close()]);
  process.exit(0);
});

server.listen(PORT, dev ? '127.0.0.1' : '0.0.0.0', () => {
  ensureLanyard();
  console.log(`Portfolio listening on port ${PORT}`);
});
if (dev) {
  const { createServer: createViteServer } = await import('vite');
  frontend = await createViteServer({ server: { host: '127.0.0.1' } });
  await frontend.listen();
  frontend.printUrls();
}
