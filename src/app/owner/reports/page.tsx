import type { Metadata } from "next";

import { OwnerReportsView } from "@/components/owner/owner-reports-view";

export const metadata: Metadata = {
  title: "Reports",
};

export default function OwnerReportsPage() {
  return <OwnerReportsView />;
}
