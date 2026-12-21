import type { Metadata } from "next";

import { CentresView } from "@/components/superadmin/centres-view";

export const metadata: Metadata = {
  title: "Centres | PUCdesk Super Admin",
};

export default function CentresPage() {
  return <CentresView />;
}
