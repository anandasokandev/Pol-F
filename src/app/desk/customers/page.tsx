import type { Metadata } from "next";

import { OwnerCustomersView } from "@/components/owner/owner-customers-view";

export const metadata: Metadata = {
  title: "Customers",
};

export default function OwnerCustomersPage() {
  return <OwnerCustomersView />;
}
