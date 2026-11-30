import type { IncomingMessage, Server } from "node:http";
import { WebSocketServer } from "ws";
import { config } from "../../shared/config.js";
import { userByToken } from "../auth/index.js";
import { presence } from "./presence.service.js";

const PING_MS = 30_000;

/** Подключает /ws к HTTP-серверу. Возвращает функцию остановки. */
export function attachPresence(server: Server) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 16 * 1024 });

  server.on("upgrade", async (req: IncomingMessage, socket, head) => {
    const refuse = (status: string) => socket.end(`HTTP/1.1 ${status}\r\nConnection: close\r\n\r\n`);
    socket.on("error", () => socket.destroy());
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      if (url.pathname !== "/ws") return refuse("404 Not Found");
      const origin = req.headers.origin;
      if (origin && !config.corsOrigins.includes(origin)) return refuse("403 Forbidden");
      const token = url.searchParams.get("token");
      const user = token ? await userByToken(token) : null;
      if (!user && (token || config.wsRequireToken)) return refuse("401 Unauthorized");
      const account = user && { id: String(user.id), name: user.name, email: user.email, avatar: null };
      wss.handleUpgrade(req, socket, head, (ws) => presence.add(ws, account));
    } catch {
      refuse("500 Internal Server Error");
    }
  });
}

export function startPings() {
  const timer = setInterval(() => presence.ping(), PING_MS);
  return () => clearInterval(timer);
}
