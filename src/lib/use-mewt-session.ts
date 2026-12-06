"use client";

import { useCallback, useEffect, useState } from "react";

const USER_ID_KEY = "mewt_world_user_id_v3";

export function readStoredUserId(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(USER_ID_KEY)?.trim() || null;
}

export function writeStoredUserId(userId: string | null) {
  if (typeof window === "undefined") return;
  if (!userId) {
    localStorage.removeItem(USER_ID_KEY);
  } else {
    localStorage.setItem(USER_ID_KEY, userId);
  }
  window.dispatchEvent(new Event("mewt-auth-changed"));
}

export function useMewtUserId() {
  const [userId, setUserIdState] = useState<string | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const sync = useCallback(() => {
    setUserIdState(readStoredUserId());
    setHydrated(true);
  }, []);

  useEffect(() => {
    sync();
    window.addEventListener("mewt-auth-changed", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("mewt-auth-changed", sync);
      window.removeEventListener("storage", sync);
    };
  }, [sync]);

  const setUserId = useCallback((next: string | null) => {
    writeStoredUserId(next);
    setUserIdState(next);
  }, []);

  return { userId, hydrated, setUserId };
}
