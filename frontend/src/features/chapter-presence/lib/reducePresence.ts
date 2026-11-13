import type { PresenceByChapter, ServerMessage } from "../model/types";

/** Кто в какой главе после сообщения сервера */
export function reducePresence(state: PresenceByChapter, message: ServerMessage): PresenceByChapter {
  switch (message.type) {
    case "presence.book":
      return { ...state, ...message.chapters };
    case "presence.chapter":
      return { ...state, [message.chapterId]: message.users ?? [] };
    case "presence.joined": {
      const users = state[message.chapterId] ?? [];
      if (users.some((user) => user.id === message.user.id)) return state;
      return { ...state, [message.chapterId]: [...users, message.user] };
    }
    case "presence.left": {
      const users = state[message.chapterId] ?? [];
      return { ...state, [message.chapterId]: users.filter((user) => user.id !== message.user?.id) };
    }
    default:
      return state;
  }
}
