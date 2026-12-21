import type { Metadata } from "next";

import { OwnerBillingView } from "@/components/owner/owner-billing-view";

export const metadata: Metadata = {
  title: "Billing",
};

export default function OwnerBillingPage() {
  return <OwnerBillingView />;
}
