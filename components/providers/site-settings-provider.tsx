"use client";

import { createContext, useContext, type ReactNode } from "react";

import { emptySiteSettings, type SiteSettings } from "@/types/settings";

// Холбоо барих тохиргоо (root layout DB-ээс уншина) — client компонентуудад.
const SiteSettingsContext = createContext<SiteSettings>(emptySiteSettings);

export function SiteSettingsProvider({ value, children }: { value: SiteSettings; children: ReactNode }) {
  return <SiteSettingsContext.Provider value={value}>{children}</SiteSettingsContext.Provider>;
}

export const useSiteSettings = () => useContext(SiteSettingsContext);
