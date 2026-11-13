"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { isAuthor, type UserData } from "@/entities/user";
import { API_URL, WS_URL } from "@/shared/config";
import { reducePresence } from "../lib/reducePresence";
import type { PresenceByChapter } from "./types";

const RECONNECT_DELAY = 5000;
/** Соединение оборвалось или не открылось: сервера presence нет, стучаться дальше незачем */
const ABNORMAL_CLOSE = 1006;

type OpenChapter = { bookId: string; chapterId: string };

const joinMessage = (chapter: OpenChapter, user: UserData) => ({
  type: "presence.join",
  ...chapter,
  user: { id: String(user.id), name: user.name || "", email: user.email, avatar: null },
});

const leaveMessage = (chapter: OpenChapter, user: UserData) => ({
  type: "presence.leave",
  ...chapter,
  user: { id: String(user.id) },
});

/** Кто из авторов сейчас редактирует главы. У остальных ролей хук ничего не делает */
export function useChapterPresence(user: UserData | null) {
  const author = isAuthor(user) ? user : null;
  const socketRef = useRef<WebSocket | null>(null);
  const openChapter = useRef<OpenChapter | null>(null);
  const [presence, setPresence] = useState<PresenceByChapter>({});
  const [isConnected, setIsConnected] = useState(false);

  const send = useCallback((message: object) => {
    if (socketRef.current?.readyState === WebSocket.OPEN) socketRef.current.send(JSON.stringify(message));
  }, []);

  useEffect(() => {
    if (!author) return;
    let reconnectTimer: ReturnType<typeof setTimeout>;

    const connect = () => {
      const socket = new WebSocket(WS_URL);
      socketRef.current = socket;
      socket.onopen = () => {
        setIsConnected(true);
        // Главу могли открыть раньше, чем установилось соединение
        if (openChapter.current) send(joinMessage(openChapter.current, author));
      };
      socket.onmessage = (event) => {
        const message = JSON.parse(event.data);
        if (message.type === "ping" || message.event === "ping") send({ event: "pong" });
        else setPresence((prev) => reducePresence(prev, message));
      };
      socket.onclose = (event) => {
        // Закрылось старое соединение, а новое уже работает
        if (socketRef.current !== socket) return;
        socketRef.current = null;
        setIsConnected(false);
        if (event.code !== ABNORMAL_CLOSE) reconnectTimer = setTimeout(connect, RECONNECT_DELAY);
      };
    };
    connect();

    return () => {
      clearTimeout(reconnectTimer);
      const socket = socketRef.current;
      socketRef.current = null;
      socket?.close();
    };
  }, [author, send]);

  // Вкладку закрыли: обычный запрос браузер оборвёт, а beacon дойдёт
  useEffect(() => {
    if (!author) return;
    const leave = () => {
      if (!openChapter.current) return;
      const message = leaveMessage(openChapter.current, author);
      navigator.sendBeacon(`${API_URL}/presence/leave`, JSON.stringify(message));
      send(message);
    };
    window.addEventListener("beforeunload", leave);
    return () => window.removeEventListener("beforeunload", leave);
  }, [author, send]);

  const joinChapter = useCallback(
    (bookId: string, chapterId: string) => {
      if (!author) return;
      openChapter.current = { bookId, chapterId };
      send(joinMessage(openChapter.current, author));
    },
    [author, send]
  );

  const leaveChapter = useCallback(
    (bookId: string, chapterId: string) => {
      if (!author) return;
      openChapter.current = null;
      send(leaveMessage({ bookId, chapterId }, author));
    },
    [author, send]
  );

  const requestBookPresence = useCallback((bookId: string) => send({ type: "presence.book", bookId }), [send]);

  const getChapterUsers = (chapterId: string) => presence[chapterId] ?? [];
  const isChapterOccupied = (chapterId: string) => getChapterUsers(chapterId).some((u) => u.id !== String(user?.id));

  return { isConnected, joinChapter, leaveChapter, requestBookPresence, isChapterOccupied, getChapterUsers };
}
