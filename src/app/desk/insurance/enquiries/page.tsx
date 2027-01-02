import type { Metadata } from "next";
import { Suspense } from "react";

import { OwnerInsuranceView } from "@/components/owner/owner-insurance-view";

export const metadata: Metadata = {
  title: "Insurance Enquiries",
};

export default function DeskInsuranceEnquiriesPage() {
  return (
    <Suspense fallback={null}>
      <OwnerInsuranceView initialTab="Enquiries" />
    </Suspense>
  );
}
