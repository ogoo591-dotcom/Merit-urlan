import "server-only";

import * as addressRepo from "@/server/repository/user/address";
import * as personRepo from "@/server/repository/user/person";
import * as userRepo from "@/server/repository/user/user";
import { syncUser } from "@/server/services/users/service";
import type { Profile } from "@/types/users";

// Профайл хуудас, checkout-ийн урьдчилан бөглөх утга. md_user байхгүй бол (webhook хоцорсон) Clerk-ээс татна.
export async function getMyProfile(userId: string): Promise<Profile> {
  const [user, person] = await Promise.all([
    userRepo.findUserById(userId).then((row) => row ?? syncUser(userId).catch(() => null)),
    personRepo.findPersonByUserId(userId),
  ]);
  const address = person ? await addressRepo.findDefaultAddress(person.id) : null;
  return {
    email: user?.email ?? "",
    lastName: person?.lastName ?? "",
    firstName: person?.firstName ?? "",
    phone: person?.phone ?? "",
    address: address
      ? {
          district: address.district,
          khoroo: address.khoroo,
          detail: address.detail,
          location: address.lat !== null && address.lng !== null ? { lat: address.lat, lng: address.lng } : null,
        }
      : null,
  };
}
