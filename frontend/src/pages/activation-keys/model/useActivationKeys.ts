"use client";

import { useCallback, useState } from "react";
import type { ActivationKey, CreateActivationKeyPayload, GetActivationKeysParams } from "./types";
import * as api from "../api/activationKeysApi";

export function useActivationKeys() {
  const [keys, setKeys] = useState<ActivationKey[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const getKeys = useCallback(async (params?: GetActivationKeysParams) => {
    setIsLoading(true);
    const result = await api.getActivationKeys(params);
    if (result.success) setKeys(result.data);
    setIsLoading(false);
  }, []);

  const createKey = useCallback(async (payload: CreateActivationKeyPayload) => {
    const result = await api.createActivationKey(payload);
    if (result.success) setKeys((prev) => [...result.data, ...prev]);
    return result;
  }, []);

  const deleteKey = useCallback(async (id: number) => {
    const result = await api.deleteActivationKey(id);
    if (result.success) setKeys((prev) => prev.filter((k) => k.id !== id));
    return result;
  }, []);

  return { keys, isLoading, getKeys, createKey, deleteKey };
}
