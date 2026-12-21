import type { Metadata } from "next";

import { PucRecordsView } from "@/components/owner/puc-records-view";

export const metadata: Metadata = {
  title: "PUC Records",
};

export default function OwnerTestsPage() {
  return <PucRecordsView />;
}
