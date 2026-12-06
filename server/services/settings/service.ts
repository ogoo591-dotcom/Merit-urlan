import "server-only";

import * as bankAccountRepo from "@/server/repository/finance/bank-account";
import * as paymentRepo from "@/server/repository/finance/payment";
import * as siteSettingRepo from "@/server/repository/setting/site-setting";
import { transaction } from "@/server/repository/transaction";
import { socialHandle, socialLinks } from "@/types/settings";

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
