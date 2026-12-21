import type { Metadata } from "next";

import { SubscriptionDetailView } from "@/components/superadmin/subscription-detail-view";

export const metadata: Metadata = {
  title: "Subscription Details | PUCdesk Super Admin",
};

export default async function SubscriptionDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <SubscriptionDetailView id={id} />;
}
