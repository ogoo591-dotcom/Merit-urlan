"use client";

import { FileCheck } from "lucide-react";
import Image from "next/image";
import { useActionState, useState } from "react";

import { savePatternAction } from "@/server/services/patterns/admin-actions";
import type { FormState } from "@/types/forms";
import { DropdownSelect } from "@/components/common/dropdown-select";
import { SubmitButton } from "@/components/common/submit-button";
import { Notice, cardClass, hintClass, inputClass, labelClass, primaryButton } from "@/features/admin/components/ui";
import type { Pattern } from "@/types/patterns";

const typeOptions = [
  { value: "toy", label: "Тоглоом" },
  { value: "clothes", label: "Хувцас" },
  { value: "home", label: "Гэр ахуй" },
  { value: "accessory", label: "Аксессуар" },
];
const levelOptions = [
  { value: "beginner", label: "Анхан шат" },
  { value: "intermediate", label: "Дунд шат" },
  { value: "advanced", label: "Ахисан шат" },
];

export function PatternForm({ pattern, materialOptions }: { pattern?: Pattern; materialOptions: Array<{ id: string; name: string }> }) {
  const [state, action] = useActionState<FormState, FormData>(savePatternAction, {});
  const [type, setType] = useState<string>(pattern?.type ?? "toy");
  const [level, setLevel] = useState<string>(pattern?.level ?? "beginner");

  return (
    <form action={action} className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      {pattern ? <input type="hidden" name="originalId" value={pattern.id} /> : null}

      <div className={`${cardClass} space-y-5`}>
        {state.error ? <Notice tone="error">{state.error}</Notice> : null}
        <label className={labelClass}>
          Схемийн нэр
          <input name="name" required defaultValue={pattern?.name} className={inputClass} />
        </label>
        {!pattern ? (
          <label className={labelClass}>
            ID (хаягт харагдана)
            <input name="id" placeholder="snoopy-dog" className={inputClass} />
            <span className={hintClass}>Латин жижиг үсэг, тоо, зураас. Хоосон орхивол автоматаар үүснэ.</span>
          </label>
        ) : (
          <p className="text-[11px] text-[#9c8c84]">ID: {pattern.id}</p>
        )}
        <label className={labelClass}>
          Тайлбар
          <textarea name="description" rows={3} defaultValue={pattern?.description} className={inputClass} />
        </label>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className={labelClass}>
            Үнэ (₮)
            <input name="price" type="number" min={0} step={500} required defaultValue={pattern?.price ?? 0} className={inputClass} />
            <span className={hintClass}>0 бол үнэгүй: хэн ч нэвтрэлгүй үзэж, татна.</span>
          </label>
          <div className={labelClass}>
            <span id="pattern-type-label">Төрөл</span>
            <DropdownSelect name="type" value={type} onChange={setType} options={typeOptions} aria-labelledby="pattern-type-label" className={inputClass} />
          </div>
          <div className={labelClass}>
            <span id="pattern-level-label">Түвшин</span>
            <DropdownSelect name="level" value={level} onChange={setLevel} options={levelOptions} aria-labelledby="pattern-level-label" className={inputClass} />
          </div>
          <label className={labelClass}>
            Хэмжээ
            <input name="size" defaultValue={pattern?.size} placeholder="Өндөр ~25 см" className={inputClass} />
          </label>
          <label className={labelClass}>
            Эх хэл
            <input name="sourceLanguage" defaultValue={pattern?.sourceLanguage ?? "Англи"} className={inputClass} />
          </label>
          <label className={labelClass}>
            Эх зохиогч
            <input name="credit" defaultValue={pattern?.credit} placeholder="@designer" className={inputClass} />
          </label>
        </div>
        <label className={labelClass}>
          Шаардлагатай материал (мөр бүрт нэг)
          <textarea
            name="materials"
            rows={5}
            defaultValue={pattern?.materials.map((item) => (item.materialId ? `${item.name} | ${item.materialId}` : item.name)).join("\n")}
            placeholder={"2.5мм дэгээ\n12мм бор товч | 12mm-bor-tovch-10"}
            className={inputClass}
          />
          <span className={hintClass}>
            Дэлгүүрийн материалтай холбох бол “Нэр | материалын ID” гэж бичнэ. ID-ууд:{" "}
            {materialOptions.map((option) => option.id).join(", ")}
          </span>
        </label>
      </div>

      <div className="space-y-6">
        <div className={cardClass}>
          <p className={labelClass}>Бүтэн схем (зураг эсвэл PDF)</p>
          {pattern ? (
            <p className="mt-2 flex items-center gap-2 text-[12px] text-[#2e7a43]">
              <FileCheck aria-hidden className="h-4 w-4" /> Файл байгаа · солих бол шинийг сонгоно
            </p>
          ) : null}
          <input name="file" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" required={!pattern} className={`${inputClass} mt-3`} />
          <span className={hintClass}>20MB хүртэл. Нийтэд нээлттэй биш газар хадгалагдана (mock: .mock-db/files, дараа нь Supabase private bucket).</span>
        </div>

        <div className={cardClass}>
          <p className={labelClass}>Нүүр зураг</p>
          <span className={hintClass}>Жагсаалтад хүн бүрт харагдана. Зөвхөн бүтээлийн зургийг оруулна, схемийн заавар орж болохгүй.</span>
          {pattern?.coverImage ? (
            <div className="relative mt-3 aspect-square w-32 overflow-hidden rounded-xl bg-[#faf7f6]">
              <Image src={pattern.coverImage} alt="" fill sizes="128px" className="object-cover" />
            </div>
          ) : null}
          <input name="cover" type="file" accept="image/jpeg,image/png,image/webp" required={!pattern} className={`${inputClass} mt-3`} />
        </div>

        <SubmitButton className={`${primaryButton} w-full py-3`} pendingText="Хадгалж байна…">
          {pattern ? "Өөрчлөлт хадгалах" : "Схем нэмэх"}
        </SubmitButton>
      </div>
    </form>
  );
}
