"use client";

import { useCallback, useState } from "react";
import { getSchoolMembers } from "../api/membersApi";
import type { GetMembersParams, Member } from "./types";

export function useSchoolMembers() {
  const [members, setMembers] = useState<Member[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const getMembers = useCallback(async (params?: GetMembersParams) => {
    setIsLoading(true);
    const result = await getSchoolMembers(params);
    if (result.success) setMembers(result.data);
    setIsLoading(false);
  }, []);

  return { members, isLoading, getMembers };
}
