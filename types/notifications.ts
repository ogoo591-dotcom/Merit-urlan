// Сайт доторх мэдэгдэл (админ эсвэл хэрэглэгчид).

// Админы мэдэгдлийн хүснэгтийн эрэмбэлэх багана.
export const adminNotificationSorts = ["createdAt"] as const;
export type AdminNotificationSort = (typeof adminNotificationSorts)[number];

export type AppNotification = {
  id: string;
  audience: "admin" | "customer";
  userId?: string;
  message: string;
  href?: string;
  createdAt: string;
  read: boolean;
};
