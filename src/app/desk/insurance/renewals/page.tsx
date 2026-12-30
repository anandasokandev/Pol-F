import type { Metadata } from "next";

import { OwnerInsuranceView } from "@/components/owner/owner-insurance-view";

export const metadata: Metadata = {
  title: "Insurance Renewals",
};

export default function DeskInsuranceRenewalsPage() {
  return <OwnerInsuranceView initialTab="Renewals" />;
}
