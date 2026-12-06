// Хэрэглэгчийн профайл (md_person + үндсэн md_address). Имэйл нь md_user-ээс (засахгүй).
export type GeoPoint = { lat: number; lng: number };
export type DeliveryAddress = { district: string; khoroo: string; detail: string; location?: GeoPoint | null };

export type Profile = {
  email: string;
  lastName: string;
  firstName: string;
  phone: string;
  address: DeliveryAddress | null;
};

// Улаанбаатарын дүүргүүд.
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
];

// Орон нутаг: district = «<нэр> аймаг» (Сүхбаатар дүүрэгтэй давхцахгүй), khoroo = сум/хот, байршил заавал биш.
export const aimags = [
  "Архангай",
  "Баян-Өлгий",
  "Баянхонгор",
  "Булган",
  "Говь-Алтай",
  "Говьсүмбэр",
  "Дархан-Уул",
  "Дорноговь",
  "Дорнод",
  "Дундговь",
  "Завхан",
  "Орхон",
  "Өвөрхангай",
  "Өмнөговь",
  "Сүхбаатар",
  "Сэлэнгэ",
  "Төв",
  "Увс",
  "Ховд",
  "Хөвсгөл",
  "Хэнтий",
].map((name) => `${name} аймаг`);

// Хүргэлтийн бүх бүс (md_delivery_fee-ийн мөрүүд, админы хүснэгтийн дараалал).
export const deliveryAreas = [...districts, ...aimags];
export const isAimag = (district: string) => aimags.includes(district);

// Хуучин хаяг (орон нутаг хаалттай байх үеийн) — аймаггүй тул дахин сонгуулна.
export const COUNTRYSIDE = "Орон нутаг";
export type DeliveryRegion = "ub" | "countryside";
export const addressRegion = (address: DeliveryAddress | null | undefined): DeliveryRegion =>
  address && (address.district === COUNTRYSIDE || isAimag(address.district)) ? "countryside" : "ub";

// Монголын хилийн тэгш өнцөгт — гаднах эсвэл буруу утгыг null болгоно (6 орон ≈ 10 см).
export function cleanGeoPoint(raw: unknown): GeoPoint | null {
  if (!raw || typeof raw !== "object") return null;
  const { lat, lng } = raw as Record<string, unknown>;
  if (lat === null || lat === undefined || lat === "" || lng === null || lng === undefined || lng === "") return null;
  const [y, x] = [Number(lat), Number(lng)];
  if (!Number.isFinite(y) || !Number.isFinite(x) || y < 41.5 || y > 52.2 || x < 87.7 || x > 120) return null;
  return { lat: Math.round(y * 1e6) / 1e6, lng: Math.round(x * 1e6) / 1e6 };
}

export const googleMapsUrl = (point: GeoPoint) => `https://www.google.com/maps/search/?api=1&query=${point.lat},${point.lng}`;

export const phonePattern = /^[0-9+\s-]{8,}$/;

export function profileFullName(profile: Pick<Profile, "lastName" | "firstName">) {
  return [profile.lastName, profile.firstName].filter(Boolean).join(" ");
}
