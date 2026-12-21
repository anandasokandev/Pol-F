import type { Metadata } from "next";

import { SubscriptionsView } from "@/components/superadmin/subscriptions-view";

export const metadata: Metadata = {
  title: "Subscriptions | PUCdesk Super Admin",
};

export default function SubscriptionsPage() {
  return <SubscriptionsView />;
}
