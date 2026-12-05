import { auth, currentUser } from "@clerk/nextjs/server";

import { CheckoutForm } from "@/features/checkout/components/checkout-form";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { getMyProfile } from "@/server/services/users/queries";
import { profileFullName } from "@/types/users";

export default async function CheckoutPage() {
  const { userId } = await auth.protect();
  // Профайлд хадгалсан утга түрүүлнэ, хоосон бол Clerk-ийнх.
  const [user, profile] = await Promise.all([currentUser(), getMyProfile(userId)]);
  const phone = profile.phone || (user?.primaryPhoneNumber?.phoneNumber.replace(/^\+976/, "") ?? "");

  return (
    <>
      <SiteHeader />
      <main className="flex-1 bg-[#fcf6f0] bg-[radial-gradient(#efe2d7_1px,transparent_1px)] [background-size:28px_28px]">
        <div className="mx-auto w-full max-w-[1200px] px-6 py-12 lg:px-10">
          <h1 className="font-serif text-[40px] text-[#2f2420] lg:text-[48px]">Захиалга</h1>
          <CheckoutForm
            defaults={{
              name: profileFullName(profile) || (user?.fullName ?? ""),
              phone,
              address: profile.address,
            }}
          />
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
