import type { Metadata } from "next";
import { Suspense } from "react";

import { OwnerInsuranceView } from "@/components/owner/owner-insurance-view";

export const metadata: Metadata = {
  title: "Insurance Renewals",
};

export default function DeskInsuranceRenewalsPage() {
  return (
    <Suspense fallback={null}>
      <OwnerInsuranceView initialTab="Renewals" />
    </Suspense>
  );
}
