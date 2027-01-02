import type { Metadata } from "next";
import { Suspense } from "react";

import { OwnerInsuranceView } from "@/components/owner/owner-insurance-view";

export const metadata: Metadata = {
  title: "Insurance",
};

export default function DeskInsurancePage() {
  return (
    <Suspense fallback={null}>
      <OwnerInsuranceView />
    </Suspense>
  );
}
