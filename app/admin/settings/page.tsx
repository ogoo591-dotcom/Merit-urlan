import { Plus } from "lucide-react";
import Link from "next/link";

import { BankAccountDialog } from "@/features/admin/components/bank-account-dialog";
import { BankAccountList } from "@/features/admin/components/bank-account-list";
import { DeliveryFeeForm } from "@/features/admin/components/delivery-fee-form";
import { SiteSettingsForm } from "@/features/admin/components/site-settings-form";
import { PageHeader } from "@/features/admin/components/ui";
import { cn } from "@/lib/utils";
import { requireAdmin } from "@/server/auth";
import { getAdminBankAccounts, getAdminDeliveryFees, getSiteSettings } from "@/server/services/settings/queries";

const tabs = [
  { value: "contact", label: "Холбоо барих", href: "/admin/settings", description: "Сайтад харагдах утас, хаяг, сошиал линк" },
  { value: "delivery", label: "Хүргэлт", href: "/admin/settings?tab=delivery", description: "Улаанбаатарын дүүрэг бүрийн хүргэлтийн төлбөр" },
  { value: "bank", label: "Данс", href: "/admin/settings?tab=bank", description: "Сайтад харагдах төлбөрийн данс" },
] as const;
type Tab = (typeof tabs)[number]["value"];

// Сайтын тохиргоо: холбоо барих (md_site_setting), хүргэлтийн төлбөр (md_delivery_fee), төлбөр хүлээн авах данс (fin_bank_account).
export default async function AdminSettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requireAdmin();
  const requested = (await searchParams).tab;
  const tab: Tab = tabs.find((item) => item.value === requested)?.value ?? "contact";

  return (
    <div>
      <PageHeader
        title="Тохиргоо"
        description={tabs.find((item) => item.value === tab)?.description}
        action={
          tab === "bank" ? (
            <BankAccountDialog
              trigger={{
                children: (
                  <>
                    <Plus aria-hidden /> Шинэ данс
                  </>
                ),
              }}
            />
          ) : undefined
        }
      />

      <nav aria-label="Тохиргооны хэсэг" className="mt-6 flex gap-2">
        {tabs.map((item) => (
          <Link
            key={item.value}
            href={item.href}
            aria-current={item.value === tab ? "page" : undefined}
            className={cn(
              "h-8 rounded-full px-4 text-[12px] leading-8 font-medium transition",
              item.value === tab ? "bg-primary text-primary-foreground" : "bg-card text-card-foreground ring-1 ring-border hover:ring-primary",
            )}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      {tab === "contact" ? <SiteSettingsForm settings={await getSiteSettings()} /> : null}
      {tab === "delivery" ? <DeliveryFeeForm fees={await getAdminDeliveryFees()} /> : null}
      {tab === "bank" ? <BankAccountList accounts={await getAdminBankAccounts()} /> : null}
    </div>
  );
}
