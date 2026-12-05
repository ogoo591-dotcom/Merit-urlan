"use client";

import { Loader2, Truck } from "lucide-react";
import { startTransition, useActionState } from "react";
import type { FormEvent } from "react";

import { FieldError } from "@/components/common/field-error";
import { AddressFields } from "@/features/checkout/components/address-fields";
import { useFormValidation } from "@/hooks/use-form-validation";
import { updateProfile, type ProfileState } from "@/server/services/users/actions";
import type { Profile } from "@/types/users";

const inputClass =
  "w-full rounded-[14px] border border-[#eadfd5] bg-white px-4 py-3 text-[13px] text-[#2f2420] outline-none transition focus:border-[#a24456] aria-invalid:border-destructive";
const labelClass = "mb-2 block text-[12px] font-semibold text-[#2f2420]";
const required = <span className="text-[#a24456]">*</span>;

export function ProfileForm({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(updateProfile, {});
  const { errors, formProps } = useFormValidation();

  // form action-оор биш: React амжилт/алдааны дараа маягтыг хуучин утга руу цэвэрлэхгүй.
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => action(formData));
  };

  return (
    <form onSubmit={submit} {...formProps} className="mt-8 space-y-6 rounded-[24px] border border-[#eadfd5] bg-white p-6 sm:p-8">
      {state.error ? <p role="alert" className="rounded-xl bg-[#fbeaea] px-4 py-3 text-[12px] text-[#a33a3a]">{state.error}</p> : null}

      <div>
        <span className={labelClass}>Имэйл</span>
        <p className="rounded-[14px] bg-[#faf6f3] px-4 py-3 text-[13px] text-[#7a6b63]">{profile.email || "—"}</p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="profile-lastName" className={labelClass}>Овог</label>
          <input id="profile-lastName" name="lastName" maxLength={60} autoComplete="family-name" defaultValue={profile.lastName} className={inputClass} />
        </div>
        <div>
          <label htmlFor="profile-firstName" className={labelClass}>Нэр {required}</label>
          <input
            id="profile-firstName"
            name="firstName"
            required
            maxLength={60}
            autoComplete="given-name"
            aria-invalid={!!errors.firstName}
            defaultValue={profile.firstName}
            className={inputClass}
          />
          <FieldError message={errors.firstName} />
        </div>
      </div>

      <div className="sm:max-w-[calc(50%-10px)]">
        <label htmlFor="profile-phone" className={labelClass}>Утас</label>
        <input
          id="profile-phone"
          name="phone"
          inputMode="tel"
          autoComplete="tel"
          pattern="[0-9+\s\-]{8,}"
          aria-invalid={!!errors.phone}
          defaultValue={profile.phone}
          placeholder="9911 2233"
          className={inputClass}
        />
        <FieldError message={errors.phone} />
      </div>

      <div className="space-y-4 rounded-[20px] bg-[#faf6f3] p-5">
        <p className="flex items-center gap-2 text-[12px] font-semibold text-[#2f2420]">
          <Truck aria-hidden className="h-4 w-4 text-[#a24456]" /> Хүргэлтийн хаяг
        </p>
        <AddressFields value={profile.address} idPrefix="profile" required={false} errors={errors} />
      </div>

      <div className="flex items-center justify-end gap-4">
        {state.ok && !pending ? <p role="status" className="text-[12px] text-[#2e7a43]">Хадгалагдлаа</p> : null}
        <button
          type="submit"
          disabled={pending}
          className="flex items-center gap-2 rounded-2xl bg-[#3d302c] px-8 py-3.5 text-[13px] font-semibold text-white transition hover:bg-[#2f2420] disabled:opacity-60"
        >
          {pending ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : null}
          Хадгалах
        </button>
      </div>
    </form>
  );
}
