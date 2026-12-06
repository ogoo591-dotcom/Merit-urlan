"use client";

import { Loader2, Truck } from "lucide-react";
import { startTransition, useActionState, useEffect, useState } from "react";
import type { FormEvent } from "react";

import { FieldError } from "@/components/common/field-error";
import { AddressFields } from "@/features/checkout/components/address-fields";
import { useFormValidation } from "@/hooks/use-form-validation";
import { updateProfile, type ProfileState } from "@/server/services/users/actions";
import { formatOrderAddress } from "@/types/orders";
import type { DeliveryFees } from "@/types/orders";
import type { Profile } from "@/types/users";

const inputClass =
  "w-full rounded-[14px] border border-[#eadfd5] bg-white px-4 py-3 text-[13px] text-[#2f2420] outline-none transition focus:border-[#a24456] aria-invalid:border-destructive";
const labelClass = "mb-2 block text-[12px] font-semibold text-[#2f2420]";
const required = <span className="text-[#a24456]">*</span>;
const valueClass = "rounded-[14px] bg-[#faf6f3] px-4 py-3 text-[13px] text-[#2f2420]";
const cardClass = "space-y-6 rounded-[24px] border border-[#eadfd5] bg-white p-6 sm:p-8";
const primaryButton =
  "flex items-center gap-2 rounded-2xl bg-[#3d302c] px-8 py-3.5 text-[13px] font-semibold text-white transition hover:bg-[#2f2420] disabled:opacity-60";
const secondaryButton =
  "rounded-2xl border border-[#e3d6cb] bg-white px-6 py-3.5 text-[13px] font-semibold text-[#2f2420] transition hover:border-[#a24456] hover:text-[#a24456] disabled:opacity-60";

// Бөглөсөн профайл эхлээд харах горимд («Засах»), хоосон бол шууд маягт. Хадгалмагц харах горим руу буцна.
export function ProfileForm({ profile, deliveryFees }: { profile: Profile; deliveryFees: DeliveryFees }) {
  const [editing, setEditing] = useState(!profile.firstName);
  return editing ? (
    <ProfileEditor profile={profile} deliveryFees={deliveryFees} onCancel={profile.firstName ? () => setEditing(false) : undefined} onSaved={() => setEditing(false)} />
  ) : (
    <ProfileView profile={profile} onEdit={() => setEditing(true)} />
  );
}

function ProfileView({ profile, onEdit }: { profile: Profile; onEdit: () => void }) {
  return (
    <div className={cardClass}>
      <div>
        <span className={labelClass}>Имэйл</span>
        <p className={`${valueClass} text-[#7a6b63]`}>{profile.email || "—"}</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <span className={labelClass}>Овог</span>
          <p className={valueClass}>{profile.lastName || "—"}</p>
        </div>
        <div>
          <span className={labelClass}>Нэр</span>
          <p className={valueClass}>{profile.firstName || "—"}</p>
        </div>
      </div>
      <div className="sm:max-w-[calc(50%-10px)]">
        <span className={labelClass}>Утас</span>
        <p className={valueClass}>{profile.phone || "—"}</p>
      </div>
      <div>
        <span className={`${labelClass} flex items-center gap-2`}>
          <Truck aria-hidden className="h-4 w-4 text-[#a24456]" /> Хүргэлтийн хаяг
        </span>
        <p className={valueClass}>{profile.address ? formatOrderAddress(profile.address) : "—"}</p>
      </div>
      <div className="flex justify-end">
        <button type="button" onClick={onEdit} className={primaryButton}>
          Засах
        </button>
      </div>
    </div>
  );
}

function ProfileEditor({
  profile,
  deliveryFees,
  onCancel,
  onSaved,
}: {
  profile: Profile;
  deliveryFees: DeliveryFees;
  onCancel?: () => void;
  onSaved: () => void;
}) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(updateProfile, {});
  const { errors, formProps } = useFormValidation();
  useEffect(() => {
    if (state.ok) onSaved();
  }, [state, onSaved]);

  // form action-оор биш: React амжилт/алдааны дараа маягтыг хуучин утга руу цэвэрлэхгүй.
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => action(formData));
  };

  return (
    <form onSubmit={submit} {...formProps} className={cardClass}>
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
        <AddressFields value={profile.address} idPrefix="profile" required={false} errors={errors} deliveryFees={deliveryFees} />
      </div>

      <div className="flex items-center justify-end gap-3">
        {onCancel ? (
          <button type="button" onClick={onCancel} disabled={pending} className={secondaryButton}>
            Болих
          </button>
        ) : null}
        <button type="submit" disabled={pending} className={primaryButton}>
          {pending ? <Loader2 aria-hidden className="h-4 w-4 animate-spin" /> : null}
          Хадгалах
        </button>
      </div>
    </form>
  );
}
