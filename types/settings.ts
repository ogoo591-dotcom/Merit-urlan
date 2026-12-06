// Төлбөр хүлээн авах данс (админ → Тохиргоо). Төлбөрийн цонх, footer, санал хүсэлтийн цонхонд харагдана.
export type BankAccount = {
  id: string;
  bankName: string;
  accountNumber: string;
  iban: string;
  holderName: string;
};

export type AdminBankAccount = BankAccount & { isActive: boolean; paymentCount: number };

// Холбоо барих тохиргоо (md_site_setting). Хоосон утгатай линк, товч сайтад гарахгүй.
export type SiteSettings = {
  phone: string;
  address: string;
  facebookUrl: string;
  instagramUrl: string;
};

export const emptySiteSettings: SiteSettings = { phone: "", address: "", facebookUrl: "", instagramUrl: "" };

// Админ зөвхөн хуудасны нэр бичнэ; DB-д бүтэн URL. Бүтэн линк буулгасан ч нэрийг нь салгана.
export const socialLinks = {
  facebook: { prefix: "facebook.com/", url: (handle: string) => `https://www.facebook.com/${handle}`, pattern: /^(?!profile\.php$)[A-Za-z0-9.\-_]{2,100}$/ },
  instagram: { prefix: "instagram.com/", url: (handle: string) => `https://www.instagram.com/${handle}/`, pattern: /^[A-Za-z0-9._]{1,30}$/ },
} as const;

export function socialHandle(value: string) {
  return value
    .trim()
    .replace(/^(https?:\/\/)?((www|m)\.)?(facebook|instagram)\.com\//i, "")
    .replace(/^@/, "")
    .replace(/[/?#].*$/, "");
}

// facebook.com/meriturlan → m.me/meriturlan (утсан дээр Messenger апп шууд нээгдэнэ).
export function messengerUrl(facebookUrl: string) {
  const handle = facebookUrl ? socialHandle(facebookUrl) : "";
  return handle && socialLinks.facebook.pattern.test(handle) ? `https://m.me/${handle}` : "";
}

// «9995 9939» → «+97699959939» (8 оронтой бол Монголын код нэмнэ).
export function phoneTel(phone: string) {
  const digits = phone.replace(/[^\d+]/g, "");
  return /^\d{8}$/.test(digits) ? `+976${digits}` : digits;
}

// Чатын товч (Messenger цонх, «Чатаар холбогдох»): Facebook хуудасны Messenger, болохгүй бол хуудас өөрөө.
export const chatUrl = (settings: SiteSettings) => messengerUrl(settings.facebookUrl) || settings.facebookUrl;

// Админы хүргэлтийн тохиргооны мөр (types/users deliveryAreas бүрт нэг). fee null = аймагт үнэгүй, унаагаар.
export type AdminDeliveryFee = { district: string; fee: number | null; isActive: boolean };
