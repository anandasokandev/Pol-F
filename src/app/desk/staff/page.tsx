import type { Metadata } from "next";

import { OwnerStaffView } from "@/components/owner/owner-staff-view";

export const metadata: Metadata = {
  title: "Staff",
};

export default function OwnerStaffPage() {
  return <OwnerStaffView />;
}
