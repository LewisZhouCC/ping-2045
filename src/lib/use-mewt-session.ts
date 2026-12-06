"use client";

import { useCallback, useEffect, useState } from "react";
import type { CatAccessory } from "@/components/CatAvatar";

export interface MewtSession {
  participantId: string;
  agentId: string;
  nickname: string;
  githubUsername?: string;
  sourceUrl?: string;
  tags: string[];
  hiddenHook: string;
  repoNames?: string[];
  catOverride: {
    coatIndex?: number;
    accessory?: CatAccessory;
  };
}

const SESSION_KEY = "mewt_tenant_session_v1";
const LEGACY_UID_KEY = "ping2045_user_id";

export function readStoredSession(): MewtSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as MewtSession;
  } catch {
    return null;
  }
}

export function writeStoredSession(session: MewtSession | null) {
  if (typeof window === "undefined") return;
  if (!session) {
    localStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(LEGACY_UID_KEY);
  } else {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    localStorage.setItem(LEGACY_UID_KEY, session.participantId);
  }
  window.dispatchEvent(new Event("mewt-session-changed"));
}

export function useMewtSession() {
  const [session, setSession] = useState<MewtSession | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const sync = useCallback(() => {
    setSession(readStoredSession());
    setHydrated(true);
  }, []);

  useEffect(() => {
    sync();
    window.addEventListener("mewt-session-changed", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("mewt-session-changed", sync);
      window.removeEventListener("storage", sync);
    };
  }, [sync]);

  const saveSession = useCallback((next: MewtSession | null) => {
    writeStoredSession(next);
    setSession(next);
  }, []);

  const updateCatOverride = useCallback(
    (catOverride: { coatIndex?: number; accessory?: CatAccessory }) => {
      const current = readStoredSession();
      if (!current) return;
      const next = { ...current, catOverride };
      writeStoredSession(next);
      setSession(next);
    },
    []
  );

  return { session, hydrated, saveSession, updateCatOverride };
}
