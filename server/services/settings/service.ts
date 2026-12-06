import "server-only";

import * as bankAccountRepo from "@/server/repository/finance/bank-account";
import * as paymentRepo from "@/server/repository/finance/payment";
import * as deliveryFeeRepo from "@/server/repository/setting/delivery-fee";
import * as siteSettingRepo from "@/server/repository/setting/site-setting";
import { transaction } from "@/server/repository/transaction";
import { socialHandle, socialLinks, type AdminDeliveryFee } from "@/types/settings";
import { districts, isAimag } from "@/types/users";

type BankAccountInput = { id?: string; bankName: string; accountNumber: string; iban: string; holderName: string };

// Анхны данс автоматаар идэвхтэй болно (сайтад данс заавал нэг байх ёстой).
export async function saveBankAccount(input: BankAccountInput) {
  const values = {
    bankName: input.bankName.trim(),
    accountNumber: input.accountNumber.replace(/\s+/g, ""),
    iban: input.iban.replace(/\s+/g, "").toUpperCase(),
    holderName: input.holderName.trim(),
  };
  if (!values.bankName || !values.accountNumber || !values.iban || !values.holderName) throw new Error("Бүх талбарыг бөглөнө үү.");
  if (!/^\d{6,20}$/.test(values.accountNumber)) throw new Error("Дансны дугаар зөвхөн тоо байна.");
  if (!/^[A-Z0-9]{6,34}$/.test(values.iban)) throw new Error("IBAN зөвхөн латин үсэг, тоо байна.");

  if (input.id) {
    if (!(await bankAccountRepo.findBankAccount(input.id))) throw new Error("Данс олдсонгүй.");
    await bankAccountRepo.updateBankAccount(input.id, values);
    return;
  }
  const active = await bankAccountRepo.findActiveBankAccount();
  await bankAccountRepo.insertBankAccount({ ...values, isActive: !active });
}

// Идэвхтэй данс солигдоход өмнөх хүлээгдэж буй төлбөрүүд өөрсдийн дансаа хадгална (fin_payment.bank_account_id).
export async function activateBankAccount(id: string) {
  await transaction(async (tx) => {
    if (!(await bankAccountRepo.findBankAccount(id, tx))) throw new Error("Данс олдсонгүй.");
    await bankAccountRepo.deactivateBankAccounts(tx);
    await bankAccountRepo.updateBankAccount(id, { isActive: true }, tx);
  });
}

export async function deleteBankAccount(id: string) {
  const account = await bankAccountRepo.findBankAccount(id);
  if (!account) return;
  if (account.isActive) throw new Error("Идэвхтэй дансыг устгах боломжгүй. Эхлээд өөр дансыг идэвхтэй болгоно уу.");
  const counts = await paymentRepo.countPaymentsPerBankAccount();
  if (counts.some((item) => item.bankAccountId === id)) throw new Error("Төлбөрт ашиглагдсан тул устгах боломжгүй.");
  await bankAccountRepo.deleteBankAccount(id);
}

// Сошиал талбарт хуудасны нэр (эсвэл бүтэн линк) ирнэ — зөвхөн өөрийн домэйны URL болгож хадгална.
export async function saveSiteSettings(input: { phone: string; address: string; facebook: string; instagram: string }) {
  const phone = input.phone.trim();
  if (phone && !/^[0-9+\s-]{8,20}$/.test(phone)) throw new Error("Утасны дугаараа зөв оруулна уу (8+ оронтой).");
  const [facebook, instagram] = [socialHandle(input.facebook), socialHandle(input.instagram)];
  if (facebook && !socialLinks.facebook.pattern.test(facebook)) throw new Error("Facebook хуудасны нэр буруу байна.");
  if (instagram && !socialLinks.instagram.pattern.test(instagram)) throw new Error("Instagram хаягийн нэр буруу байна.");
  await siteSettingRepo.saveSiteSetting({
    phone,
    address: input.address.trim(),
    facebookUrl: facebook ? socialLinks.facebook.url(facebook) : "",
    instagramUrl: instagram ? socialLinks.instagram.url(instagram) : "",
  });
}

// Бүх бүсийг нэг transaction-д. Дүүрэгт хоосон = 0 (үнэгүй хүргэлт); аймагт хоосон эсвэл 0 = null (унаагаар).
export async function saveDeliveryFees(input: AdminDeliveryFee[]) {
  const rows = input.map((item) => {
    const aimag = isAimag(item.district);
    if (!aimag && !districts.includes(item.district)) throw new Error("Дүүрэг, аймаг буруу байна.");
    if (item.fee !== null && (!Number.isInteger(item.fee) || item.fee < 0 || item.fee > 1_000_000)) throw new Error(`${item.district}: төлбөр 0–1,000,000₮ бүхэл тоо байна.`);
    return { ...item, fee: aimag ? item.fee || null : (item.fee ?? 0) };
  });
  await transaction(async (tx) => {
    for (const item of rows) await deliveryFeeRepo.saveDeliveryFee(item, tx);
  });
}
