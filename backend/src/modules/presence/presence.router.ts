import express, { Router } from "express";
import { ok } from "../../shared/http.js";
import { presence } from "./presence.service.js";

export const presenceRouter = Router();

// sendBeacon шлёт JSON как text/plain и без токена, поэтому ручка открыта и читает тело сама
presenceRouter.post("/presence/leave", express.text({ type: () => true, limit: "16kb" }), (req, res) => {
  try {
    presence.leaveByBeacon(JSON.parse(String(req.body)));
  } catch {
    // Вкладка уже закрылась, отвечать об ошибке некому
  }
  ok(res);
});
