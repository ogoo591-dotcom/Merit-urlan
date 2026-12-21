import "server-only";

import { unstable_cache } from "next/cache";

import * as bankAccountRepo from "@/server/repository/finance/bank-account";
import * as paymentRepo from "@/server/repository/finance/payment";
import * as deliveryFeeRepo from "@/server/repository/setting/delivery-fee";
import * as siteSettingRepo from "@/server/repository/setting/site-setting";
import type { DeliveryFees } from "@/types/orders";
import { emptySiteSettings, type AdminBankAccount, type AdminDeliveryFee, type BankAccount, type SiteSettings } from "@/types/settings";
import { deliveryAreas, isAimag } from "@/types/users";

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

// Холбоо барих тохиргоо — root layout уншдаг тул cache-тэй; админ хадгалахад siteSettingsTag-аар шинэчилнэ.
export const siteSettingsTag = "site-settings";

export const getSiteSettings = unstable_cache(
  async (): Promise<SiteSettings> => {
    const row = await siteSettingRepo.findSiteSetting();
    if (!row) return emptySiteSettings;
    return { phone: row.phone, address: row.address, facebookUrl: row.facebookUrl, instagramUrl: row.instagramUrl };
  },
  [siteSettingsTag],
  { tags: [siteSettingsTag] },
);

// Cron (api/cron/db-keepalive): Supabase Free 7 хоног идэвхгүй бол pause хийдэг тул cache-гүй бодит хүснэгт уншина.
export async function pingDatabase(): Promise<void> {
  await siteSettingRepo.findSiteSetting();
}

// Хүргэлтийн төлбөр (checkout, профайл, захиалгын урьдчилсан шалгалт) — админ хадгалахад deliveryFeesTag-аар шинэчилнэ.
// Захиалга үүсгэхэд (createOrder) cache биш, transaction дотор DB-ээс дахин уншина.
export const deliveryFeesTag = "delivery-fees";

export const getDeliveryFees = unstable_cache(
  async (): Promise<DeliveryFees> => {
    const rows = await deliveryFeeRepo.listDeliveryFees();
    return Object.fromEntries(rows.filter((row) => row.isActive).map((row) => [row.district, row.fee]));
  },
  [deliveryFeesTag],
  { tags: [deliveryFeesTag] },
);

// Кодын дүүрэг бүрт нэг мөр (DB-д мөргүй бол хаалттай, 0₮).
export async function getAdminDeliveryFees(): Promise<AdminDeliveryFee[]> {
  const rows = await deliveryFeeRepo.listDeliveryFees();
  return deliveryAreas.map((district) => {
    const row = rows.find((item) => item.district === district);
    return row ? { district, fee: row.fee, isActive: row.isActive } : { district, fee: isAimag(district) ? null : 0, isActive: false };
  });
}
