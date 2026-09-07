import type { IncomingMessage, Server } from "node:http";
import { WebSocket, WebSocketServer } from "ws";
import { z } from "zod";
import { config } from "../config.js";
import { userByToken } from "../services/auth.js";

type PresenceUser = { id: string; name: string; email: string; avatar: string | null };
type Client = { alive: boolean; books: Set<string>; joined: { bookId: string; chapterId: string; userId: string } | null; account: PresenceUser | null };

const textId = z.union([z.string().min(1).max(64), z.number()]).transform(String);
const leaveMessage = z.object({ type: z.literal("presence.leave"), bookId: textId, chapterId: textId, user: z.object({ id: textId }) });
const message = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("presence.join"),
    bookId: textId,
    chapterId: textId,
    user: z.object({
      id: textId,
      name: z.string().max(255).default(""),
      email: z.string().max(255).default(""),
      avatar: z.string().max(2000).nullable().default(null),
    }),
  }),
  leaveMessage,
  z.object({ type: z.literal("presence.book"), bookId: textId }),
]);

const PING_MS = 30_000;

/** Кто сейчас в какой главе. Живёт в памяти: после перезапуска клиенты входят заново. */
class Presence {
  private clients = new Map<WebSocket, Client>();

  add(socket: WebSocket, account: PresenceUser | null) {
    const client: Client = { alive: true, books: new Set(), joined: null, account };
    this.clients.set(socket, client);
    socket.on("message", (raw) => {
      client.alive = true;
      try {
        this.handle(socket, client, JSON.parse(String(raw)));
      } catch {
        // Не JSON - пропускаем
      }
    });
    socket.on("close", () => {
      this.leave(client);
      this.clients.delete(socket);
    });
    socket.on("error", () => socket.terminate());
  }

  private handle(socket: WebSocket, client: Client, raw: unknown) {
    const parsed = message.safeParse(raw);
    if (!parsed.success) return; // сюда же попадает { event: "pong" }
    const msg = parsed.data;
    if (msg.type === "presence.book") {
      client.books.add(msg.bookId);
      this.send(socket, { type: "presence.book", bookId: msg.bookId, chapters: this.chaptersOf(msg.bookId) });
    } else if (msg.type === "presence.join") {
      const user = client.account ?? msg.user;
      this.leave(client);
      const already = this.usersIn(msg.bookId, msg.chapterId).some((u) => u.id === user.id);
      client.books.add(msg.bookId);
      client.account = user;
      client.joined = { bookId: msg.bookId, chapterId: msg.chapterId, userId: user.id };
      this.send(socket, { type: "presence.chapter", chapterId: msg.chapterId, users: this.usersIn(msg.bookId, msg.chapterId) });
      if (!already) this.broadcast(msg.bookId, { type: "presence.joined", chapterId: msg.chapterId, user }, socket);
    } else {
      this.leave(client);
    }
  }

  private leave(client: Client) {
    const place = client.joined;
    if (!place) return;
    client.joined = null;
    // Та же глава открыта у человека в другой вкладке - он ещё здесь
    if (this.usersIn(place.bookId, place.chapterId).some((u) => u.id === place.userId)) return;
    this.broadcast(place.bookId, { type: "presence.left", chapterId: place.chapterId, user: { id: place.userId } });
  }

  /** Запасной путь через sendBeacon. Вкладку он не называет, поэтому срабатывает, только если она одна. */
  leaveByBeacon(raw: unknown) {
    const parsed = leaveMessage.safeParse(raw);
    if (!parsed.success) return;
    const { bookId, chapterId, user } = parsed.data;
    const same = [...this.clients.values()].filter(
      (c) => c.joined?.bookId === bookId && c.joined.chapterId === chapterId && c.joined.userId === user.id,
    );
    if (same.length === 1) this.leave(same[0]!);
  }

  private usersIn(bookId: string, chapterId: string): PresenceUser[] {
    return this.chaptersOf(bookId)[chapterId] ?? [];
  }

  private chaptersOf(bookId: string) {
    const result: Record<string, PresenceUser[]> = {};
    for (const { joined, account } of this.clients.values()) {
      if (joined?.bookId !== bookId || !account) continue;
      const users = (result[joined.chapterId] ??= []);
      if (!users.some((u) => u.id === account.id)) users.push(account);
    }
    return result;
  }

  private broadcast(bookId: string, data: unknown, except?: WebSocket) {
    for (const [socket, client] of this.clients) {
      if (socket !== except && client.books.has(bookId)) this.send(socket, data);
    }
  }

  private send(socket: WebSocket, data: unknown) {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(data));
  }

  ping() {
    for (const [socket, client] of this.clients) {
      if (!client.alive) {
        socket.terminate();
        continue;
      }
      client.alive = false;
      this.send(socket, { event: "ping" });
    }
  }

  closeAll() {
    for (const socket of this.clients.keys()) socket.terminate();
  }
}

export const presence = new Presence();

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
