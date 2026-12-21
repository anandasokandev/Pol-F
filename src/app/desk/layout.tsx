import type { ReactNode } from "react";

import { DeskSubscriptionGate } from "@/components/owner/desk-subscription-gate";

export default function DeskLayout({ children }: { children: ReactNode }) {
  return <DeskSubscriptionGate>{children}</DeskSubscriptionGate>;
}
