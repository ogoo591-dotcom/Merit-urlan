import type { ReactNode } from "react";

import { BankAccountProvider } from "@/components/providers/bank-account-provider";
import { AuthModalProvider } from "@/features/auth/components/auth-modal-provider";
import { CartProvider } from "@/features/cart/components/cart-provider";
import { SavedProvider } from "@/features/saved/components/saved-provider";
import type { BankAccount } from "@/types/settings";

// Root layout-ийн client provider-ууд. Дараалал нь хуучин layout-тай ижил.
export function AppProviders({ bankAccount, children }: { bankAccount: BankAccount | null; children: ReactNode }) {
  return (
    <BankAccountProvider value={bankAccount}>
      <AuthModalProvider>
        <CartProvider>
          <SavedProvider>{children}</SavedProvider>
        </CartProvider>
      </AuthModalProvider>
    </BankAccountProvider>
  );
}
