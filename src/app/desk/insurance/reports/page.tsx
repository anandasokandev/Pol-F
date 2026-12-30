import type { Metadata } from "next";

import { OwnerInsuranceView } from "@/components/owner/owner-insurance-view";

export const metadata: Metadata = {
  title: "Insurance Reports",
};

export default function DeskInsuranceReportsPage() {
  return <OwnerInsuranceView initialTab="Reports" />;
}
