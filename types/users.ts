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

// Улаанбаатарын дүүргүүд. Орон нутгийн хүргэлт одоогоор хаалттай (хуучин хаягт district = COUNTRYSIDE байж болно).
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

export const COUNTRYSIDE = "Орон нутаг";
export type DeliveryRegion = "ub" | "countryside";
export const addressRegion = (address: DeliveryAddress | null | undefined): DeliveryRegion =>
  address?.district === COUNTRYSIDE ? "countryside" : "ub";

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
