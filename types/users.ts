// Хэрэглэгчийн профайл (md_person + үндсэн md_address). Имэйл нь md_user-ээс (засахгүй).
export type DeliveryAddress = { district: string; khoroo: string; detail: string };

export type Profile = {
  email: string;
  lastName: string;
  firstName: string;
  phone: string;
  address: DeliveryAddress | null;
};

export const districts = [
  "Баянзүрх",
  "Баянгол",
  "Сонгинохайрхан",
  "Сүхбаатар",
  "Хан-Уул",
  "Чингэлтэй",
  "Налайх",
  "Багануур",
  "Багахангай",
  "Орон нутаг",
];

export const phonePattern = /^[0-9+\s-]{8,}$/;

export function profileFullName(profile: Pick<Profile, "lastName" | "firstName">) {
  return [profile.lastName, profile.firstName].filter(Boolean).join(" ");
}
