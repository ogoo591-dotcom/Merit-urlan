import { Plus } from "lucide-react";

import { BankAccountDialog } from "@/features/admin/components/bank-account-dialog";
import { BankAccountList } from "@/features/admin/components/bank-account-list";
import { PageHeader } from "@/features/admin/components/ui";
import { requireAdmin } from "@/server/auth";
import { getAdminBankAccounts } from "@/server/services/settings/queries";

// Сайтын тохиргоо: төлбөр хүлээн авах данс (fin_bank_account).
export default async function AdminSettingsPage() {
  await requireAdmin();
  const accounts = await getAdminBankAccounts();

  return (
    <div>
      <PageHeader
        title="Тохиргоо"
        description="Сайтад харагдах төлбөрийн данс"
        action={
          <BankAccountDialog
            trigger={{
              children: (
                <>
                  <Plus aria-hidden /> Шинэ данс
                </>
              ),
            }}
          />
        }
      />
      <BankAccountList accounts={accounts} />
    </div>
  );
}
