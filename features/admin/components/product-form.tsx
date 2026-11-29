"use client";

import { Loader2, X } from "lucide-react";
import Image from "next/image";
import { useActionState, useEffect, useRef, useState, type ChangeEvent } from "react";

import { prepareProductImagesAction, saveProductAction } from "@/server/services/catalog/admin-actions";
import { resizeImage, uploadToSignedUrl } from "@/features/admin/image-upload";
import type { FormState } from "@/types/forms";
import { DropdownSelect, type DropdownOption } from "@/components/common/dropdown-select";
import { FieldError } from "@/components/common/field-error";
import { FormSubmitButton } from "@/components/common/form-submit-button";
import { DialogFooter } from "@/components/ui/dialog";
import { Notice, dialogFooterClass, hintClass, inputClass, labelClass } from "@/features/admin/components/ui";
import { useFormValidation } from "@/hooks/use-form-validation";
import { productColors, productTypeLabels, type CategoryTrees, type ColorKey, type OriginOption, type ProductType, type StoreProduct } from "@/types/catalog";

const maxImages = 8;
type NewImage = { key: string; blob: Blob; preview: string };

// ProductDialog дотор ашиглана. Амжилттай хадгалбал onSuccess (dialog хаах).
// Шинэ зургийг сонгоход browser-т багасгаж, хадгалах үед Storage руу шууд upload хийгээд замыг нь action-д өгнө.
export function ProductForm({
  product,
  defaultType,
  categories,
  brands,
  origins,
  onSuccess,
}: {
  product?: StoreProduct;
  defaultType: ProductType;
  categories: CategoryTrees;
  brands: string[];
  origins: OriginOption[];
  onSuccess: () => void;
}) {
  const [type, setType] = useState<ProductType>(product?.type ?? defaultType);
  // Ангилал → дэд ангилал хамааралтай сонголт (md_category). Засах үед барааны одоогийн ангиллаар эхэлнэ.
  const [categoryId, setCategoryId] = useState(product?.topCategoryId ?? "");
  const [subcategoryId, setSubcategoryId] = useState(product && product.categoryId !== product.topCategoryId ? (product.categoryId ?? "") : "");
  const top = categories[type].find((node) => node.id === categoryId);
  const sub = top?.children.find((node) => node.id === subcategoryId);
  // Ангиллаас ирэх гарал үүсэл (дэд ангиллынх → эцэг ангиллынх); байвал формд солигдохгүй.
  const inheritedOrigin = sub?.origin ?? top?.origin;
  const hidden = (node: { isActive: boolean }) => (node.isActive ? "" : " (нуусан)");
  const [availability, setAvailability] = useState(product?.availability ?? "ready");
  const [originId, setOriginId] = useState(product?.originId ?? "");
  const { errors, formProps } = useFormValidation();
  const typeOptions: DropdownOption[] = (["HANDMADE", "MATERIAL"] as const).map((value) => ({ value, label: productTypeLabels[value] }));
  const categoryOptions: DropdownOption[] = categories[type].map((node) => ({ value: node.id, label: `${node.name}${hidden(node)}` }));
  const subOptions: DropdownOption[] = [
    { value: "", label: top && !top.children.length ? "Дэд ангилалгүй" : "—" },
    ...(top?.children ?? []).map((node) => ({ value: node.id, label: `${node.name}${node.origin ? ` · ${node.origin.name}` : ""}${hidden(node)}` })),
  ];
  const availabilityOptions: DropdownOption[] = [
    { value: "ready", label: "Бэлэн" },
    { value: "made_to_order", label: "Захиалгаар хийнэ" },
  ];
  const originOptions: DropdownOption[] = [
    { value: "", label: "—" },
    ...origins.map((origin) => ({ value: origin.id, label: `${origin.name}${origin.isActive ? "" : " (нуусан)"}` })),
  ];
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
    <form action={action} {...formProps} className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      {product ? <input type="hidden" name="originalId" value={product.id} /> : null}

      {state.error ? (
        <div className="lg:col-span-2">
          <Notice tone="error">{state.error}</Notice>
        </div>
      ) : null}
      <div className="space-y-5">
        <label className={labelClass}>
          Нэр
          <input name="name" required defaultValue={product?.name} aria-invalid={!!errors.name} className={inputClass} />
          <FieldError message={errors.name} />
        </label>
        <label className={labelClass}>
          Тайлбар
          <textarea name="description" rows={4} defaultValue={product?.description} className={inputClass} />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className={labelClass}>
            <span id="product-type-label">Төрөл</span>
            <DropdownSelect
              name="type"
              value={type}
              onChange={(value) => {
                setType(value as ProductType);
                setCategoryId("");
                setSubcategoryId("");
              }}
              options={typeOptions}
              aria-labelledby="product-type-label"
              className={inputClass}
            />
          </div>
          <div className={labelClass}>
            <span id="product-category-label">Ангилал</span>
            <DropdownSelect
              name="categoryId"
              required
              invalid={!!errors.categoryId}
              value={categoryId}
              onChange={(value) => {
                setCategoryId(value);
                setSubcategoryId("");
              }}
              options={categoryOptions}
              aria-labelledby="product-category-label"
              className={inputClass}
            />
            <FieldError message={errors.categoryId} />
          </div>
          <div className={labelClass}>
            <span id="product-sub-label">Дэд ангилал</span>
            <DropdownSelect
              name="subcategoryId"
              value={subcategoryId}
              onChange={setSubcategoryId}
              options={subOptions}
              disabled={!top?.children.length}
              aria-labelledby="product-sub-label"
              className={inputClass}
            />
          </div>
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
            <input name="price" type="number" min={0} step={100} required defaultValue={product?.price} aria-invalid={!!errors.price} className={inputClass} />
            <FieldError message={errors.price} />
          </label>
          <label className={labelClass}>
            Үлдэгдэл
            <input name="stock" type="number" min={0} step={1} required defaultValue={product?.stock ?? 0} aria-invalid={!!errors.stock} className={inputClass} />
            <FieldError message={errors.stock} />
          </label>
          <div className={labelClass}>
            <span id="product-availability-label">Бэлэн байдал</span>
            <DropdownSelect
              name="availability"
              value={availability}
              onChange={(value) => setAvailability(value as typeof availability)}
              options={availabilityOptions}
              aria-labelledby="product-availability-label"
              className={inputClass}
            />
          </div>
          {availability === "made_to_order" ? (
            <label className={labelClass}>
              Бэлэн болох хоног
              <input name="leadDays" type="number" min={1} required defaultValue={product?.leadDays ?? 7} aria-invalid={!!errors.leadDays} className={inputClass} />
              <FieldError message={errors.leadDays} />
            </label>
          ) : null}
          {type === "MATERIAL" ? (
            <div className={labelClass}>
              <span id="product-origin-label">Гарал үүсэл</span>
              {/* Ангиллаас ирсэн бол (дэд → эцэг) солигдохгүй; server ч ангиллынхыг авна. */}
              <DropdownSelect
                name={inheritedOrigin ? undefined : "originId"}
                value={inheritedOrigin ? inheritedOrigin.id : originId}
                onChange={setOriginId}
                options={inheritedOrigin ? [{ value: inheritedOrigin.id, label: inheritedOrigin.name }] : originOptions}
                disabled={!!inheritedOrigin}
                aria-labelledby="product-origin-label"
                className={inputClass}
              />
            </div>
          ) : null}
        </div>

        <fieldset>
          <legend className={labelClass}>Өнгө</legend>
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
                `${maxImages} хүртэл (үлдсэн ${Math.max(0, free)})`
              )}
            </span>
          </label>
          {fileError ? <p className="mt-2 text-[11px] text-destructive">{fileError}</p> : null}
        </div>
      </div>

      <DialogFooter className={`${dialogFooterClass} lg:col-span-2`}>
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
