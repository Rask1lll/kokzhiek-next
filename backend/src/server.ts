import { createServer, type Server } from "node:http";
import { createApp } from "./app.js";
import { attachPresence, presence, startPings } from "./modules/presence/index.js";
import { config } from "./shared/config.js";
import { closeDb, connectDb } from "./shared/db/index.js";
import { seed } from "./shared/db/seed.js";

const listen = (server: Server, port: number) =>
  new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, resolve);
  });

const servers: Server[] = [];

async function start() {
  await connectDb();
  await seed();

  const api = createServer(createApp());
  attachPresence(api);
  servers.push(api);
  await listen(api, config.port);

  // В dev фронт жёстко прописал ws://localhost:8080/ws
  if (config.wsPort && config.wsPort !== config.port) {
    const ws = createServer((_req, res) => void res.writeHead(404).end());
    attachPresence(ws);
    servers.push(ws);
    await listen(ws, config.wsPort);
  }

  console.log(`API:       ${config.appUrl}/api/v1`);
  console.log(`WebSocket: ws://localhost:${config.wsPort ?? config.port}/ws`);
  console.log(`База:      ${config.databaseUrl ? "Postgres (DATABASE_URL)" : `встроенная, ${config.dataDir}`}`);
}

const stopPings = startPings();
let stopping = false;

async function stop(code: number) {
  if (stopping) return;
  stopping = true;
  stopPings();
  presence.closeAll();
  await Promise.all(
    servers.map((s) => {
      const closed = new Promise<void>((resolve) => s.close(() => resolve()));
      s.closeIdleConnections();
      setTimeout(() => s.closeAllConnections(), 2000).unref();
      return closed;
    }),
  );
  await closeDb();
  process.exit(code);
}

process.on("SIGINT", () => void stop(0));
process.on("SIGTERM", () => void stop(0));

start().catch(async (err: NodeJS.ErrnoException & { port?: number }) => {
  console.error(err.code === "EADDRINUSE" ? `Порт ${err.port} уже занят. Поменяй PORT или WS_PORT в .env` : err);
  await stop(1);
});
