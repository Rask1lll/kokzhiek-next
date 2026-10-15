export const API_URL = `${process.env.NEXT_PUBLIC_SERVER_URL || ""}/api/v1`;

/** WebSocket живёт на домене API, а не фронтенда */
export const WS_URL =
  process.env.NEXT_PUBLIC_WS_URL ||
  (process.env.NODE_ENV === "production" ? "wss://api.next.shaqyrym.online/ws" : "ws://localhost:8080/ws");
