import "server-only";

import { unstable_cache } from "next/cache";

import * as bankAccountRepo from "@/server/repository/finance/bank-account";
import * as paymentRepo from "@/server/repository/finance/payment";
import type { AdminBankAccount, BankAccount } from "@/types/settings";

// Сайтын хуудас бүр (root layout) уншдаг тул cache-тэй; админ хадгалахад bankAccountTag-аар шинэчилнэ.
export const bankAccountTag = "bank-account";

export const toBankAccount = (row: bankAccountRepo.BankAccountRow): BankAccount => ({
  id: row.id,
  bankName: row.bankName,
  accountNumber: row.accountNumber,
  iban: row.iban,
  holderName: row.holderName,
});

export const getBankAccount = unstable_cache(
  async (): Promise<BankAccount | null> => {
    const row = await bankAccountRepo.findActiveBankAccount();
    return row ? toBankAccount(row) : null;
  },
  [bankAccountTag],
  { tags: [bankAccountTag] },
);

export async function getAdminBankAccounts(): Promise<AdminBankAccount[]> {
  const [rows, counts] = await Promise.all([bankAccountRepo.listBankAccounts(), paymentRepo.countPaymentsPerBankAccount()]);
  return rows.map((row) => ({
    ...toBankAccount(row),
    isActive: row.isActive,
    paymentCount: counts.find((item) => item.bankAccountId === row.id)?.count ?? 0,
  }));
}
