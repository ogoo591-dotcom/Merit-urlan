import { auth } from "@clerk/nextjs/server";
import type { Metadata } from "next";

import { ProfileForm } from "@/features/account/components/profile-form";
import { getMyProfile } from "@/server/services/users/queries";

export const metadata: Metadata = { title: "Хувийн мэдээлэл | Merit Studio" };

export default async function AccountProfilePage() {
  const { userId } = await auth.protect();
  const profile = await getMyProfile(userId);

  return (
    <>
      <h1 className="font-serif text-[40px] leading-tight text-[#2f2420]">Хувийн мэдээлэл</h1>
      <ProfileForm profile={profile} />
    </>
  );
}
