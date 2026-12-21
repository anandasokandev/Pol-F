import type { Metadata } from "next";

import { OwnerCentresView } from "@/components/owner/owner-centres-view";

export const metadata: Metadata = {
  title: "Centres",
};

export default function OwnerCentresPage() {
  return <OwnerCentresView />;
}
