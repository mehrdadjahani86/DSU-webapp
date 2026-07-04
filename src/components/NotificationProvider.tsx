"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ackNotifications, fetchUser, getUserId } from "@/lib/client";
import type { PendingNotification } from "@/lib/types";

const POLL_MS = 8000;
const TOAST_MS = 8000;

export default function NotificationProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [toast, setToast] = useState<PendingNotification | null>(null);
  const seenRef = useRef<Set<string>>(new Set());
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismiss = useCallback(async (notif: PendingNotification) => {
    const userId = getUserId();
    if (userId) {
      try {
        await ackNotifications(userId, [notif.id]);
      } catch {
        /* non-fatal */
      }
    }
    setToast(null);
  }, []);

  const poll = useCallback(async () => {
    const userId = getUserId();
    if (!userId) return;
    try {
      const { user } = await fetchUser(userId);
      const pending = user.pendingNotifications ?? [];
      const fresh = pending.find((n) => !seenRef.current.has(n.id));
      if (!fresh || toast) return;

      seenRef.current.add(fresh.id);
      setToast(fresh);

      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        void dismiss(fresh);
      }, TOAST_MS);
    } catch {
      /* ignore poll errors */
    }
  }, [toast, dismiss]);

  useEffect(() => {
    void poll();
    const id = setInterval(() => void poll(), POLL_MS);
    return () => {
      clearInterval(id);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [poll]);

  return (
    <>
      {children}
      {toast && (
        <div
          className="notification-toast animate-in fixed inset-x-4 top-4 z-[60] mx-auto max-w-md"
          role="status"
        >
          <div className="glass-strong flex items-start gap-3 rounded-2xl p-4 shadow-lg">
            <span className="text-lg" aria-hidden>
              ✨
            </span>
            <p className="flex-1 text-sm leading-7 text-ink">{toast.message}</p>
            <button
              type="button"
              onClick={() => void dismiss(toast)}
              className="shrink-0 text-xs text-muted underline"
            >
              بستن
            </button>
          </div>
        </div>
      )}
    </>
  );
}
