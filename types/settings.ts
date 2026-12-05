// Төлбөр хүлээн авах данс (админ → Тохиргоо). Төлбөрийн цонх, footer, санал хүсэлтийн цонхонд харагдана.
export type BankAccount = {
  id: string;
  bankName: string;
  accountNumber: string;
  iban: string;
  holderName: string;
};

export type AdminBankAccount = BankAccount & { isActive: boolean; paymentCount: number };
