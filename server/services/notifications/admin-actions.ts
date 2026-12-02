"use server";

import { runAdminAction } from "@/server/shared/admin-action";
import { markRead, setNotificationRead } from "@/server/services/notifications/service";

export async function setNotificationReadAction(id: string, read: boolean) {
  await runAdminAction(() => setNotificationRead(String(id), Boolean(read)));
}

export async function markAllAdminNotificationsRead() {
  await runAdminAction(() => markRead({ admin: true }));
}
