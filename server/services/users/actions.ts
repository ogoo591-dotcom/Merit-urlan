"use server";

import { auth } from "@clerk/nextjs/server";
import { revalidatePath } from "next/cache";

import { saveDeliveryDetails, saveProfile } from "@/server/services/users/service";
import { cleanGeoPoint, deliveryAreas, isAimag, phonePattern, type DeliveryAddress } from "@/types/users";

export type ProfileState = { ok?: boolean; error?: string };

function cleanAddress(raw: Partial<Record<keyof DeliveryAddress, unknown>> | undefined): DeliveryAddress {
  const value = (input: unknown, max: number) => String(input ?? "").trim().slice(0, max);
  const district = value(raw?.district, 60);
  return {
    district,
    khoroo: value(raw?.khoroo, 40),
    detail: value(raw?.detail, 400),
    location: isAimag(district) ? null : cleanGeoPoint(raw?.location),
  };
}

const isCompleteAddress = (address: DeliveryAddress) => deliveryAreas.includes(address.district) && Boolean(address.detail);

export async function updateProfile(_state: ProfileState, formData: FormData): Promise<ProfileState> {
  const { userId } = await auth();
  if (!userId) return { error: "Нэвтэрнэ үү." };

  const field = (name: string, max: number) => String(formData.get(name) ?? "").trim().slice(0, max);
  const input = { lastName: field("lastName", 60), firstName: field("firstName", 60), phone: field("phone", 20) };
  if (!input.firstName) return { error: "Нэрээ бөглөнө үү." };
  if (input.phone && !phonePattern.test(input.phone)) return { error: "Утасны дугаараа зөв оруулна уу (8+ оронтой)." };

  // Хаяг заавал биш, гэхдээ бөглөвөл дүүрэг, дэлгэрэнгүй хоёулаа хэрэгтэй.
  const address = cleanAddress({
    district: formData.get("district"),
    khoroo: formData.get("khoroo"),
    detail: formData.get("detail"),
    location: { lat: formData.get("lat"), lng: formData.get("lng") },
  });
  const hasAddress = Boolean(address.district || address.khoroo || address.detail);
  if (hasAddress && !isCompleteAddress(address)) return { error: "Хүргэлтийн хаягийн дүүрэг/аймаг, дэлгэрэнгүйг бөглөнө үү." };

  try {
    await saveProfile(userId, { ...input, address: hasAddress ? address : null });
  } catch (error) {
    console.error("Профайл хадгалахад алдаа", error);
    return { error: "Хадгалж чадсангүй. Дахин оролдоно уу." };
  }
  // Харах горим болон checkout-ийн урьдчилан бөглөлт шинэ утгаа авна.
  revalidatePath("/account/profile");
  revalidatePath("/checkout");
  return { ok: true };
}

// Checkout: захиалгын мэдээллээс утас, хаягийг профайлд хадгална. Алдаа захиалгыг саатуулахгүй.
export async function saveCheckoutDetails(input: { phone: string; address: DeliveryAddress }): Promise<void> {
  const { userId } = await auth();
  if (!userId) return;
  const phone = String(input.phone ?? "").trim().slice(0, 20);
  const address = cleanAddress(input.address);
  if (!phonePattern.test(phone) || !isCompleteAddress(address)) return;
  await saveDeliveryDetails(userId, { phone, address }).catch((error) => console.error("Checkout-ийн хаяг хадгалахад алдаа", error));
}
