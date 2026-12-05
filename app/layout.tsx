import type { Metadata } from "next";
import { Montserrat } from "next/font/google";
import { ClerkProvider } from "@clerk/nextjs";
import { AppProviders } from "@/components/providers/app-providers";
import { getBankAccount } from "@/server/services/settings/queries";
import "./globals.css";

// Үндсэн текстийн фонт (globals.css → --font-sans). Build үед татагдаж өөрийн серверээс өгөгдөнө.
const montserrat = Montserrat({ variable: "--font-montserrat", subsets: ["latin", "cyrillic"] });

export const metadata: Metadata = {
  title: "Merit Studio",
  description: "Soft editorial crochet ecommerce and courses from Merit Studio.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const bankAccount = await getBankAccount();
  return (
    <ClerkProvider signInUrl="/sign-in" signUpUrl="/sign-in">
      <html lang="mn" className={`${montserrat.variable} h-full scroll-smooth antialiased`}>
      <body className="flex min-h-full flex-col">
        <AppProviders bankAccount={bankAccount}>{children}</AppProviders>
      </body>
      </html>
    </ClerkProvider>
  );
}
