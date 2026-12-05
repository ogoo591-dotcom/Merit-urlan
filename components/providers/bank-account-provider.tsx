"use client";

import { createContext, useContext, type ReactNode } from "react";

import type { BankAccount } from "@/types/settings";

// Идэвхтэй данс (root layout DB-ээс уншина). null = админ данс тохируулаагүй.
const BankAccountContext = createContext<BankAccount | null>(null);

export function BankAccountProvider({ value, children }: { value: BankAccount | null; children: ReactNode }) {
  return <BankAccountContext.Provider value={value}>{children}</BankAccountContext.Provider>;
}

export const useBankAccount = () => useContext(BankAccountContext);
