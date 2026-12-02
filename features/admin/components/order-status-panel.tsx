"use client";

import { Check } from "lucide-react";
import { useState } from "react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { FieldError } from "@/components/common/field-error";
import { FormSubmitButton } from "@/components/common/form-submit-button";
import { inputClass } from "@/features/admin/components/ui";
import { useFormValidation } from "@/hooks/use-form-validation";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { changeOrderStatus, changeReadyDate } from "@/server/services/orders/admin-actions";
import { orderStatusLabel, orderStatuses, type Order, type OrderStatus } from "@/types/orders";

// Захиалгын дэлгэрэнгүйн төлөвийн алхмууд. Солихоос өмнө баталгаажуулна (захиалагчид мэдэгдэл очно).
export function OrderStatusPanel({ order }: { order: Pick<Order, "id" | "status" | "history"> }) {
  const [nextStatus, setNextStatus] = useState<OrderStatus | null>(null);
  const currentIndex = orderStatuses.findIndex((item) => item.key === order.status);

  return (
    <>
      <ol className="mt-4 space-y-2">
        {orderStatuses.map((status, index) => {
          const at = order.history.findLast((entry) => entry.status === status.key)?.at;
          const current = status.key === order.status;
          return (
            <li key={status.key}>
              <button
                type="button"
                disabled={current}
                onClick={() => setNextStatus(status.key)}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl border px-4 py-2.5 text-left text-[12px] transition",
                  current
                    ? "border-primary bg-accent font-semibold text-primary"
                    : index < currentIndex
                      ? "border-border bg-muted/50 text-muted-foreground hover:border-primary"
                      : "border-border bg-card hover:border-primary",
                )}
              >
                <span className="flex items-center gap-2">
                  {index < currentIndex || current ? <Check aria-hidden className="size-3.5" /> : <span aria-hidden className="size-3.5" />}
                  {index + 1}. {status.label}
                </span>
                {at ? <span className="text-[10px] font-normal text-muted-foreground">{formatDateTime(at)}</span> : null}
              </button>
            </li>
          );
        })}
      </ol>
      <ConfirmDialog
        title={`#${order.id} захиалгыг «${nextStatus ? orderStatusLabel(nextStatus) : ""}» болгох уу?`}
        description="Захиалагчид мэдэгдэл очно."
        confirmLabel="Солих"
        confirmVariant="default"
        action={changeOrderStatus}
        fields={{ id: String(order.id), status: nextStatus ?? "" }}
        open={!!nextStatus}
        onOpenChange={(open) => !open && setNextStatus(null)}
      />
    </>
  );
}

// Бэлэн болох огноо (Улаанбаатарын цагаар). Хадгалахад захиалагчид мэдэгдэл очно.
export function ReadyDateForm({ orderId, value }: { orderId: number; value: string }) {
  const { errors, formProps } = useFormValidation();
  return (
    <form action={changeReadyDate} {...formProps} className="mt-4">
      <input type="hidden" name="id" value={orderId} />
      <div className="flex gap-3">
        <label className="sr-only" htmlFor="readyBy">
          Бэлэн болох огноо
        </label>
        <input
          id="readyBy"
          type="date"
          name="readyBy"
          required
          defaultValue={value}
          aria-invalid={!!errors.readyBy}
          className={cn(inputClass, "mt-0")}
        />
        <FormSubmitButton pendingText="Хадгалж байна…">Хадгалах</FormSubmitButton>
      </div>
      <FieldError message={errors.readyBy} />
    </form>
  );
}
