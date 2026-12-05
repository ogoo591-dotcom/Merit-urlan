import "server-only";

import * as bankAccountRepo from "@/server/repository/finance/bank-account";
import * as paymentRepo from "@/server/repository/finance/payment";
import { transaction } from "@/server/repository/transaction";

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
