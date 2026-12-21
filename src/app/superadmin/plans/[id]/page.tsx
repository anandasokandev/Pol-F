import type { Metadata } from "next";

import { PlanEditView } from "@/components/superadmin/plan-edit-view";

export const metadata: Metadata = {
  title: "Edit Plan | PUCdesk Super Admin",
};

export default async function PlanEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PlanEditView id={id} />;
}
