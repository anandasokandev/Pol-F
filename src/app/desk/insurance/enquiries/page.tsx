import type { Metadata } from "next";

import { OwnerInsuranceView } from "@/components/owner/owner-insurance-view";

export const metadata: Metadata = {
  title: "Insurance Enquiries",
};

export default function DeskInsuranceEnquiriesPage() {
  return <OwnerInsuranceView initialTab="Enquiries" />;
}
