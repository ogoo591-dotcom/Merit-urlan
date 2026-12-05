import { bigint, index, integer, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { timestamps } from "../columns";
import { mdCourse } from "./course";
import { finPayment } from "./finance";
import { mdPattern } from "./pattern";
import { mdUser } from "./user";

// Сургалт үзэх эрх. payment_id хоосон бол админ гараар олгосон.
export const rlUserCourse = pgTable(
  "rl_user_course",
  {
    userId: text()
      .notNull()
      .references(() => mdUser.id, { onDelete: "cascade" }),
    courseId: text()
      .notNull()
      .references(() => mdCourse.id, { onDelete: "restrict" }),
    price: integer().notNull().default(0),
    paymentId: uuid().references(() => finPayment.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.courseId] }), index().on(t.courseId)],
).enableRLS();

// Төлбөртэй схем үзэх, татах эрх (үнэгүй схемд эрх хэрэггүй).
export const rlUserPattern = pgTable(
  "rl_user_pattern",
  {
    userId: text()
      .notNull()
      .references(() => mdUser.id, { onDelete: "cascade" }),
    patternId: text()
      .notNull()
      .references(() => mdPattern.id, { onDelete: "restrict" }),
    price: integer().notNull().default(0),
    paymentId: uuid().references(() => finPayment.id, { onDelete: "set null" }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.patternId] }), index().on(t.patternId)],
).enableRLS();

// Ботын үүсгэсэн нэг удаагийн Telegram линк (1 хүн, 15 мин). Орсон хүний Telegram ID-г webhook бөглөнө.
// removed_at: админ channel-ээс хассан (тухайн хэрэглэгч + сургалтын бүх мөрөнд тавина).
export const mdTelegramInvite = pgTable(
  "md_telegram_invite",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: text()
      .notNull()
      .references(() => mdUser.id, { onDelete: "cascade" }),
    courseId: text()
      .notNull()
      .references(() => mdCourse.id, { onDelete: "cascade" }),
    chatId: text().notNull(),
    inviteLink: text().notNull().unique("md_telegram_invite_invite_link_unique"),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    telegramUserId: bigint({ mode: "number" }),
    telegramUsername: text(),
    telegramName: text(),
    joinedAt: timestamp({ withTimezone: true }),
    removedAt: timestamp({ withTimezone: true }),
    removedBy: text(),
    ...timestamps,
  },
  (t) => [index().on(t.userId, t.courseId), index().on(t.courseId), index().on(t.telegramUserId)],
).enableRLS();
