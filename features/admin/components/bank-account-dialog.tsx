"use client";

import { useActionState, useCallback, useEffect, useState, type ComponentProps } from "react";

import { FieldError } from "@/components/common/field-error";
import { FormSubmitButton } from "@/components/common/form-submit-button";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useFormValidation } from "@/hooks/use-form-validation";
import { Notice, dialogFooterClass, dialogHeaderClass, inputClass, labelClass } from "@/features/admin/components/ui";
import { saveBankAccountAction } from "@/server/services/settings/admin-actions";
import type { FormState } from "@/types/forms";
import type { BankAccount } from "@/types/settings";

// Төлбөрийн данс нэмэх / засах. trigger-гүй бол open/onOpenChange-ээр (мөрийн ⋯ цэснээс) нээнэ.
export function BankAccountDialog({
  trigger,
  account,
  open: openProp,
  onOpenChange,
}: {
  trigger?: ComponentProps<typeof Button>;
  account?: BankAccount;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  const [ownOpen, setOwnOpen] = useState(false);
  const open = openProp ?? ownOpen;
  const setOpen = onOpenChange ?? setOwnOpen;
  const close = useCallback(() => setOpen(false), [setOpen]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger ? <DialogTrigger render={<Button {...trigger} />} /> : null}
      <DialogContent className="sm:max-w-md">
        <DialogHeader className={dialogHeaderClass}>
          <DialogTitle>{account ? `${account.bankName} ${account.accountNumber}` : "Шинэ данс"}</DialogTitle>
        </DialogHeader>
        <BankAccountForm account={account} onSuccess={close} />
      </DialogContent>
    </Dialog>
  );
}

function BankAccountForm({ account, onSuccess }: { account?: BankAccount; onSuccess: () => void }) {
  const [state, action] = useActionState<FormState, FormData>(saveBankAccountAction, {});
  const { errors, formProps } = useFormValidation();
  useEffect(() => {
    if (state.ok) onSuccess();
  }, [state, onSuccess]);

  return (
    <form action={action} {...formProps} className="space-y-5">
      {account ? <input type="hidden" name="id" value={account.id} /> : null}
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      <label className={labelClass}>
        Банкны нэр
        <input name="bankName" required maxLength={80} defaultValue={account?.bankName} placeholder="Хаан банк" aria-invalid={!!errors.bankName} className={inputClass} />
        <FieldError message={errors.bankName} />
      </label>
      <label className={labelClass}>
        Дансны дугаар
        <input
          name="accountNumber"
          required
          maxLength={40}
          inputMode="numeric"
          defaultValue={account?.accountNumber}
          aria-invalid={!!errors.accountNumber}
          className={inputClass}
        />
        <FieldError message={errors.accountNumber} />
      </label>
      <label className={labelClass}>
        IBAN
        <input name="iban" required maxLength={40} defaultValue={account?.iban} aria-invalid={!!errors.iban} className={inputClass} />
        <FieldError message={errors.iban} />
      </label>
      <label className={labelClass}>
        Данс эзэмшигчийн нэр
        <input name="holderName" required maxLength={120} defaultValue={account?.holderName} aria-invalid={!!errors.holderName} className={inputClass} />
        <FieldError message={errors.holderName} />
      </label>
      <DialogFooter className={dialogFooterClass}>
        <FormSubmitButton pendingText="Хадгалж байна…">{account ? "Хадгалах" : "Нэмэх"}</FormSubmitButton>
      </DialogFooter>
    </form>
  );
}
