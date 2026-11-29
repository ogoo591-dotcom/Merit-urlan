"use client";

import { Loader2, X } from "lucide-react";
import Image from "next/image";
import { useActionState, useEffect, useRef, useState, type ChangeEvent } from "react";

import { prepareProductImagesAction, saveProductAction } from "@/server/services/catalog/admin-actions";
import { resizeImage, uploadToSignedUrl } from "@/features/admin/image-upload";
import type { FormState } from "@/types/forms";
import { FormSubmitButton } from "@/components/common/form-submit-button";
import { Button } from "@/components/ui/button";
import { DialogClose, DialogFooter } from "@/components/ui/dialog";
import { Notice, hintClass, inputClass, labelClass } from "@/features/admin/components/ui";
import { productColors, productTypeLabels, type ColorKey, type ProductType, type StoreProduct } from "@/types/catalog";

const maxImages = 8;
type NewImage = { key: string; blob: Blob; preview: string };

// ProductDialog дотор ашиглана. Амжилттай хадгалбал onSuccess (dialog хаах).
// Шинэ зургийг сонгоход browser-т багасгаж, хадгалах үед Storage руу шууд upload хийгээд замыг нь action-д өгнө.
export function ProductForm({
  product,
  defaultType,
  categories,
  subcategories,
  brands,
  onSuccess,
}: {
  product?: StoreProduct;
  defaultType: ProductType;
  categories: string[];
  subcategories: string[];
  brands: string[];
  onSuccess: () => void;
}) {
  const [type, setType] = useState<ProductType>(product?.type ?? defaultType);
  const [availability, setAvailability] = useState(product?.availability ?? "ready");
  const [images, setImages] = useState(product?.images ?? []);
  const [added, setAdded] = useState<NewImage[]>([]);
  const [processing, setProcessing] = useState(false);
  const [fileError, setFileError] = useState("");
  const addedRef = useRef(added);
  useEffect(() => {
    addedRef.current = added;
  }, [added]);

  const [state, action] = useActionState<FormState, FormData>(async (previous, formData) => {
    const newImages = addedRef.current;
    if (newImages.length) {
      const prepared = await prepareProductImagesAction({
        originalId: product?.id,
        id: String(formData.get("id") ?? ""),
        name: String(formData.get("name") ?? ""),
        contentTypes: newImages.map((image) => image.blob.type),
      });
      if ("error" in prepared) return { error: prepared.error };
      try {
        await Promise.all(prepared.uploads.map((upload, index) => uploadToSignedUrl(upload.uploadUrl, newImages[index].blob)));
      } catch {
        return { error: "Зураг хуулахад алдаа гарлаа. Интернэтээ шалгаад дахин оролдоно уу." };
      }
      if (!product) formData.set("id", prepared.id);
      for (const upload of prepared.uploads) formData.append("uploadedImages", upload.path);
    }
    return saveProductAction(previous, formData);
  }, {});

  useEffect(() => {
    if (state.ok) onSuccess();
  }, [state, onSuccess]);
  // Dialog хаагдахад preview-ийн blob URL-уудыг чөлөөлнө.
  useEffect(() => () => addedRef.current.forEach((image) => URL.revokeObjectURL(image.preview)), []);

  const free = maxImages - images.length - added.length;

  async function onFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])].slice(0, Math.max(0, free));
    event.target.value = "";
    if (!files.length) return;
    setProcessing(true);
    setFileError("");
    try {
      const resized = await Promise.all(files.map(resizeImage));
      setAdded((list) => [...list, ...resized.map((blob) => ({ key: crypto.randomUUID(), blob, preview: URL.createObjectURL(blob) }))]);
    } catch (error) {
      setFileError(error instanceof Error ? error.message : "Зураг боловсруулж чадсангүй.");
    } finally {
      setProcessing(false);
    }
  }

  function removeAdded(key: string) {
    setAdded((list) => {
      const target = list.find((image) => image.key === key);
      if (target) URL.revokeObjectURL(target.preview);
      return list.filter((image) => image.key !== key);
    });
  }

  return (
    <form action={action} className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      {product ? <input type="hidden" name="originalId" value={product.id} /> : null}

      {state.error ? (
        <div className="lg:col-span-2">
          <Notice tone="error">{state.error}</Notice>
        </div>
      ) : null}
      <div className="space-y-5">
        <label className={labelClass}>
          Нэр
          <input name="name" required defaultValue={product?.name} className={inputClass} />
        </label>
        {!product ? (
          <label className={labelClass}>
            ID (хаягт харагдана)
            <input name="id" placeholder="snoopy-dog" className={inputClass} />
            <span className={hintClass}>Латин жижиг үсэг, тоо, зураас. Хоосон орхивол автоматаар үүснэ. Дараа нь солигдохгүй.</span>
          </label>
        ) : (
          <p className="text-[11px] text-[#9c8c84]">ID: {product.id}</p>
        )}
        <label className={labelClass}>
          Тайлбар
          <textarea name="description" rows={4} defaultValue={product?.description} className={inputClass} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>
            Төрөл
            <select name="type" value={type} onChange={(event) => setType(event.target.value as ProductType)} className={inputClass}>
              <option value="HANDMADE">{productTypeLabels.HANDMADE}</option>
              <option value="MATERIAL">{productTypeLabels.MATERIAL}</option>
            </select>
          </label>
          <label className={labelClass}>
            Ангилал
            <input name="category" required list="product-categories" defaultValue={product?.category} className={inputClass} />
            <datalist id="product-categories">
              {categories.map((category) => (
                <option key={category} value={category} />
              ))}
            </datalist>
          </label>
          <label className={labelClass}>
            Дэд ангилал
            <input name="subcategory" list="product-subcategories" defaultValue={product?.subcategory} className={inputClass} />
            <datalist id="product-subcategories">
              {subcategories.map((value) => (
                <option key={value} value={value} />
              ))}
            </datalist>
          </label>
          <label className={labelClass}>
            Брэнд
            <input name="brand" list="product-brands" defaultValue={product?.brand} className={inputClass} />
            <datalist id="product-brands">
              {brands.map((value) => (
                <option key={value} value={value} />
              ))}
            </datalist>
          </label>
          <label className={labelClass}>
            Үнэ (₮)
            <input name="price" type="number" min={0} step={100} required defaultValue={product?.price} className={inputClass} />
          </label>
          <label className={labelClass}>
            Үлдэгдэл
            <input name="stock" type="number" min={0} step={1} required defaultValue={product?.stock ?? 0} className={inputClass} />
          </label>
          <label className={labelClass}>
            Бэлэн байдал
            <select
              name="availability"
              value={availability}
              onChange={(event) => setAvailability(event.target.value as typeof availability)}
              className={inputClass}
            >
              <option value="ready">Бэлэн</option>
              <option value="made_to_order">Захиалгаар хийнэ</option>
            </select>
          </label>
          {availability === "made_to_order" ? (
            <label className={labelClass}>
              Бэлэн болох хоног
              <input name="leadDays" type="number" min={1} required defaultValue={product?.leadDays ?? 7} className={inputClass} />
            </label>
          ) : null}
          {type === "MATERIAL" ? (
            <label className={labelClass}>
              Гарал үүсэл
              <select name="origin" defaultValue={product?.origin ?? ""} className={inputClass}>
                <option value="">—</option>
                <option value="Хятад">Хятад</option>
                <option value="Турк">Турк</option>
              </select>
            </label>
          ) : null}
        </div>

        <fieldset>
          <legend className={labelClass}>Өнгө (шүүлтүүрт харагдана)</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {(Object.keys(productColors) as ColorKey[]).map((key) => (
              <label
                key={key}
                className="flex cursor-pointer items-center gap-2 rounded-full border border-[#eadfd5] px-3 py-1.5 text-[11px] text-[#4a3b35] has-[:checked]:border-[#a24456] has-[:checked]:bg-[#f7e9ec]"
              >
                <input type="checkbox" name="colors" value={key} defaultChecked={product?.colors?.includes(key)} className="sr-only" />
                <span aria-hidden className="h-3.5 w-3.5 rounded-full ring-1 ring-[#2f2420]/15" style={{ background: productColors[key].hex }} />
                {productColors[key].label}
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div>
        <div className="rounded-[20px] border border-border bg-muted/40 p-5">
          <p className={labelClass}>Зургууд</p>
          {images.length || added.length ? (
            <ul className="mt-3 grid grid-cols-3 gap-3">
              {images.map((src) => (
                <li key={src} className="relative aspect-square overflow-hidden rounded-xl border border-border bg-[#faf7f6]">
                  <input type="hidden" name="keepImages" value={src} />
                  <Image src={src} alt="" fill sizes="120px" className="object-contain" />
                  <RemoveImageButton onClick={() => setImages((list) => list.filter((item) => item !== src))} />
                </li>
              ))}
              {added.map((image) => (
                <li key={image.key} className="relative aspect-square overflow-hidden rounded-xl border border-dashed border-primary/40 bg-[#faf7f6]">
                  <Image src={image.preview} alt="" fill unoptimized className="object-contain" />
                  <span className="absolute bottom-1 left-1 rounded-full bg-white/90 px-2 py-0.5 text-[9px] font-semibold text-primary">Шинэ</span>
                  <RemoveImageButton onClick={() => removeAdded(image.key)} />
                </li>
              ))}
            </ul>
          ) : null}
          <label className={`${labelClass} mt-4`}>
            Зураг нэмэх
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={free <= 0 || processing}
              onChange={onFiles}
              className={`${inputClass} file:mr-3 file:rounded-lg file:border-0 file:bg-accent file:px-3 file:py-1.5 file:text-primary disabled:opacity-50`}
            />
            <span className={hintClass}>
              {processing ? (
                <span className="inline-flex items-center gap-1.5">
                  <Loader2 aria-hidden className="size-3 animate-spin" /> Боловсруулж байна…
                </span>
              ) : (
                `JPG, PNG, WEBP · автоматаар багасгана · ${maxImages} хүртэл (үлдсэн ${Math.max(0, free)}). Эхний зураг нүүр зураг болно.`
              )}
            </span>
          </label>
          {fileError ? <p className="mt-2 text-[11px] text-destructive">{fileError}</p> : null}
        </div>
      </div>

      <DialogFooter className="border-t border-border pt-5 lg:col-span-2">
        <DialogClose render={<Button variant="outline" />}>Болих</DialogClose>
        <FormSubmitButton disabled={processing} pendingText={added.length ? "Зураг хуулж байна…" : "Хадгалж байна…"}>
          {product ? "Өөрчлөлт хадгалах" : "Нэмэх"}
        </FormSubmitButton>
      </DialogFooter>
    </form>
  );
}

function RemoveImageButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Зураг хасах"
      className="absolute top-1 right-1 flex size-6 items-center justify-center rounded-full bg-white/90 text-destructive"
    >
      <X aria-hidden className="size-3.5" />
    </button>
  );
}
