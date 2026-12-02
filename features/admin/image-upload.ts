// Админы зураг: browser дотор багасгаж (урт тал 1600px, webp) Supabase-ийн signed URL руу шууд хуулна.

const maxSide = 1600;
const quality = 0.85;
const maxBytes = 5 * 1024 * 1024;

const toBlob = (canvas: HTMLCanvasElement, type: string) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

export async function resizeImage(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Зураг боловсруулж чадсангүй.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

  let blob = await toBlob(canvas, "image/webp");
  // Safari зарим хувилбар webp үүсгэж чаддаггүй (PNG буцаадаг) — тэр үед цагаан дэвсгэртэй JPEG.
  if (blob?.type !== "image/webp") {
    context.globalCompositeOperation = "destination-over";
    context.fillStyle = "#ffffff";
    context.fillRect(0, 0, canvas.width, canvas.height);
    blob = await toBlob(canvas, "image/jpeg");
  }
  bitmap.close();
  if (!blob) throw new Error("Зураг боловсруулж чадсангүй.");
  if (blob.size > maxBytes) throw new Error("Зураг хэт том байна (5MB-аас их).");
  return blob;
}

export async function uploadToSignedUrl(uploadUrl: string, blob: Blob) {
  const body = new FormData();
  body.append("cacheControl", "31536000");
  body.append("", blob);
  const response = await fetch(uploadUrl, { method: "PUT", body });
  if (!response.ok) throw new Error(`Upload ${response.status}`);
}
