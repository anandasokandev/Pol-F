import type { Metadata } from "next";

import { PlatformSettingsView } from "@/components/superadmin/platform-settings-view";

export const metadata: Metadata = {
  title: "Platform Settings | PUCdesk Super Admin",
};

export default function SuperAdminSettingsPage() {
  return <PlatformSettingsView />;
}
