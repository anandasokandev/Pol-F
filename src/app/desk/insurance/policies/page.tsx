import type { Metadata } from "next";
import { Suspense } from "react";

import { OwnerInsuranceView } from "@/components/owner/owner-insurance-view";

export const metadata: Metadata = {
  title: "Insurance Policies",
};

export default function DeskInsurancePoliciesPage() {
  return (
    <Suspense fallback={null}>
      <OwnerInsuranceView initialTab="Policies" />
    </Suspense>
  );
}
