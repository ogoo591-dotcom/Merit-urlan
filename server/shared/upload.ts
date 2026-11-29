import "server-only";

import { saveImageUpload } from "@/server/storage/images";

// ТҮР (сургалт, схем): маягтын file талбаруудаас зургуудыг хадгалж замуудыг буцаана. Бараа Storage-д шууд upload хийдэг.
export async function uploadImages(files: FormDataEntryValue[]): Promise<string[]> {
  const saved: string[] = [];
  for (const file of files) {
    if (file instanceof File && file.size > 0) saved.push(await saveImageUpload(file));
  }
  return saved;
}
