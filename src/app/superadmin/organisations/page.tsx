import type { Metadata } from "next";

import { OrganisationsView } from "@/components/superadmin/organisations-view";

export const metadata: Metadata = {
  title: "Organisations | PUCdesk Super Admin",
};

export default function OrganisationsPage() {
  return <OrganisationsView />;
}
