import type { Metadata } from "next";

import { OwnerRenewalsView } from "@/components/owner/owner-renewals-view";

export const metadata: Metadata = {
  title: "PUC Renewals",
};

export default function OwnerRenewalsPage() {
  return <OwnerRenewalsView />;
}
