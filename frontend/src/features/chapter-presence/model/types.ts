export type PresenceUser = { id: string; name: string; email: string; avatar: string | null };

export type PresenceByChapter = Record<string, PresenceUser[]>;

export type ServerMessage =
  | { type: "ping" }
  | { type: "presence.chapter"; chapterId: string; users?: PresenceUser[] }
  | { type: "presence.joined"; chapterId: string; user: PresenceUser }
  | { type: "presence.left"; chapterId: string; user?: { id: string } }
  | { type: "presence.book"; chapters?: PresenceByChapter };
