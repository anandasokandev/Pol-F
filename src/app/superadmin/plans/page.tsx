import type { Metadata } from "next";

import { PlansView } from "@/components/superadmin/plans-view";

export const metadata: Metadata = {
  title: "Subscription Plans | PUCdesk Super Admin",
};

export default function PlansPage() {
  return <PlansView />;
}
