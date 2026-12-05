import "server-only";

import { and, asc, count, desc, eq, ilike, or } from "drizzle-orm";

import { getDb, type DbExecutor } from "@/server/db/client";
import { mdPerson, mdUser, rlUserCourse } from "@/server/db/schema";
import { likeContains } from "@/server/shared/search";

// Сургалт худалдаж авсан хэрэглэгчид (rl_user_course + md_user + md_person) — админы «Гишүүд» хуудас.
export type CourseMemberSortColumn = "createdAt" | "email";
const sortColumns = { createdAt: rlUserCourse.createdAt, email: mdUser.email };

export type CourseMember = {
  userId: string;
  email: string;
  name: string | null;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  purchasedAt: Date;
};

export async function listCourseMembersPage(
  filter: { courseId: string; search?: string; sort: { column: CourseMemberSortColumn; desc: boolean }; limit: number; offset: number },
  db: DbExecutor = getDb(),
): Promise<{ rows: CourseMember[]; total: number }> {
  const pattern = filter.search ? likeContains(filter.search) : null;
  const where = and(
    eq(rlUserCourse.courseId, filter.courseId),
    pattern ? or(ilike(mdUser.email, pattern), ilike(mdUser.name, pattern), ilike(mdPerson.phone, pattern)) : undefined,
  );
  const column = sortColumns[filter.sort.column];
  const [rows, [{ total }]] = await Promise.all([
    db
      .select({
        userId: rlUserCourse.userId,
        email: mdUser.email,
        name: mdUser.name,
        firstName: mdPerson.firstName,
        lastName: mdPerson.lastName,
        phone: mdPerson.phone,
        purchasedAt: rlUserCourse.createdAt,
      })
      .from(rlUserCourse)
      .innerJoin(mdUser, eq(mdUser.id, rlUserCourse.userId))
      .leftJoin(mdPerson, eq(mdPerson.userId, rlUserCourse.userId))
      .where(where)
      .orderBy(filter.sort.desc ? desc(column) : asc(column), asc(rlUserCourse.userId))
      .limit(filter.limit)
      .offset(filter.offset),
    db
      .select({ total: count() })
      .from(rlUserCourse)
      .innerJoin(mdUser, eq(mdUser.id, rlUserCourse.userId))
      .leftJoin(mdPerson, eq(mdPerson.userId, rlUserCourse.userId))
      .where(where),
  ]);
  return { rows, total };
}
