import type { Metadata } from "next";
import { Suspense } from "react";

import { OwnerInsuranceView } from "@/components/owner/owner-insurance-view";

export const metadata: Metadata = {
  title: "Insurance Reports",
};

export default function DeskInsuranceReportsPage() {
  return (
    <Suspense fallback={null}>
      <OwnerInsuranceView initialTab="Reports" />
    </Suspense>
  );
}
