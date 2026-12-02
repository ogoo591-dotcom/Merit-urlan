import "server-only";

import { tableOffset, type Paged, type TableQuery } from "@/lib/table-query";
import * as notificationRepo from "@/server/repository/notification/notification";
import type { AdminNotificationSort, AppNotification } from "@/types/notifications";

// Мэдэгдэл унших. Илгээх, уншсан болгох нь service.ts.

export function toAppNotification(row: notificationRepo.NotificationRow): AppNotification {
  return {
    id: row.id,
    audience: row.audience,
    ...(row.userId ? { userId: row.userId } : {}),
    message: row.message,
    ...(row.href ? { href: row.href } : {}),
    createdAt: row.createdAt.toISOString(),
    read: row.readAt !== null,
  };
}

export async function getAdminNotifications(): Promise<AppNotification[]> {
  return (await notificationRepo.listNotifications({ admin: true })).map(toAppNotification);
}

// Админы хүснэгт: нэг хуудас + «Бүгд / Уншаагүй» табын тоо.
export async function getAdminNotificationsPage(
  unread: boolean,
  query: TableQuery<AdminNotificationSort>,
): Promise<Paged<AppNotification> & { counts: { all: number; unread: number } }> {
  const audience = { admin: true };
  const search = query.q || undefined;
  const [{ rows, total }, counts] = await Promise.all([
    notificationRepo.listNotificationsPage({ audience, unread, search, desc: query.sort.desc, limit: query.size, offset: tableOffset(query) }),
    notificationRepo.countNotifications(audience, search),
  ]);
  return { rows: rows.map(toAppNotification), total, counts };
}

export async function getCustomerNotifications(userId: string): Promise<AppNotification[]> {
  return (await notificationRepo.listNotifications({ userId })).map(toAppNotification);
}

export function countUnread(audience: notificationRepo.Audience): Promise<number> {
  return notificationRepo.countUnreadNotifications(audience);
}
