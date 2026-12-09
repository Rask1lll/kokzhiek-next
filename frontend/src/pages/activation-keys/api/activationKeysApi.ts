import { request } from "@/shared/api";
import type { ActivationKey, CreateActivationKeyPayload, GetActivationKeysParams } from "../model/types";

export const getActivationKeys = (query?: GetActivationKeysParams) => request<ActivationKey[]>("/activation-keys", { query });

export const createActivationKey = (body: CreateActivationKeyPayload) =>
  request<ActivationKey[]>("/activation-keys", { method: "POST", body });

export const deleteActivationKey = (id: number) => request(`/activation-keys/${id}`, { method: "DELETE" });
