import type { Metadata } from "next";

import { CentreDetailView } from "@/components/superadmin/centre-detail-view";

export const metadata: Metadata = {
  title: "Centre Details | PUCdesk Super Admin",
};

export default async function CentreDetailPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <CentreDetailView code={code} />;
}
