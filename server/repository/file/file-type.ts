import "server-only";

import { eq } from "drizzle-orm";

import { getDb, type DbExecutor } from "@/server/db/client";
import { enumFileType, type FileType } from "@/server/db/schema";

// enum_file_type (мөрүүдийг migration оруулна)
export type { FileType };

export async function findFileTypeId(code: FileType, db: DbExecutor = getDb()): Promise<string | undefined> {
  const [row] = await db.select({ id: enumFileType.id }).from(enumFileType).where(eq(enumFileType.code, code));
  return row?.id;
}
