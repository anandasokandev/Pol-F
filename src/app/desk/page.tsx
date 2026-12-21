import type { Metadata } from "next";

import { OwnerOverview } from "@/components/owner/owner-overview";

export const metadata: Metadata = {
  title: "Centre Overview",
};

export default function OwnerDashboardPage() {
  return <OwnerOverview />;
}
