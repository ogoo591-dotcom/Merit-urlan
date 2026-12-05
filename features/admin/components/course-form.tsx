"use client";

import { ArrowDown, ArrowUp, Eye, EyeOff, Loader2, Plus, Star, Trash2, X } from "lucide-react";
import Image from "next/image";
import { useActionState, useEffect, useRef, useState, type ChangeEvent } from "react";

import { FieldError } from "@/components/common/field-error";
import { FormSubmitButton } from "@/components/common/form-submit-button";
import { Button } from "@/components/ui/button";
import { DialogFooter } from "@/components/ui/dialog";
import { Notice, StatusPill, dialogFooterClass, hintClass, inputClass, labelClass } from "@/features/admin/components/ui";
import { resizeImage, uploadToSignedUrl } from "@/features/admin/image-upload";
import { useFormValidation } from "@/hooks/use-form-validation";
import { cn } from "@/lib/utils";
import { prepareCourseImagesAction, saveCourseAction } from "@/server/services/courses/admin-actions";
import type { Course } from "@/types/courses";
import type { FormState } from "@/types/forms";

const maxImages = 6;

type LessonDraft = Course["lessons"][number] & { key: string };
// Зураг: хадгалагдсан (URL) эсвэл шинээр сонгосон (browser-т багасгасан). Эхнийх нь нүүр зураг.
type ImageItem = { key: string; url: string } | { key: string; blob: Blob; preview: string };

const newLesson = (isFree = false): LessonDraft => ({ key: crypto.randomUUID(), id: "", title: "", duration: "", videoUrl: "", isFree, isActive: true });
const isNew = (item: ImageItem): item is Extract<ImageItem, { blob: Blob }> => "blob" in item;

// CourseDialog дотор ашиглана. Амжилттай хадгалбал onSuccess (dialog хаах). Үнэгүй хичээл сайт дээр видеогоор, бусад нь Telegram группт.
// Шинэ зургийг browser-т багасгаж, хадгалах үед Storage руу шууд upload хийгээд замыг нь action-д өгнө.
export function CourseForm({ course, onSuccess }: { course?: Course; onSuccess: () => void }) {
  const { errors, formProps } = useFormValidation();
  const [lessons, setLessons] = useState<LessonDraft[]>(course?.lessons.map((lesson) => ({ ...lesson, key: lesson.id })) ?? [newLesson(true)]);
  const [images, setImages] = useState<ImageItem[]>(course?.images.map((url) => ({ key: url, url })) ?? []);
  const [processing, setProcessing] = useState(false);
  const [fileError, setFileError] = useState("");
  const imagesRef = useRef(images);
  useEffect(() => {
    imagesRef.current = images;
  }, [images]);
  // Хуудаснаас гарахад preview-ийн blob URL-уудыг чөлөөлнө.
  useEffect(() => () => imagesRef.current.forEach((item) => isNew(item) && URL.revokeObjectURL(item.preview)), []);

  const [state, action] = useActionState<FormState, FormData>(async (previous, formData) => {
    const added = imagesRef.current.filter(isNew);
    if (added.length) {
      const prepared = await prepareCourseImagesAction({ originalId: course?.id, contentTypes: added.map((item) => item.blob.type) });
      if ("error" in prepared) return { error: prepared.error };
      try {
        await Promise.all(prepared.uploads.map((upload, index) => uploadToSignedUrl(upload.uploadUrl, added[index].blob)));
      } catch {
        return { error: "Зураг хуулахад алдаа гарлаа. Интернэтээ шалгаад дахин оролдоно уу." };
      }
      if (!course) formData.set("id", prepared.id);
      for (const upload of prepared.uploads) formData.append("uploadedImages", upload.path);
    }
    return saveCourseAction(previous, formData);
  }, {});

  useEffect(() => {
    if (state.ok) onSuccess();
  }, [state, onSuccess]);

  const added = images.filter(isNew);
  const free = maxImages - images.length;
  const freeCount = lessons.filter((lesson) => lesson.isActive && lesson.isFree).length;
  const telegramCount = lessons.filter((lesson) => lesson.isActive && !lesson.isFree).length;

  const updateLesson = (key: string, patch: Partial<LessonDraft>) =>
    setLessons((list) => list.map((lesson) => (lesson.key === key ? { ...lesson, ...patch } : lesson)));
  const moveLesson = (index: number, delta: number) =>
    setLessons((list) => {
      const next = [...list];
      const [item] = next.splice(index, 1);
      next.splice(index + delta, 0, item);
      return next;
    });

  async function onFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = [...(event.target.files ?? [])].slice(0, Math.max(0, free));
    event.target.value = "";
    if (!files.length) return;
    setProcessing(true);
    setFileError("");
    try {
      const resized = await Promise.all(files.map(resizeImage));
      setImages((list) => [...list, ...resized.map((blob) => ({ key: crypto.randomUUID(), blob, preview: URL.createObjectURL(blob) }))]);
    } catch (error) {
      setFileError(error instanceof Error ? error.message : "Зураг боловсруулж чадсангүй.");
    } finally {
      setProcessing(false);
    }
  }

  function removeImage(key: string) {
    setImages((list) => {
      const target = list.find((item) => item.key === key);
      if (target && isNew(target)) URL.revokeObjectURL(target.preview);
      return list.filter((item) => item.key !== key);
    });
  }

  const makeCover = (key: string) => setImages((list) => [...list.filter((item) => item.key === key), ...list.filter((item) => item.key !== key)]);

  return (
    <form action={action} {...formProps} className="space-y-6">
      {course ? <input type="hidden" name="originalId" value={course.id} /> : null}
      {images.map((item) =>
        isNew(item) ? (
          <input key={item.key} type="hidden" name="imageOrder" value={`new:${added.indexOf(item)}`} />
        ) : (
          <span key={item.key}>
            <input type="hidden" name="keepImages" value={item.url} />
            <input type="hidden" name="imageOrder" value={item.url} />
          </span>
        ),
      )}

      {state.error ? <Notice tone="error">{state.error}</Notice> : null}

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-5">
          <label className={labelClass}>
            Сургалтын нэр
            <input name="title" required maxLength={120} defaultValue={course?.title} aria-invalid={!!errors.title} className={inputClass} />
            <FieldError message={errors.title} />
          </label>
          <label className={labelClass}>
            Тайлбар
            <textarea name="description" rows={3} defaultValue={course?.description} className={inputClass} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={labelClass}>
              Үнэ (₮)
              <input name="price" type="number" min={0} step={100} required defaultValue={course?.price} aria-invalid={!!errors.price} className={inputClass} />
              <FieldError message={errors.price} />
            </label>
            <label className={labelClass}>
              Нийт хугацаа
              <input name="totalDuration" defaultValue={course?.totalDuration} placeholder="1 цаг 30 мин" className={inputClass} />
            </label>
          </div>
          <label className={labelClass}>
            Telegram групп
            <input
              name="telegramUrl"
              type="url"
              defaultValue={course?.telegramUrl}
              placeholder="https://t.me/+…"
              aria-invalid={!!errors.telegramUrl}
              className={inputClass}
            />
            <FieldError message={errors.telegramUrl} />
          </label>
          <label className={labelClass}>
            Юу сурах вэ (мөр бүрт нэг)
            <textarea name="outcomes" rows={4} defaultValue={course?.outcomes.join("\n")} className={inputClass} />
          </label>
          <label className={labelClass}>
            Сэдэв (таслалаар)
            <input name="topics" defaultValue={course?.topics.join(", ")} placeholder="amigurumi, kids" className={inputClass} />
          </label>
        </div>

        <div className="h-fit rounded-[20px] border border-border bg-muted/40 p-5">
          <p className={labelClass}>Зургууд</p>
          {images.length ? (
            <ul className="mt-3 grid grid-cols-3 gap-3">
              {images.map((item, index) => (
                <li
                  key={item.key}
                  className={cn(
                    "relative aspect-square overflow-hidden rounded-xl border bg-[#faf7f6]",
                    isNew(item) ? "border-dashed border-primary/40" : "border-border",
                  )}
                >
                  <Image src={isNew(item) ? item.preview : item.url} alt="" fill sizes="120px" unoptimized={isNew(item)} className="object-cover" />
                  {index === 0 ? (
                    <span className="absolute bottom-1 left-1 rounded-full bg-primary px-2 py-0.5 text-[9px] font-semibold text-primary-foreground">Нүүр</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => makeCover(item.key)}
                      aria-label="Нүүр зураг болгох"
                      title="Нүүр зураг болгох"
                      className="absolute bottom-1 left-1 flex size-6 items-center justify-center rounded-full bg-white/90 text-primary"
                    >
                      <Star aria-hidden className="size-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeImage(item.key)}
                    aria-label="Зураг хасах"
                    className="absolute top-1 right-1 flex size-6 items-center justify-center rounded-full bg-white/90 text-destructive"
                  >
                    <X aria-hidden className="size-3.5" />
                  </button>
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

      <section className="border-t border-border pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-[14px] font-semibold">
            Хичээлүүд <span className="font-normal text-muted-foreground">· {freeCount} үнэгүй · {telegramCount} Telegram</span>
          </h2>
          <Button type="button" variant="outline" onClick={() => setLessons((list) => [...list, newLesson()])}>
            <Plus aria-hidden /> Хичээл нэмэх
          </Button>
        </div>
        <ol className="mt-4 space-y-3">
          {lessons.map((lesson, index) => (
            <li key={lesson.key} className={cn("rounded-2xl border border-border p-4", !lesson.isActive && "bg-muted/40")}>
              <input type="hidden" name="lessonId" value={lesson.id} />
              <input type="hidden" name="lessonFree" value={lesson.isFree ? "1" : ""} />
              <input type="hidden" name="lessonActive" value={lesson.isActive ? "1" : "0"} />
              <div className="flex items-center gap-2">
                <span className="w-5 text-[12px] font-semibold text-primary">{index + 1}.</span>
                <input
                  name="lessonTitle"
                  required
                  aria-label={`${index + 1}-р хичээлийн нэр`}
                  aria-invalid={!!errors.lessonTitle && !lesson.title}
                  value={lesson.title}
                  onChange={(event) => updateLesson(lesson.key, { title: event.target.value })}
                  placeholder="Хичээлийн нэр, ж: Оосрын суурь нэхэх"
                  className={cn(inputClass, "mt-0 min-w-0 flex-1")}
                />
                <input
                  name="lessonDuration"
                  aria-label="Хугацаа"
                  value={lesson.duration}
                  onChange={(event) => updateLesson(lesson.key, { duration: event.target.value })}
                  placeholder="Хугацаа, ж: 12 мин"
                  className={cn(inputClass, "mt-0 w-36 shrink-0")}
                />
                <Button type="button" variant="ghost" size="icon-sm" aria-label="Дээш" disabled={index === 0} onClick={() => moveLesson(index, -1)}>
                  <ArrowUp aria-hidden />
                </Button>
                <Button type="button" variant="ghost" size="icon-sm" aria-label="Доош" disabled={index === lessons.length - 1} onClick={() => moveLesson(index, 1)}>
                  <ArrowDown aria-hidden />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={lesson.isActive ? "Идэвхгүй болгох" : "Идэвхжүүлэх"}
                  title={lesson.isActive ? "Идэвхгүй болгох" : "Идэвхжүүлэх"}
                  onClick={() => updateLesson(lesson.key, { isActive: !lesson.isActive })}
                >
                  {lesson.isActive ? <Eye aria-hidden /> : <EyeOff aria-hidden />}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Хичээл устгах"
                  className="text-destructive"
                  onClick={() => setLessons((list) => list.filter((item) => item.key !== lesson.key))}
                >
                  <Trash2 aria-hidden />
                </Button>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3 pl-7">
                <label className="flex items-center gap-2 text-[12px] text-[#4a3b35]">
                  <input
                    type="checkbox"
                    checked={lesson.isFree}
                    onChange={(event) => updateLesson(lesson.key, { isFree: event.target.checked })}
                    className="size-4 accent-[#a24456]"
                  />
                  Үнэгүй
                </label>
                {lesson.isFree ? (
                  <input
                    name="lessonVideo"
                    type="url"
                    required
                    aria-label="Видео линк"
                    aria-invalid={!!errors.lessonVideo && !lesson.videoUrl}
                    value={lesson.videoUrl}
                    onChange={(event) => updateLesson(lesson.key, { videoUrl: event.target.value })}
                    placeholder="YouTube линк, ж: https://youtu.be/…"
                    className={`${inputClass} mt-0 min-w-[260px] flex-1`}
                  />
                ) : (
                  <>
                    <input type="hidden" name="lessonVideo" value="" />
                    <StatusPill className="bg-[#e8f1fb] text-[#2a6db0]">Telegram</StatusPill>
                  </>
                )}
                {!lesson.isActive ? <StatusPill className="bg-[#efe9e4] text-[#7a6b63]">Идэвхгүй</StatusPill> : null}
              </div>
            </li>
          ))}
        </ol>
        <FieldError message={errors.lessonTitle ?? errors.lessonVideo} />
      </section>

      <DialogFooter className={dialogFooterClass}>
        <FormSubmitButton disabled={processing} pendingText={added.length ? "Зураг хуулж байна…" : "Хадгалж байна…"}>
          {course ? "Өөрчлөлт хадгалах" : "Нэмэх"}
        </FormSubmitButton>
      </DialogFooter>
    </form>
  );
}
