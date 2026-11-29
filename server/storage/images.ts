import "server-only";

import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { serverEnv } from "@/server/env";
import { mockDbDir } from "@/server/mock/db";
import { storageClient } from "@/server/storage/client";

// Нийтийн зураг: Supabase Storage-ийн media bucket. Бүтэц: products/{productId}/{uuid}.webp (CLAUDE.md).
// DB-д bucket доторх замыг хадгалж, уншихдаа publicImageUrl-аар URL болгоно. "/"-ээр эхэлсэн зам нь public/ доторх хуучин зураг.

const bucket = "media";

export const imageContentTypes = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" } as const;
export type ImageContentType = keyof typeof imageContentTypes;
export type SignedImageUpload = { path: string; uploadUrl: string };

const isStoragePath = (value: string) => !value.startsWith("/") && !/^https?:\/\//.test(value);

function publicBaseUrl() {
  return `${serverEnv("storage").SUPABASE_URL.replace(/\/$/, "")}/storage/v1/object/public/${bucket}/`;
}

export function publicImageUrl(value: string) {
  return isStoragePath(value) ? publicBaseUrl() + value : value;
}

// publicImageUrl-ийн эсрэг: формоос ирсэн URL-ыг DB-д хадгалах зам болгоно.
export function imagePathFromUrl(value: string) {
  if (value.startsWith("/")) return value;
  const base = publicBaseUrl();
  return value.startsWith(base) ? value.slice(base.length) : value;
}

// Тухайн хавтаст (products/{id}) манай үүсгэсэн хэлбэрийн зам мөн эсэх.
export function isImagePathIn(folder: string, value: string) {
  const escaped = folder.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`^${escaped}/[0-9a-f-]{36}\\.(webp|jpg|png)$`).test(value);
}

// Browser шууд upload хийх signed URL (сервераар дамжихгүй тул Vercel-ийн body хязгаар хамаарахгүй).
export async function createImageUploadUrls(folder: string, contentTypes: ImageContentType[]): Promise<SignedImageUpload[]> {
  return Promise.all(
    contentTypes.map(async (contentType) => {
      const filePath = `${folder}/${crypto.randomUUID()}.${imageContentTypes[contentType]}`;
      const { data, error } = await storageClient().storage.from(bucket).createSignedUploadUrl(filePath);
      if (error) throw new Error("Зураг хуулах холбоос үүсгэж чадсангүй. Дахин оролдоно уу.");
      return { path: filePath, uploadUrl: data.signedUrl };
    }),
  );
}

// Upload хийгдээгүй (bucket-д байхгүй) замууд.
export async function findMissingImages(paths: string[]) {
  const results = await Promise.all(paths.map(async (item) => ({ item, found: (await storageClient().storage.from(bucket).exists(item)).data })));
  return results.filter((result) => !result.found).map((result) => result.item);
}

// public/ доторх хуучин замуудыг алгасна. Алдааг зөвхөн log-д (үндсэн үйлдлийг зогсоохгүй).
export async function removeImages(paths: string[]) {
  const stored = paths.filter(isStoragePath);
  if (!stored.length) return;
  const { error } = await storageClient().storage.from(bucket).remove(stored);
  if (error) console.error("Зураг устгахад алдаа:", error.message);
}

// ТҮР: сургалт, схемийн зураг Storage руу шилжих хүртэл .mock-db/uploads-д хадгалж /api/uploads-аар үйлчилнэ.
const legacyTypes: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/gif": "gif" };
const uploadsDir = path.join(mockDbDir, "uploads");

export async function saveImageUpload(file: File): Promise<string> {
  const extension = legacyTypes[file.type];
  if (!extension) throw new Error("Зөвхөн JPG, PNG, WEBP, GIF зураг оруулна.");
  if (file.size > 5 * 1024 * 1024) throw new Error("Зураг 5MB-аас бага байх ёстой.");
  await mkdir(uploadsDir, { recursive: true });
  const name = `${crypto.randomUUID()}.${extension}`;
  await writeFile(path.join(uploadsDir, name), Buffer.from(await file.arrayBuffer()));
  return `/api/uploads/${name}`;
}

export async function readImageUpload(name: string): Promise<{ data: Buffer; type: string } | null> {
  const match = name.match(/^[0-9a-f-]{36}\.(jpg|png|webp|gif)$/);
  if (!match) return null;
  try {
    const type = Object.entries(legacyTypes).find(([, extension]) => extension === match[1])?.[0] ?? "application/octet-stream";
    return { data: await readFile(path.join(uploadsDir, name)), type };
  } catch {
    return null;
  }
}
