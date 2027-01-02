"use client";

import {
  ArrowRight,
  CreditCard,
  Database,
  Headphones,
  Layers,
  Mail,
  ScanLine,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Upload,
  Users,
} from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import { AccessDeniedCard } from "@/components/shared/access-denied-card";
import { SuperAdminHeader } from "@/components/superadmin/superadmin-header";
import { PermissionGuard } from "@/features/auth/components/permission-guard";
import {
  usePlatformSettings,
  useSavePlatformSetting,
} from "@/features/superadmin/hooks/use-superadmin";
import { cn } from "@/lib/utils";

type SettingsSectionId =
  | "general"
  | "subscription-defaults"
  | "payment-invoicing"
  | "ocr-configuration"
  | "notification-templates"
  | "admin-accounts"
  | "security"
  | "backup-retention"
  | "support-settings";

interface SettingsSectionMeta {
  id: SettingsSectionId;
  title: string;
  description: string;
  icon: typeof SlidersHorizontal;
}

const SETTINGS_SECTIONS: SettingsSectionMeta[] = [
  {
    id: "general",
    title: "General",
    description: "Branding, support, language and registration.",
    icon: SlidersHorizontal,
  },
  {
    id: "subscription-defaults",
    title: "Subscription Defaults",
    description: "Trial, grace period and expiry behaviour.",
    icon: Layers,
  },
  {
    id: "payment-invoicing",
    title: "Payment & Invoicing",
    description: "Payment methods, invoices and tax settings.",
    icon: CreditCard,
  },
  {
    id: "ocr-configuration",
    title: "OCR Configuration",
    description: "Provider, upload and retry settings.",
    icon: ScanLine,
  },
  {
    id: "notification-templates",
    title: "Notification Templates",
    description: "Subscription, payment and account messages.",
    icon: Mail,
  },
  {
    id: "admin-accounts",
    title: "Admin Accounts & Roles",
    description: "Platform admins and permissions.",
    icon: Users,
  },
  {
    id: "security",
    title: "Security",
    description: "Authentication, MFA and sessions.",
    icon: ShieldCheck,
  },
  {
    id: "backup-retention",
    title: "Backup & Retention",
    description: "Backup schedules and retention policies.",
    icon: Database,
  },
  {
    id: "support-settings",
    title: "Support Settings",
    description: "Ticket categories and priorities.",
    icon: Headphones,
  },
];

function StatusToggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={
          checked
            ? "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full bg-[#104D45] transition-colors"
            : "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full bg-[#CBD5E1] transition-colors"
        }
      >
        <span
          className={
            checked
              ? "inline-block h-5 w-5 translate-x-5 rounded-full bg-white shadow-xs transition-transform"
              : "inline-block h-5 w-5 translate-x-0.5 rounded-full bg-white shadow-xs transition-transform"
          }
        />
      </button>
      <span
        className={
          checked
            ? "rounded-full bg-[#E5F9D4] px-2.5 py-0.5 text-xs font-semibold text-[#166534]"
            : "rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-xs font-semibold text-[#4B5563]"
        }
      >
        {checked ? "Enabled" : "Disabled"}
      </span>
    </div>
  );
}

export function PlatformSettingsView() {
  const [selectedId, setSelectedId] = React.useState<SettingsSectionId | null>(null);
  const [panelVisible, setPanelVisible] = React.useState(false);

  const settingsQuery = usePlatformSettings();
  const saveMutation = useSavePlatformSetting();

  const [formState, setFormState] = React.useState<Record<string, unknown>>({});

  const selectedSection = React.useMemo(
    () => SETTINGS_SECTIONS.find((s) => s.id === selectedId) ?? null,
    [selectedId]
  );

  React.useEffect(() => {
    if (!selectedId) return;
    const saved = settingsQuery.data?.find((s) => s.section_key === selectedId)?.data ?? {};
    setFormState(saved);
  }, [selectedId, settingsQuery.data]);

  const openSection = (id: SettingsSectionId) => {
    setPanelVisible(false);
    setSelectedId(id);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setPanelVisible(true);
      });
    });
  };

  const closeSection = () => {
    setPanelVisible(false);
    setTimeout(() => {
      setSelectedId(null);
    }, 180);
  };

  const handleSave = async () => {
    if (!selectedId) return;
    await saveMutation.mutateAsync({
      sectionKey: selectedId,
      data: formState,
    });
  };

  const isInnerOpen = selectedId !== null;

  return (
    <PermissionGuard
      requireSuperAdmin
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F4F6F6] p-4">
          <AccessDeniedCard />
        </div>
      }
    >
      <div className="min-h-screen w-full bg-[#F4F6F6] text-[#111827]">
        <div className="w-full space-y-6 px-4 py-5 sm:px-6 lg:px-8">
          <SuperAdminHeader activeTab="settings" />

          <h1 className="text-xl font-bold tracking-tight text-[#111827] sm:text-[28px]">
            Platform Settings
          </h1>

          <div className="flex flex-col gap-4 sm:gap-5 lg:flex-row lg:items-start">
            <div
              className={cn(
                "transition-all duration-300 ease-out motion-reduce:transition-none",
                isInnerOpen
                  ? "flex w-full shrink-0 flex-row gap-2 overflow-x-auto pb-1 lg:w-[270px] lg:flex-col lg:gap-2.5 lg:overflow-visible lg:pb-0"
                  : "grid w-full grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3"
              )}
            >
              {SETTINGS_SECTIONS.map((section) => {
                const Icon = section.id === "general" && isInnerOpen ? Settings : section.icon;
                const isActive = selectedId === section.id;

                if (isInnerOpen) {
                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => openSection(section.id)}
                      className={cn(
                        "flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-left text-xs font-semibold whitespace-nowrap transition-all duration-200 motion-reduce:transition-none sm:px-4 sm:py-2.5 sm:text-sm lg:w-full lg:gap-3 lg:py-3 lg:whitespace-normal",
                        isActive
                          ? "bg-[#104D45] text-white shadow-xs"
                          : "border border-[#E5E7EB]/80 bg-white text-[#111827] hover:bg-[#F9FAFB]"
                      )}
                    >
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          isActive ? "text-white" : "text-[#374151]"
                        )}
                        aria-hidden="true"
                      />
                      <span className="truncate">{section.title}</span>
                    </button>
                  );
                }

                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => openSection(section.id)}
                    className="group flex flex-col justify-between rounded-2xl border border-[#E5E7EB]/80 bg-white p-4 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#104D45]/30 hover:shadow-md motion-reduce:transition-none sm:p-6"
                  >
                    <div className="flex w-full items-start justify-between">
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EAF9D6] text-[#111827]">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <ArrowRight
                        className="h-4 w-4 text-[#374151] transition-transform duration-200 group-hover:translate-x-1"
                        aria-hidden="true"
                      />
                    </div>

                    <div className="mt-5 space-y-1">
                      <h2 className="text-base font-bold text-[#111827]">{section.title}</h2>
                      <p className="text-sm leading-relaxed text-[#4B5563]">
                        {section.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedSection ? (
              <section
                aria-label={`${selectedSection.title} settings`}
                className={cn(
                  "min-w-0 flex-1 rounded-2xl border border-[#E5E7EB]/80 bg-white p-4 shadow-xs transition-all duration-300 ease-out motion-reduce:transition-none sm:p-6",
                  panelVisible ? "translate-x-0 opacity-100" : "translate-x-8 opacity-0"
                )}
              >
                <div className="mb-4 flex items-center justify-between border-b border-[#F3F4F6] pb-3 sm:mb-6 sm:pb-4">
                  <h2 className="text-lg font-bold text-[#111827] sm:text-xl">
                    {selectedSection.title}
                  </h2>
                  <button
                    type="button"
                    onClick={closeSection}
                    className="text-xs font-semibold text-[#104D45] hover:underline"
                  >
                    All settings
                  </button>
                </div>

                {selectedSection.id === "general" ? (
                  <div className="space-y-6">
                    <div className="space-y-4 border-b border-[#F3F4F6] pb-6">
                      <h3 className="text-sm font-bold text-[#111827]">Platform Branding</h3>

                      <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-12">
                        <span className="text-sm text-[#4B5563] sm:col-span-4">Logo</span>
                        <div className="flex flex-wrap items-center gap-3 sm:col-span-8">
                          <div className="flex h-12 items-center gap-2 rounded-xl bg-[#EAF9D6] px-5">
                            <span className="text-base font-bold tracking-tight text-[#111827]">
                              {String(formState.platform_name ?? "PUCdesk")}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => toast.info("Logo upload")}
                            className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#111827] hover:bg-[#F9FAFB]"
                          >
                            <Upload className="h-4 w-4 text-[#374151]" />
                            <span>Change Logo</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-12">
                        <label
                          htmlFor="platform_name"
                          className="text-sm text-[#4B5563] sm:col-span-4"
                        >
                          Platform Name
                        </label>
                        <input
                          id="platform_name"
                          value={String(formState.platform_name ?? "")}
                          onChange={(e) =>
                            setFormState((p) => ({ ...p, platform_name: e.target.value }))
                          }
                          placeholder="PUCdesk"
                          className="h-10 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 text-sm text-[#111827] focus:border-[#104D45] focus:bg-white focus:outline-none sm:col-span-8"
                        />
                      </div>
                    </div>

                    <div className="space-y-4 border-b border-[#F3F4F6] pb-6">
                      <h3 className="text-sm font-bold text-[#111827]">Support Contact</h3>
                      <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-12">
                        <label
                          htmlFor="support_email"
                          className="text-sm text-[#4B5563] sm:col-span-4"
                        >
                          Support Email
                        </label>
                        <input
                          id="support_email"
                          type="email"
                          value={String(formState.support_email ?? "")}
                          onChange={(e) =>
                            setFormState((p) => ({ ...p, support_email: e.target.value }))
                          }
                          className="h-10 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 text-sm text-[#111827] focus:border-[#104D45] focus:bg-white focus:outline-none sm:col-span-8"
                        />
                      </div>
                      <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-12">
                        <label
                          htmlFor="support_phone"
                          className="text-sm text-[#4B5563] sm:col-span-4"
                        >
                          Support Phone
                        </label>
                        <input
                          id="support_phone"
                          value={String(formState.support_phone ?? "")}
                          onChange={(e) =>
                            setFormState((p) => ({ ...p, support_phone: e.target.value }))
                          }
                          className="h-10 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 text-sm text-[#111827] focus:border-[#104D45] focus:bg-white focus:outline-none sm:col-span-8"
                        />
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h3 className="text-sm font-bold text-[#111827]">
                        Language &amp; Registration
                      </h3>
                      <div className="grid grid-cols-1 items-center gap-3 pt-1 sm:grid-cols-12">
                        <span className="text-sm text-[#4B5563] sm:col-span-4">
                          Allow Organisation Registration
                        </span>
                        <div className="sm:col-span-8">
                          <StatusToggle
                            checked={Boolean(formState.allow_registration ?? true)}
                            onChange={(next) =>
                              setFormState((p) => ({ ...p, allow_registration: next }))
                            }
                            label="Allow Organisation Registration"
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 items-center gap-3 pt-1 sm:grid-cols-12">
                        <span className="text-sm text-[#4B5563] sm:col-span-4">
                          Require Admin Approval
                        </span>
                        <div className="sm:col-span-8">
                          <StatusToggle
                            checked={Boolean(formState.require_approval ?? false)}
                            onChange={(next) =>
                              setFormState((p) => ({ ...p, require_approval: next }))
                            }
                            label="Require Admin Approval"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-sm text-[#6B7280]">{selectedSection.description}</p>
                    <div className="grid grid-cols-1 items-center gap-3 border-t border-[#F3F4F6] pt-4 sm:grid-cols-12">
                      <span className="text-sm text-[#4B5563] sm:col-span-4">Enabled</span>
                      <div className="sm:col-span-8">
                        <StatusToggle
                          checked={Boolean(formState.enabled ?? true)}
                          onChange={(next) => setFormState((p) => ({ ...p, enabled: next }))}
                          label={selectedSection.title}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-12">
                      <label
                        htmlFor="section_note"
                        className="text-sm text-[#4B5563] sm:col-span-4"
                      >
                        Configuration Value
                      </label>
                      <input
                        id="section_note"
                        value={String(formState.value ?? "")}
                        onChange={(e) => setFormState((p) => ({ ...p, value: e.target.value }))}
                        className="h-10 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 text-sm text-[#111827] focus:border-[#104D45] focus:bg-white focus:outline-none sm:col-span-8"
                      />
                    </div>
                  </div>
                )}

                <div className="mt-8 flex flex-wrap items-center justify-end gap-3 border-t border-[#F3F4F6] pt-5">
                  <button
                    type="button"
                    onClick={closeSection}
                    className="inline-flex h-10 items-center rounded-full border border-[#E5E7EB] bg-white px-5 text-sm font-medium text-[#111827] transition-colors hover:bg-[#F9FAFB]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={saveMutation.isPending}
                    onClick={handleSave}
                    className="inline-flex h-10 items-center rounded-full bg-[#104D45] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#0B3B35]"
                  >
                    {saveMutation.isPending ? "Saving..." : "Save Changes"}
                  </button>
                </div>
              </section>
            ) : null}
          </div>
        </div>
      </div>
    </PermissionGuard>
  );
}
