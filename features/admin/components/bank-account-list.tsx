"use client";

import { CircleCheck, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useState, useTransition } from "react";

import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BankAccountDialog } from "@/features/admin/components/bank-account-dialog";
import { cardClass } from "@/features/admin/components/ui";
import { cn } from "@/lib/utils";
import { activateBankAccountAction, deleteBankAccountAction } from "@/server/services/settings/admin-actions";
import type { AdminBankAccount } from "@/types/settings";

const rowGrid = "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:grid-cols-[minmax(0,1fr)_160px_64px_96px_36px]";

// Тохиргоо → Төлбөрийн данс. Идэвхтэй данс нь төлбөрийн цонх, footer-т харагдана.
export function BankAccountList({ accounts }: { accounts: AdminBankAccount[] }) {
  return (
    <section className="mt-6">
      <h2 className="text-[14px] font-semibold text-[#2f2420]">Төлбөрийн данс</h2>
      {accounts.length ? (
        <div className={`${cardClass} mt-3 overflow-hidden p-0`}>
          <div className={`${rowGrid} hidden border-b border-[#f1ebe5] px-4 py-3 text-[11px] font-medium text-[#9c8c84] sm:grid`}>
            <span>Данс</span>
            <span>IBAN</span>
            <span className="text-right">Төлбөр</span>
            <span>Төлөв</span>
            <span />
          </div>
          <ul className="divide-y divide-[#f1ebe5]">
            {accounts.map((account) => (
              <BankAccountRow key={account.id} account={account} />
            ))}
          </ul>
        </div>
      ) : (
        <div className={`${cardClass} mt-3 py-14 text-center text-[12px] text-[#7a6b63]`}>
          Данс алга. Данс нэмэх хүртэл хэрэглэгч төлбөр төлөх боломжгүй.
        </div>
      )}
    </section>
  );
}

function BankAccountRow({ account }: { account: AdminBankAccount }) {
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const [pending, startTransition] = useTransition();
  const blocked = account.isActive
    ? "Идэвхтэй дансыг устгах боломжгүй. Эхлээд өөр дансыг идэвхтэй болгоно уу."
    : account.paymentCount
      ? "Төлбөрт ашиглагдсан тул устгах боломжгүй."
      : null;

  return (
    <li className={cn(rowGrid, "px-4 py-3 text-[12px]", !account.isActive && "bg-[#fbf8f6]")}>
      <div className="min-w-0">
        <p className="truncate font-semibold">
          {account.bankName} · {account.accountNumber}
        </p>
        <p className="truncate text-[11px] text-[#9c8c84]">
          {account.holderName}
          <span className="sm:hidden"> · IBAN {account.iban}</span>
        </p>
      </div>
      <span className="hidden truncate tabular-nums sm:block">{account.iban}</span>
      <span className="hidden text-right tabular-nums sm:block">{account.paymentCount}</span>
      <span
        className={cn(
          "hidden w-fit rounded-full px-2.5 py-1 text-[10px] font-semibold sm:inline-flex",
          account.isActive ? "bg-[#e3f2e6] text-[#2e7a43]" : "bg-[#efe9e4] text-[#7a6b63]",
        )}
      >
        {account.isActive ? "Идэвхтэй" : "Идэвхгүй"}
      </span>

      <div className="flex justify-end">
        <DropdownMenu>
          <DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`${account.accountNumber} — үйлдэл`} disabled={pending} />}>
            <MoreHorizontal aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-52 text-[12px]">
            <DropdownMenuItem onClick={() => setDialog("edit")}>
              <Pencil aria-hidden /> Засах
            </DropdownMenuItem>
            {!account.isActive ? (
              <DropdownMenuItem onClick={() => startTransition(() => activateBankAccountAction(account.id))}>
                <CircleCheck aria-hidden /> Идэвхтэй болгох
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem variant="destructive" disabled={!!blocked} onClick={() => setDialog("delete")}>
                <Trash2 aria-hidden /> Устгах
              </DropdownMenuItem>
              {blocked ? <DropdownMenuLabel className="max-w-56 pt-0 text-[11px] leading-snug font-normal text-[#9c8c84]">{blocked}</DropdownMenuLabel> : null}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <BankAccountDialog account={account} open={dialog === "edit"} onOpenChange={(open) => setDialog(open ? "edit" : null)} />
      {!blocked ? (
        <ConfirmDialog
          title="Данс устгах уу?"
          description={`«${account.bankName} ${account.accountNumber}» устгана. Буцаах боломжгүй.`}
          action={deleteBankAccountAction}
          fields={{ id: account.id }}
          open={dialog === "delete"}
          onOpenChange={(open) => setDialog(open ? "delete" : null)}
        />
      ) : null}
    </li>
  );
}
