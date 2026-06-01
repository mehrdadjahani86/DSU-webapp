"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchUser, getUserId, clearUserId } from "./client";
import type { User } from "./types";

export function useUser() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const id = getUserId();
    if (!id) {
      setUser(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const { user } = await fetchUser(id);
      setUser(user);
      setError(null);
    } catch {
      // Stored id no longer valid (e.g. db reset).
      clearUserId();
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return { user, setUser, loading, error, setError, reload: load };
}
