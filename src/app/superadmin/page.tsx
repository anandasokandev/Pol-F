import type { Metadata } from "next";

import { SuperAdminOverview } from "@/components/superadmin/superadmin-overview";

export const metadata: Metadata = {
  title: "Platform Overview | PUCdesk Super Admin",
};

export default function SuperAdminPage() {
  return <SuperAdminOverview />;
}
