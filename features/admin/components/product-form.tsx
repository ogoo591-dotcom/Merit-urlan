"use client";

import { Loader2, Plus, X } from "lucide-react";
import Image from "next/image";
import { useActionState, useEffect, useRef, useState, type ChangeEvent } from "react";

import { prepareProductImagesAction, saveProductAction } from "@/server/services/catalog/admin-actions";
import { resizeImage, uploadToSignedUrl } from "@/features/admin/image-upload";
import type { FormState } from "@/types/forms";
import { DropdownSelect, type DropdownOption, type DropdownOptionGroup } from "@/components/common/dropdown-select";
import { FieldError } from "@/components/common/field-error";
import { FormSubmitButton } from "@/components/common/form-submit-button";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Notice, dialogFooterClass, hintClass, inputClass, labelClass } from "@/features/admin/components/ui";
import { useFormValidation } from "@/hooks/use-form-validation";
import type { BrandOption, CategoryTrees, ColorOption, OriginOption, ProductType, StoreProduct } from "@/types/catalog";

const maxImages = 8;
type NewImage = { key: string; blob: Blob; preview: string };
type VariantRow = { key: string; colorId: string; number: string; stock: string };

// ProductDialog дотор ашиглана. Амжилттай хадгалбал onSuccess (dialog хаах).
// Шинэ зургийг сонгоход browser-т багасгаж, хадгалах үед Storage руу шууд upload хийгээд замыг нь action-д өгнө.
export function ProductForm({
  product,
  defaultType,
  categories,
  brands,
  origins,
  colors,
  onSuccess,
}: {
  product?: StoreProduct;
  defaultType: ProductType;
  categories: CategoryTrees;
  brands: BrandOption[];
  origins: OriginOption[];
  colors: ColorOption[];
  onSuccess: () => void;
}) {
  // Төрлийг хуудас (шинэ) эсвэл бараа (засах) заана. Ангилал нэг сонголт: дэд ангилалтай бол зөвхөн дэд ангилал сонгогдоно.
  const type = product?.type ?? defaultType;
  const tree = categories[type];
  const selectable = (id?: string) => tree.some((top) => (top.children.length ? top.children.some((sub) => sub.id === id) : top.id === id));
  const [categoryId, setCategoryId] = useState(selectable(product?.categoryId) ? (product?.categoryId ?? "") : "");
  const top = tree.find((node) => node.id === categoryId || node.children.some((sub) => sub.id === categoryId));
  const sub = top?.children.find((node) => node.id === categoryId);
  // Ангиллаас ирэх гарал үүсэл (дэд ангиллынх → эцэг ангиллынх); байвал формд солигдохгүй.
  const inheritedOrigin = sub?.origin ?? top?.origin;
  const hidden = (node: { isActive: boolean }) => (node.isActive ? "" : " (нуусан)");
  const [availability, setAvailability] = useState(product?.availability ?? "READY");
  const [originId, setOriginId] = useState(product?.originId ?? "");
  const [brandId, setBrandId] = useState(product?.brandId ?? "");
  const { errors, formProps } = useFormValidation();
  const categoryOptions: Array<DropdownOption | DropdownOptionGroup> = tree.map((node) =>
    node.children.length
      ? {
          label: `${node.name}${hidden(node)}`,
          options: node.children.map((child) => ({
            value: child.id,
            label: `${child.name}${child.origin ? ` · ${child.origin.name}` : ""}${hidden(child)}`,
          })),
        }
      : { value: node.id, label: `${node.name}${hidden(node)}` },
  );
  const availabilityOptions: DropdownOption[] = [
    { value: "READY", label: "Бэлэн" },
    { value: "MADE_TO_ORDER", label: "Захиалгаар хийнэ" },
  ];
  const originOptions: DropdownOption[] = [
    { value: "", label: "—" },
    ...origins.map((origin) => ({ value: origin.id, label: `${origin.name}${origin.isActive ? "" : " (нуусан)"}` })),
  ];
  // Брэндийг /admin/categories-оос нэмнэ (формд бичиж үүсгэхгүй).
  const brandOptions: DropdownOption[] = [
    { value: "", label: "—" },
    ...brands.map((brand) => ({ value: brand.id, label: `${brand.name}${brand.isActive ? "" : " (нуусан)"}` })),
  ];
  // Материалын өнгөнүүд: өнгө бүр өөрийн үлдэгдэлтэй. Байвал нийт үлдэгдэл = нийлбэр (засагдахгүй).
  const [variants, setVariants] = useState<VariantRow[]>(
    (product?.variants ?? []).map((variant) => ({ key: variant.id, colorId: variant.colorId, number: variant.number ?? "", stock: String(variant.stock) })),
  );
  const variantStock = variants.reduce((sum, row) => sum + (Number(row.stock) || 0), 0);
  const colorLabel = (color: ColorOption) => `${color.name}${color.isActive ? "" : " (нуусан)"}`;
  const unusedColor = colors.find((color) => !variants.some((row) => row.colorId === color.id));
  const updateVariant = (key: string, patch: Partial<VariantRow>) =>
    setVariants((rows) => rows.map((row) => (row.key === key ? { ...row, ...patch } : row)));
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
      <input type="hidden" name="type" value={type} />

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
            <span id="product-category-label">Ангилал</span>
            <DropdownSelect
              name="categoryId"
              required
              invalid={!!errors.categoryId}
              value={categoryId}
              onChange={setCategoryId}
              options={categoryOptions}
              aria-labelledby="product-category-label"
              className={inputClass}
            />
            <FieldError message={errors.categoryId} />
          </div>
          <div className={labelClass}>
            <span id="product-brand-label">Брэнд</span>
            <DropdownSelect
              name="brandId"
              value={brandId}
              onChange={setBrandId}
              options={brandOptions}
              aria-labelledby="product-brand-label"
              className={inputClass}
            />
          </div>
          <label className={labelClass}>
            Үнэ (₮)
            <input name="price" type="number" min={0} step={100} required defaultValue={product?.price} aria-invalid={!!errors.price} className={inputClass} />
            <FieldError message={errors.price} />
          </label>
          <label className={labelClass}>
            Үлдэгдэл
            {variants.length ? (
              <input key="stock-sum" value={variantStock} readOnly disabled aria-label="Нийт үлдэгдэл (өнгөнүүдийн нийлбэр)" className={inputClass} />
            ) : (
              <input key="stock" name="stock" type="number" min={0} step={1} required defaultValue={product?.stock ?? 0} aria-invalid={!!errors.stock} className={inputClass} />
            )}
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
          {availability === "MADE_TO_ORDER" ? (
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

        {type === "MATERIAL" ? (
          <fieldset className="space-y-2">
            <legend id="product-colors-label" className={labelClass}>
              Өнгө
            </legend>
            {variants.map((row) => (
              <div key={row.key} className="grid grid-cols-[minmax(0,1fr)_88px_88px_auto] items-center gap-2">
                <DropdownSelect
                  name="variantColorId"
                  value={row.colorId}
                  onChange={(colorId) => updateVariant(row.key, { colorId })}
                  options={colors
                    .filter((color) => color.id === row.colorId || !variants.some((other) => other.colorId === color.id))
                    .map((color) => ({ value: color.id, label: colorLabel(color) }))}
                  aria-labelledby="product-colors-label"
                  className={inputClass}
                />
                <input
                  name="variantNumber"
                  value={row.number}
                  onChange={(event) => updateVariant(row.key, { number: event.target.value })}
                  maxLength={20}
                  placeholder="Дугаар"
                  aria-label="Өнгөний дугаар"
                  className={inputClass}
                />
                <input
                  name="variantStock"
                  type="number"
                  min={0}
                  step={1}
                  required
                  value={row.stock}
                  onChange={(event) => updateVariant(row.key, { stock: event.target.value })}
                  aria-label="Үлдэгдэл"
                  aria-invalid={!!errors.variantStock}
                  className={inputClass}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Өнгө хасах"
                  onClick={() => setVariants((rows) => rows.filter((item) => item.key !== row.key))}
                >
                  <X aria-hidden />
                </Button>
              </div>
            ))}
            <FieldError message={errors.variantStock} />
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!unusedColor}
              onClick={() => unusedColor && setVariants((rows) => [...rows, { key: crypto.randomUUID(), colorId: unusedColor.id, number: "", stock: "0" }])}
            >
              <Plus aria-hidden /> Өнгө нэмэх
            </Button>
          </fieldset>
        ) : null}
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
