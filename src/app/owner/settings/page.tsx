import type { Metadata } from "next";

import { OwnerSettingsView } from "@/components/owner/owner-settings-view";

export const metadata: Metadata = {
  title: "Settings",
};

export default function OwnerSettingsPage() {
  return <OwnerSettingsView />;
}
