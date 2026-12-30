import type { Metadata } from "next";

import { OwnerInsuranceView } from "@/components/owner/owner-insurance-view";

export const metadata: Metadata = {
  title: "Insurance Policies",
};

export default function DeskInsurancePoliciesPage() {
  return <OwnerInsuranceView initialTab="Policies" />;
}
