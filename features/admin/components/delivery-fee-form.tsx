"use client";

import { Loader2 } from "lucide-react";
import { startTransition, useActionState, useEffect, useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Notice, StatusPill, cardClass } from "@/features/admin/components/ui";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { saveDeliveryFeesAction } from "@/server/services/settings/admin-actions";
import type { FormState } from "@/types/forms";
import type { AdminDeliveryFee } from "@/types/settings";

const rowGrid = "grid grid-cols-[minmax(0,1fr)_140px_110px] items-center gap-4 px-4";
const headClass = `${rowGrid} border-b border-[#f1ebe5] py-3 text-[11px] font-medium text-[#9c8c84]`;

// Хүргэлтийн төлбөр дүүргээр (md_delivery_fee): харах горим → «Засах» → «Хадгалах». Хаалттай дүүрэгт checkout цааш явахгүй.
export function DeliveryFeeForm({ fees }: { fees: AdminDeliveryFee[] }) {
  const [editing, setEditing] = useState(false);
  return editing ? <DeliveryFeeEditor fees={fees} onDone={() => setEditing(false)} /> : <DeliveryFeeView fees={fees} onEdit={() => setEditing(true)} />;
}

function DeliveryFeeView({ fees, onEdit }: { fees: AdminDeliveryFee[]; onEdit: () => void }) {
  return (
    <section className={`${cardClass} mt-6 overflow-hidden p-0`}>
      <div className={headClass}>
        <span>Дүүрэг</span>
        <span className="text-right">Төлбөр</span>
        <span>Төлөв</span>
      </div>
      <ul className="divide-y divide-[#f1ebe5]">
        {fees.map((item) => (
          <li key={item.district} className={cn(rowGrid, "py-3 text-[12px]", !item.isActive && "bg-[#fbf8f6] text-[#9c8c84]")}>
            <span className="font-medium">{item.district}</span>
            <span className="text-right tabular-nums">{item.isActive ? (item.fee ? formatPrice(item.fee) : "Үнэгүй") : "—"}</span>
            <StatusPill className={item.isActive ? "bg-[#e3f2e6] text-[#2e7a43]" : "bg-[#efe9e4] text-[#7a6b63]"}>
              {item.isActive ? "Хүргэнэ" : "Хаалттай"}
            </StatusPill>
          </li>
        ))}
      </ul>
      <div className="flex justify-end border-t border-[#f1ebe5] px-4 py-4">
        <Button type="button" onClick={onEdit}>
          Засах
        </Button>
      </div>
    </section>
  );
}

function DeliveryFeeEditor({ fees, onDone }: { fees: AdminDeliveryFee[]; onDone: () => void }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveDeliveryFeesAction, {});
  const [active, setActive] = useState(() => fees.map((item) => item.isActive));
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
    <form onSubmit={submit} noValidate className={`${cardClass} mt-6 overflow-hidden p-0`}>
      {state.error ? (
        <div className="px-4 pt-4">
          <Notice tone="error">{state.error}</Notice>
        </div>
      ) : null}
      <div className={headClass}>
        <span>Дүүрэг</span>
        <span className="text-right">Төлбөр (₮)</span>
        <span>Хүргэх</span>
      </div>
      <ul className="divide-y divide-[#f1ebe5]">
        {fees.map((item, index) => (
          <li key={item.district} className={cn(rowGrid, "py-2.5 text-[12px]", !active[index] && "bg-[#fbf8f6]")}>
            <label htmlFor={`fee-${index}`} className={cn("font-medium", !active[index] && "text-[#9c8c84]")}>
              {item.district}
            </label>
            <input
              id={`fee-${index}`}
              name={`fee-${index}`}
              type="number"
              min={0}
              max={1_000_000}
              inputMode="numeric"
              defaultValue={item.fee}
              disabled={!active[index]}
              className="w-full rounded-xl border border-[#eadfd5] bg-white px-3 py-2 text-right text-[12px] tabular-nums text-[#2f2420] outline-none transition focus:border-[#a24456] disabled:bg-transparent disabled:text-[#c4b8b0]"
            />
            <label className="flex cursor-pointer items-center gap-2 text-[12px] text-[#4a3b35]">
              <input
                type="checkbox"
                name={`active-${index}`}
                checked={active[index]}
                onChange={(event) => setActive((list) => list.map((value, i) => (i === index ? event.target.checked : value)))}
                className="size-4 accent-[#a24456]"
              />
              {active[index] ? "Тийм" : "Үгүй"}
            </label>
            {/* disabled input илгээгдэхгүй тул хаалттай дүүргийн төлбөрийг хадгална. */}
            {!active[index] ? <input type="hidden" name={`fee-${index}`} value={item.fee} /> : null}
          </li>
        ))}
      </ul>
      <div className="flex justify-end gap-2 border-t border-[#f1ebe5] px-4 py-4">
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
