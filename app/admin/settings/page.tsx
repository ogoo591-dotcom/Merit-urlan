import { Plus } from "lucide-react";
import Link from "next/link";

import { BankAccountDialog } from "@/features/admin/components/bank-account-dialog";
import { BankAccountList } from "@/features/admin/components/bank-account-list";
import { SiteSettingsForm } from "@/features/admin/components/site-settings-form";
import { PageHeader } from "@/features/admin/components/ui";
import { cn } from "@/lib/utils";
import { requireAdmin } from "@/server/auth";
import { getAdminBankAccounts, getSiteSettings } from "@/server/services/settings/queries";

const tabs = [
  { value: "contact", label: "Холбоо барих", href: "/admin/settings" },
  { value: "bank", label: "Данс", href: "/admin/settings?tab=bank" },
] as const;

// Сайтын тохиргоо: холбоо барих (md_site_setting) ба төлбөр хүлээн авах данс (fin_bank_account).
export default async function AdminSettingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requireAdmin();
  const tab = (await searchParams).tab === "bank" ? "bank" : "contact";
  const [accounts, settings] = await Promise.all([
    tab === "bank" ? getAdminBankAccounts() : Promise.resolve([]),
    tab === "contact" ? getSiteSettings() : null,
  ]);

  return (
    <div>
      <PageHeader
        title="Тохиргоо"
        description={tab === "bank" ? "Сайтад харагдах төлбөрийн данс" : "Сайтад харагдах утас, хаяг, сошиал линк"}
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

      {settings ? <SiteSettingsForm settings={settings} /> : <BankAccountList accounts={accounts} />}
    </div>
  );
}
