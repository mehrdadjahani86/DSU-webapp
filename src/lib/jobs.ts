import { mutate } from "./db";
import { newId } from "./util";

/** Push an in-app notification onto the user's queue. */
export async function pushNotification(
  userId: string,
  message: string,
): Promise<void> {
  await mutate((db) => {
    const u = db.users.find((x) => x.id === userId);
    if (!u) return;
    if (!u.pendingNotifications) u.pendingNotifications = [];
    u.pendingNotifications.push({
      id: newId("notif"),
      message,
      createdAt: new Date().toISOString(),
    });
  });
}

/** Remove acknowledged notifications from the user's queue. */
export async function ackNotifications(
  userId: string,
  ids: string[],
): Promise<void> {
  if (!ids.length) return;
  await mutate((db) => {
    const u = db.users.find((x) => x.id === userId);
    if (!u?.pendingNotifications) return;
    u.pendingNotifications = u.pendingNotifications.filter(
      (n) => !ids.includes(n.id),
    );
  });
}

/** Fire-and-forget background work (local Node / Docker). */
export function runBackgroundJob(
  label: string,
  fn: () => Promise<void>,
): void {
  void fn().catch((err) => {
    console.error(`[background:${label}]`, err);
  });
}
