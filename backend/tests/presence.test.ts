import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import request from "supertest";
import { afterAll, beforeAll, expect, it } from "vitest";
import { WebSocket } from "ws";
import { attachPresence, presence } from "../src/modules/presence/index.js";
import { app, login, setup, teardown } from "./helpers.js";

let server: Server;
let url: string;
beforeAll(async () => {
  await setup();
  server = createServer(app);
  attachPresence(server);
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  url = `ws://127.0.0.1:${(server.address() as AddressInfo).port}/ws`;
});
afterAll(async () => {
  presence.closeAll();
  await new Promise((resolve) => server.close(resolve));
  await teardown();
});

async function connect(query = "", origin = "http://front.test") {
  const ws = new WebSocket(url + query, { origin });
  const inbox: any[] = [];
  const waiting: ((m: any) => void)[] = [];
  ws.on("message", (raw) => {
    const msg = JSON.parse(String(raw));
    const next = waiting.shift();
    if (next) next(msg);
    else inbox.push(msg);
  });
  await new Promise((resolve, reject) => ws.once("open", resolve).once("error", reject));
  return {
    ws,
    inbox,
    send: (data: object) => ws.send(JSON.stringify(data)),
    next: () => (inbox.length ? Promise.resolve(inbox.shift()) : new Promise<any>((resolve) => waiting.push(resolve))),
  };
}
const user = (id: string) => ({ id, name: `U${id}`, email: `${id}@x.kz`, avatar: null });
const place = { bookId: "1", chapterId: "5" };

it("вход, выход, вторая вкладка, закрытие соединения", async () => {
  const viewer = await connect();
  viewer.send({ type: "presence.book", bookId: "1" });
  expect(await viewer.next()).toEqual({ type: "presence.book", bookId: "1", chapters: {} });

  const a = await connect();
  a.send({ type: "presence.join", ...place, user: user("7") });
  expect(await a.next()).toEqual({ type: "presence.chapter", chapterId: "5", users: [user("7")] });
  expect(await viewer.next()).toEqual({ type: "presence.joined", chapterId: "5", user: user("7") });

  const a2 = await connect();
  a2.send({ type: "presence.join", ...place, user: user("7") });
  await a2.next();
  a2.ws.close();
  const b = await connect();
  b.send({ type: "presence.join", ...place, user: user("8") });
  expect((await b.next()).users.map((u: any) => u.id)).toEqual(["7", "8"]);
  // Ни "joined" второй вкладки, ни "left" после её закрытия не было
  expect(await viewer.next()).toEqual({ type: "presence.joined", chapterId: "5", user: user("8") });

  a.ws.terminate();
  expect(await viewer.next()).toEqual({ type: "presence.left", chapterId: "5", user: { id: "7" } });
  await request(server)
    .post("/api/v1/presence/leave")
    .set("Content-Type", "text/plain")
    .send(JSON.stringify({ type: "presence.leave", ...place, user: { id: "8" } }))
    .expect(200);
  expect(await viewer.next()).toEqual({ type: "presence.left", chapterId: "5", user: { id: "8" } });
  viewer.send({ type: "presence.book", bookId: "1" });
  expect((await viewer.next()).chapters).toEqual({});
});

it("мусор не роняет сервер, чужой сайт и плохой токен не пускаются", async () => {
  const c = await connect();
  c.ws.send("not json");
  c.send({ event: "pong" });
  c.send({ type: "presence.join" });
  c.send({ type: "presence.book", bookId: "2" });
  expect((await c.next()).type).toBe("presence.book");
  await expect(connect("", "http://evil.test")).rejects.toThrow("403");
  await expect(connect("?token=bad")).rejects.toThrow("401");
  const author = await login("author");
  const real = await connect(`?token=${author.token}`);
  real.send({ type: "presence.join", ...place, user: user("999") }); // с токеном чужим именем не назваться
  expect((await real.next()).users[0].id).toBe(String(author.user.id));
});

it("сервер пингует и отключает молчащих", async () => {
  const c = await connect();
  presence.ping();
  expect(await c.next()).toEqual({ event: "ping" });
  c.send({ event: "pong" });
  c.send({ type: "presence.book", bookId: "3" });
  await c.next();
  presence.ping();
  expect(await c.next()).toEqual({ event: "ping" });
  const closed = new Promise((resolve) => c.ws.once("close", resolve));
  presence.ping();
  await closed;
});
