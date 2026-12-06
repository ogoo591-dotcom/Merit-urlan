"use client";

import { Loader2, MapPin, Phone } from "lucide-react";
import { startTransition, useActionState, useEffect, useState, type FormEvent, type ReactNode } from "react";

import { FieldError } from "@/components/common/field-error";
import { Button } from "@/components/ui/button";
import { Notice, cardClass, inputClass, labelClass } from "@/features/admin/components/ui";
import { useFormValidation } from "@/hooks/use-form-validation";
import { saveSiteSettingsAction } from "@/server/services/settings/admin-actions";
import type { FormState } from "@/types/forms";
import { socialHandle, socialLinks, type SiteSettings } from "@/types/settings";

function FacebookIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="currentColor">
      <path d="M13.5 21v-7.5h2.5l.4-3h-2.9V8.6c0-.9.3-1.5 1.5-1.5h1.5V4.4c-.3 0-1.2-.1-2.2-.1-2.2 0-3.8 1.4-3.8 3.9v2.3H8v3h2.5V21h3Z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8">
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.3" cy="6.7" r="0.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

const social = [
  { name: "facebook", label: "Facebook", icon: <FacebookIcon />, prefix: socialLinks.facebook.prefix, key: "facebookUrl" },
  { name: "instagram", label: "Instagram", icon: <InstagramIcon />, prefix: socialLinks.instagram.prefix, key: "instagramUrl" },
] as const;

const iconClass = "flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#f7e9ec] text-[#a24456]";
const sectionTitle = "text-[13px] font-semibold text-[#2f2420]";

// Холбоо барих (md_site_setting): харах горим → «Засах» → «Хадгалах» (амжилттай бол харах горим руу).
export function SiteSettingsForm({ settings }: { settings: SiteSettings }) {
  const [editing, setEditing] = useState(false);
  return editing ? (
    <SiteSettingsEditor settings={settings} onDone={() => setEditing(false)} />
  ) : (
    <SiteSettingsView settings={settings} onEdit={() => setEditing(true)} />
  );
}

function ViewRow({ icon, label, children }: { icon: ReactNode; label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className={iconClass}>{icon}</span>
      <div className="min-w-0">
        <p className="text-[11px] text-[#9c8c84]">{label}</p>
        <div className="truncate text-[13px] text-[#2f2420]">{children}</div>
      </div>
    </div>
  );
}

function SiteSettingsView({ settings, onEdit }: { settings: SiteSettings; onEdit: () => void }) {
  return (
    <section className={`${cardClass} mt-6`}>
      <div className="grid gap-5 sm:grid-cols-2">
        <ViewRow icon={<Phone aria-hidden className="size-4" />} label="Утас">
          {settings.phone || "—"}
        </ViewRow>
        <ViewRow icon={<MapPin aria-hidden className="size-4" />} label="Хаяг">
          {settings.address || "—"}
        </ViewRow>
        {social.map((item) => (
          <ViewRow key={item.name} icon={item.icon} label={item.label}>
            {settings[item.key] ? (
              <a href={settings[item.key]} target="_blank" rel="noreferrer" className="hover:text-[#a24456] hover:underline">
                {item.prefix}
                {socialHandle(settings[item.key])}
              </a>
            ) : (
              "—"
            )}
          </ViewRow>
        ))}
      </div>
      <div className="mt-6 flex justify-end">
        <Button type="button" onClick={onEdit}>
          Засах
        </Button>
      </div>
    </section>
  );
}

function SiteSettingsEditor({ settings, onDone }: { settings: SiteSettings; onDone: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveSiteSettingsAction, {});
  const { errors, formProps } = useFormValidation();
  useEffect(() => {
    if (state.ok) onDone();
  }, [state, onDone]);

  // form action-оор биш: алдаа гарсан үед React маягтыг хуучин утга руу цэвэрлэхгүй.
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => action(formData));
  };

  return (
    <form onSubmit={submit} {...formProps} className={`${cardClass} mt-6 space-y-6`}>
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}

      <div className="space-y-4">
        <p className={sectionTitle}>Холбоо барих</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>
            Утас
            <input
              name="phone"
              inputMode="tel"
              maxLength={20}
              defaultValue={settings.phone}
              placeholder="9995 9939"
              aria-invalid={!!errors.phone}
              className={inputClass}
            />
            <FieldError message={errors.phone} />
          </label>
          <label className={labelClass}>
            Хаяг
            <input
              name="address"
              maxLength={200}
              defaultValue={settings.address}
              placeholder="Улаанбаатар хот, Баянгол дүүрэг"
              aria-invalid={!!errors.address}
              className={inputClass}
            />
            <FieldError message={errors.address} />
          </label>
        </div>
      </div>

      <div className="space-y-4">
        <p className={sectionTitle}>Сошиал сүлжээ</p>
        {social.map((item) => (
          <label key={item.name} className="flex items-center gap-3">
            <span className={iconClass}>{item.icon}</span>
            <span className="sr-only">{item.label}</span>
            <span className="flex flex-1 items-center overflow-hidden rounded-xl border border-[#eadfd5] bg-white focus-within:border-[#a24456]">
              <span className="shrink-0 border-r border-[#eadfd5] bg-[#faf6f3] px-3 py-2.5 text-[12px] text-[#9c8c84]">{item.prefix}</span>
              <input
                name={item.name}
                maxLength={300}
                defaultValue={settings[item.key] ? socialHandle(settings[item.key]) : ""}
                placeholder="хуудасны нэр"
                autoCapitalize="none"
                spellCheck={false}
                className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-[12px] text-[#2f2420] outline-none"
              />
            </span>
          </label>
        ))}
      </div>

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone} disabled={pending}>
          Болих
        </Button>
        <Button type="submit" disabled={pending}>
          {pending ? <Loader2 aria-hidden className="animate-spin" /> : null}
          Хадгалах
        </Button>
      </div>
    </form>
  );
}
