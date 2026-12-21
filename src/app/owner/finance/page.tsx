import type { Metadata } from "next";

import { OwnerFinanceView } from "@/components/owner/owner-finance-view";

export const metadata: Metadata = {
  title: "Income & Expense",
};

export default function OwnerFinancePage() {
  return <OwnerFinanceView />;
}
