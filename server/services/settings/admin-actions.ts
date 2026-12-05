"use server";

import { revalidateTag } from "next/cache";

import { runAdminAction, runAdminForm } from "@/server/shared/admin-action";
import { text } from "@/server/shared/form";
import { bankAccountTag } from "@/server/services/settings/queries";
import { activateBankAccount, deleteBankAccount, saveBankAccount } from "@/server/services/settings/service";
import type { FormState } from "@/types/forms";

// ---- Төлбөрийн данс ----

export async function saveBankAccountAction(_state: FormState, formData: FormData): Promise<FormState> {
  const result = await runAdminForm(async () => {
    await saveBankAccount({
      id: text(formData, "id", 60) || undefined,
      bankName: text(formData, "bankName", 80),
      accountNumber: text(formData, "accountNumber", 40),
      iban: text(formData, "iban", 40),
      holderName: text(formData, "holderName", 120),
    });
    revalidateTag(bankAccountTag);
  });
  return result ?? { ok: true };
}

export async function activateBankAccountAction(id: string) {
  await runAdminAction(async () => {
    await activateBankAccount(String(id));
    revalidateTag(bankAccountTag);
  }, "/");
}

// Ашиглагдаж буй / идэвхтэй бол UI-д товч идэвхгүй; service дахин шалгана.
export async function deleteBankAccountAction(formData: FormData): Promise<void> {
  const id = String(formData.get("id") ?? "");
  await runAdminAction(async () => {
    if (id) await deleteBankAccount(id);
    revalidateTag(bankAccountTag);
  }, "/");
}
