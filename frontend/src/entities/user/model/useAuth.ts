"use client";

import { useEffect, useState } from "react";
import { getMe } from "../api/authApi";
import type { UserData } from "./types";

export function useAuth() {
  const [user, setUser] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getMe().then((result) => {
      if (result.success) setUser(result.data);
      setLoading(false);
    });
  }, []);

  return { user, loading };
}
