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
  usePlans,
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

const SECTION_DEFAULTS: Record<SettingsSectionId, Record<string, unknown>> = {
  general: {
    platform_name: "PUCdesk",
    support_email: "support@polcrm.in",
    support_phone: "+91 484 400 1122",
    allow_registration: true,
    require_approval: false,
  },
  "subscription-defaults": {
    default_plan_id: "",
    trial_enabled: true,
    trial_days: 14,
    default_billing_cycle: "Monthly",
    grace_period_days: 7,
    access_after_expiry: "Read-only",
    auto_suspend_after_grace: true,
    expiry_reminder_days: 7,
    auto_renewal_reminders: true,
  },
  "payment-invoicing": {
    upi_enabled: true,
    card_enabled: true,
    bank_transfer_enabled: true,
    gateway_enabled: false,
    currency: "INR",
    invoice_prefix: "POL-KL-",
    gst_enabled: true,
    gst_percentage: 18,
    company_gstin: "",
  },
  "ocr-configuration": {
    ocr_enabled: true,
    provider: "RapidOCR",
    auto_extract_on_upload: true,
    max_file_size_mb: 10,
    allowed_formats: "PDF, JPG, PNG",
    max_retries: 2,
    confidence_threshold: 0.75,
  },
  "notification-templates": {
    whatsapp_notifications: true,
    email_notifications: true,
    sms_fallback: false,
    subscription_expiry_template:
      "Hi {organisation}, your {plan} subscription expires in {days} days. Please renew to continue uninterrupted access.",
    payment_receipt_template:
      "Thank you {organisation}! Payment of ₹{amount} (Ref: {reference}) for {plan} has been verified.",
    account_activation_template:
      "Welcome to PUCdesk, {organisation}! Your centre account is now active.",
  },
  "admin-accounts": {
    allow_multiple_superadmins: true,
    require_invite_approval: true,
    max_superadmins: 5,
    default_desk_role: "Operator",
    allow_owner_staff_management: true,
    audit_admin_actions: true,
  },
  security: {
    min_password_length: 8,
    require_mfa_superadmin: false,
    max_login_attempts: 10,
    access_token_minutes: 15,
    refresh_token_days: 7,
    single_session_only: false,
  },
  "backup-retention": {
    auto_backup_enabled: true,
    backup_frequency: "Daily",
    backup_time_utc: "02:00",
    deleted_user_retention_days: 30,
    audit_log_retention_days: 90,
    puc_document_retention_years: 3,
  },
  "support-settings": {
    support_portal_enabled: true,
    default_priority: "Medium",
    sla_response_hours: 24,
    categories:
      "Billing & Subscriptions, OCR & Certificate Scan, Centre Setup, Insurance Module, Technical Bug",
    auto_escalate_urgent: true,
    escalation_email: "support@polcrm.in",
  },
};

function SettingsGroup({
  title,
  description,
  isLast = false,
  children,
}: {
  title: string;
  description?: string;
  isLast?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("space-y-4", !isLast && "border-b border-[#F3F4F6] pb-6")}>
      <div>
        <h3 className="text-sm font-bold text-[#111827]">{title}</h3>
        {description ? <p className="mt-0.5 text-xs text-[#6B7280]">{description}</p> : null}
      </div>
      {children}
    </div>
  );
}

function SettingsRow({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-12">
      {htmlFor ? (
        <label htmlFor={htmlFor} className="text-sm text-[#4B5563] sm:col-span-4">
          {label}
        </label>
      ) : (
        <span className="text-sm text-[#4B5563] sm:col-span-4">{label}</span>
      )}
      <div className="sm:col-span-8">{children}</div>
    </div>
  );
}

const INPUT_CLASS =
  "h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 text-sm text-[#111827] focus:border-[#104D45] focus:bg-white focus:outline-none disabled:opacity-50";

export function PlatformSettingsView() {
  const [selectedId, setSelectedId] = React.useState<SettingsSectionId | null>(null);
  const [panelVisible, setPanelVisible] = React.useState(false);

  const settingsQuery = usePlatformSettings();
  const plansQuery = usePlans({ status: "Active" });
  const activePlans = React.useMemo(() => plansQuery.data?.data ?? [], [plansQuery.data?.data]);
  const saveMutation = useSavePlatformSetting();

  const [formState, setFormState] = React.useState<Record<string, unknown>>({});

  const selectedSection = React.useMemo(
    () => SETTINGS_SECTIONS.find((s) => s.id === selectedId) ?? null,
    [selectedId]
  );

  React.useEffect(() => {
    if (!selectedId) return;
    const saved = settingsQuery.data?.find((s) => s.section_key === selectedId)?.data ?? {};
    setFormState({ ...SECTION_DEFAULTS[selectedId], ...saved });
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
                ) : selectedSection.id === "subscription-defaults" ? (
                  <div className="space-y-6">
                    <div className="space-y-4 border-b border-[#F3F4F6] pb-6">
                      <div>
                        <h3 className="text-sm font-bold text-[#111827]">
                          Default Plan &amp; Trial Configuration
                        </h3>
                        <p className="mt-0.5 text-xs text-[#6B7280]">
                          Default plan and trial rules applied when onboarding new organisations.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-12">
                        <label
                          htmlFor="default_plan_id"
                          className="text-sm text-[#4B5563] sm:col-span-4"
                        >
                          Default Plan
                        </label>
                        <select
                          id="default_plan_id"
                          value={String(formState.default_plan_id ?? "")}
                          onChange={(e) =>
                            setFormState((p) => ({
                              ...p,
                              default_plan_id: e.target.value,
                            }))
                          }
                          className={INPUT_CLASS + " sm:col-span-8"}
                        >
                          <option value="">Assign later (no default plan)</option>
                          {activePlans.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} — ₹{Number(p.monthly_price ?? 0).toLocaleString("en-IN")}
                              {p.pricing_model === "Per-Centre" ? "/centre/mo" : "/mo"}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="grid grid-cols-1 items-center gap-3 pt-1 sm:grid-cols-12">
                        <span className="text-sm text-[#4B5563] sm:col-span-4">
                          Enable Free Trial
                        </span>
                        <div className="sm:col-span-8">
                          <StatusToggle
                            checked={Boolean(formState.trial_enabled ?? true)}
                            onChange={(next) =>
                              setFormState((p) => ({ ...p, trial_enabled: next }))
                            }
                            label="Enable Free Trial"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-12">
                        <label
                          htmlFor="trial_days"
                          className="text-sm text-[#4B5563] sm:col-span-4"
                        >
                          Default Trial Duration (Days)
                        </label>
                        <input
                          id="trial_days"
                          type="number"
                          min={0}
                          max={90}
                          disabled={!Boolean(formState.trial_enabled ?? true)}
                          value={Number(formState.trial_days ?? 14)}
                          onChange={(e) =>
                            setFormState((p) => ({
                              ...p,
                              trial_days: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="h-10 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 text-sm text-[#111827] focus:border-[#104D45] focus:bg-white focus:outline-none disabled:opacity-50 sm:col-span-8"
                        />
                      </div>

                      <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-12">
                        <label
                          htmlFor="default_billing_cycle"
                          className="text-sm text-[#4B5563] sm:col-span-4"
                        >
                          Default Billing Cycle
                        </label>
                        <select
                          id="default_billing_cycle"
                          value={String(formState.default_billing_cycle ?? "Monthly")}
                          onChange={(e) =>
                            setFormState((p) => ({
                              ...p,
                              default_billing_cycle: e.target.value,
                            }))
                          }
                          className="h-10 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 text-sm text-[#111827] focus:border-[#104D45] focus:bg-white focus:outline-none sm:col-span-8"
                        >
                          <option value="Monthly">Monthly</option>
                          <option value="Yearly">Yearly</option>
                        </select>
                      </div>
                    </div>

                    <div className="space-y-4 border-b border-[#F3F4F6] pb-6">
                      <div>
                        <h3 className="text-sm font-bold text-[#111827]">
                          Grace Period &amp; Expiry Behaviour
                        </h3>
                        <p className="mt-0.5 text-xs text-[#6B7280]">
                          Control how centre access behaves when a subscription reaches its expiry date.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-12">
                        <label
                          htmlFor="grace_period_days"
                          className="text-sm text-[#4B5563] sm:col-span-4"
                        >
                          Grace Period (Days)
                        </label>
                        <input
                          id="grace_period_days"
                          type="number"
                          min={0}
                          max={60}
                          value={Number(formState.grace_period_days ?? 7)}
                          onChange={(e) =>
                            setFormState((p) => ({
                              ...p,
                              grace_period_days: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="h-10 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 text-sm text-[#111827] focus:border-[#104D45] focus:bg-white focus:outline-none sm:col-span-8"
                        />
                      </div>

                      <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-12">
                        <label
                          htmlFor="access_after_expiry"
                          className="text-sm text-[#4B5563] sm:col-span-4"
                        >
                          Access After Expiry
                        </label>
                        <select
                          id="access_after_expiry"
                          value={String(formState.access_after_expiry ?? "Read-only")}
                          onChange={(e) =>
                            setFormState((p) => ({
                              ...p,
                              access_after_expiry: e.target.value,
                            }))
                          }
                          className="h-10 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 text-sm text-[#111827] focus:border-[#104D45] focus:bg-white focus:outline-none sm:col-span-8"
                        >
                          <option value="Read-only">Read-only (View records only)</option>
                          <option value="Grace Period Only">Full Access During Grace Period</option>
                          <option value="Locked">Locked (Require immediate renewal)</option>
                        </select>
                      </div>

                      <div className="grid grid-cols-1 items-center gap-3 pt-1 sm:grid-cols-12">
                        <span className="text-sm text-[#4B5563] sm:col-span-4">
                          Auto-Suspend After Grace
                        </span>
                        <div className="sm:col-span-8">
                          <StatusToggle
                            checked={Boolean(formState.auto_suspend_after_grace ?? true)}
                            onChange={(next) =>
                              setFormState((p) => ({ ...p, auto_suspend_after_grace: next }))
                            }
                            label="Auto-Suspend After Grace"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <h3 className="text-sm font-bold text-[#111827]">Renewal Reminders</h3>
                        <p className="mt-0.5 text-xs text-[#6B7280]">
                          Schedule advance notifications before an organisation&apos;s plan expires.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 items-center gap-3 sm:grid-cols-12">
                        <label
                          htmlFor="expiry_reminder_days"
                          className="text-sm text-[#4B5563] sm:col-span-4"
                        >
                          Reminder Lead Time (Days)
                        </label>
                        <input
                          id="expiry_reminder_days"
                          type="number"
                          min={1}
                          max={60}
                          value={Number(formState.expiry_reminder_days ?? 7)}
                          onChange={(e) =>
                            setFormState((p) => ({
                              ...p,
                              expiry_reminder_days: Math.max(1, Number(e.target.value) || 1),
                            }))
                          }
                          className="h-10 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 text-sm text-[#111827] focus:border-[#104D45] focus:bg-white focus:outline-none sm:col-span-8"
                        />
                      </div>

                      <div className="grid grid-cols-1 items-center gap-3 pt-1 sm:grid-cols-12">
                        <span className="text-sm text-[#4B5563] sm:col-span-4">
                          Automated Renewal Alerts
                        </span>
                        <div className="sm:col-span-8">
                          <StatusToggle
                            checked={Boolean(formState.auto_renewal_reminders ?? true)}
                            onChange={(next) =>
                              setFormState((p) => ({ ...p, auto_renewal_reminders: next }))
                            }
                            label="Automated Renewal Alerts"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ) : selectedSection.id === "payment-invoicing" ? (
                  <div className="space-y-6">
                    <SettingsGroup
                      title="Accepted Payment Methods"
                      description="Payment modes available for centre subscriptions and counter collections."
                    >
                      <SettingsRow label="UPI Payments">
                        <StatusToggle
                          checked={Boolean(formState.upi_enabled ?? true)}
                          onChange={(next) => setFormState((p) => ({ ...p, upi_enabled: next }))}
                          label="UPI Payments"
                        />
                      </SettingsRow>
                      <SettingsRow label="Card Payments">
                        <StatusToggle
                          checked={Boolean(formState.card_enabled ?? true)}
                          onChange={(next) => setFormState((p) => ({ ...p, card_enabled: next }))}
                          label="Card Payments"
                        />
                      </SettingsRow>
                      <SettingsRow label="Bank Transfer (NEFT / IMPS)">
                        <StatusToggle
                          checked={Boolean(formState.bank_transfer_enabled ?? true)}
                          onChange={(next) =>
                            setFormState((p) => ({ ...p, bank_transfer_enabled: next }))
                          }
                          label="Bank Transfer"
                        />
                      </SettingsRow>
                      <SettingsRow label="Online Payment Gateway">
                        <StatusToggle
                          checked={Boolean(formState.gateway_enabled ?? false)}
                          onChange={(next) =>
                            setFormState((p) => ({ ...p, gateway_enabled: next }))
                          }
                          label="Online Payment Gateway"
                        />
                      </SettingsRow>
                    </SettingsGroup>

                    <SettingsGroup
                      title="Invoicing & Tax (GST)"
                      description="Invoice numbering and GST calculation defaults for subscription billing."
                      isLast
                    >
                      <SettingsRow label="Default Currency" htmlFor="currency">
                        <select
                          id="currency"
                          value={String(formState.currency ?? "INR")}
                          onChange={(e) => setFormState((p) => ({ ...p, currency: e.target.value }))}
                          className={INPUT_CLASS}
                        >
                          <option value="INR">INR (₹)</option>
                          <option value="USD">USD ($)</option>
                        </select>
                      </SettingsRow>
                      <SettingsRow label="Invoice Prefix" htmlFor="invoice_prefix">
                        <input
                          id="invoice_prefix"
                          value={String(formState.invoice_prefix ?? "")}
                          onChange={(e) =>
                            setFormState((p) => ({ ...p, invoice_prefix: e.target.value }))
                          }
                          placeholder="POL-KL-"
                          className={INPUT_CLASS}
                        />
                      </SettingsRow>
                      <SettingsRow label="Enable GST">
                        <StatusToggle
                          checked={Boolean(formState.gst_enabled ?? true)}
                          onChange={(next) => setFormState((p) => ({ ...p, gst_enabled: next }))}
                          label="Enable GST"
                        />
                      </SettingsRow>
                      <SettingsRow label="GST Percentage (%)" htmlFor="gst_percentage">
                        <input
                          id="gst_percentage"
                          type="number"
                          min={0}
                          max={28}
                          disabled={!Boolean(formState.gst_enabled ?? true)}
                          value={Number(formState.gst_percentage ?? 18)}
                          onChange={(e) =>
                            setFormState((p) => ({
                              ...p,
                              gst_percentage: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className={INPUT_CLASS}
                        />
                      </SettingsRow>
                      <SettingsRow label="Company GSTIN" htmlFor="company_gstin">
                        <input
                          id="company_gstin"
                          value={String(formState.company_gstin ?? "")}
                          onChange={(e) =>
                            setFormState((p) => ({ ...p, company_gstin: e.target.value.toUpperCase() }))
                          }
                          placeholder="32AABCM1234F1Z5"
                          className={INPUT_CLASS}
                        />
                      </SettingsRow>
                    </SettingsGroup>
                  </div>
                ) : selectedSection.id === "ocr-configuration" ? (
                  <div className="space-y-6">
                    <SettingsGroup
                      title="OCR Engine"
                      description="Certificate text extraction settings for uploaded PUC images and PDFs."
                    >
                      <SettingsRow label="Enable Certificate OCR">
                        <StatusToggle
                          checked={Boolean(formState.ocr_enabled ?? true)}
                          onChange={(next) => setFormState((p) => ({ ...p, ocr_enabled: next }))}
                          label="Enable Certificate OCR"
                        />
                      </SettingsRow>
                      <SettingsRow label="OCR Provider" htmlFor="ocr_provider">
                        <select
                          id="ocr_provider"
                          value={String(formState.provider ?? "RapidOCR")}
                          onChange={(e) => setFormState((p) => ({ ...p, provider: e.target.value }))}
                          className={INPUT_CLASS}
                        >
                          <option value="RapidOCR">RapidOCR (Local Offline ONNX)</option>
                          <option value="PyPDF+RapidOCR">PyPDF + RapidOCR Hybrid</option>
                        </select>
                      </SettingsRow>
                      <SettingsRow label="Auto-Extract on Upload">
                        <StatusToggle
                          checked={Boolean(formState.auto_extract_on_upload ?? true)}
                          onChange={(next) =>
                            setFormState((p) => ({ ...p, auto_extract_on_upload: next }))
                          }
                          label="Auto-Extract on Upload"
                        />
                      </SettingsRow>
                    </SettingsGroup>

                    <SettingsGroup
                      title="Upload & Retry Limits"
                      description="File constraints and retry thresholds for certificate scanning."
                      isLast
                    >
                      <SettingsRow label="Max Upload Size (MB)" htmlFor="max_file_size_mb">
                        <input
                          id="max_file_size_mb"
                          type="number"
                          min={1}
                          max={50}
                          value={Number(formState.max_file_size_mb ?? 10)}
                          onChange={(e) =>
                            setFormState((p) => ({
                              ...p,
                              max_file_size_mb: Math.max(1, Number(e.target.value) || 1),
                            }))
                          }
                          className={INPUT_CLASS}
                        />
                      </SettingsRow>
                      <SettingsRow label="Allowed Formats" htmlFor="allowed_formats">
                        <input
                          id="allowed_formats"
                          value={String(formState.allowed_formats ?? "PDF, JPG, PNG")}
                          onChange={(e) =>
                            setFormState((p) => ({ ...p, allowed_formats: e.target.value }))
                          }
                          className={INPUT_CLASS}
                        />
                      </SettingsRow>
                      <SettingsRow label="Max Retries" htmlFor="max_retries">
                        <input
                          id="max_retries"
                          type="number"
                          min={0}
                          max={5}
                          value={Number(formState.max_retries ?? 2)}
                          onChange={(e) =>
                            setFormState((p) => ({
                              ...p,
                              max_retries: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className={INPUT_CLASS}
                        />
                      </SettingsRow>
                      <SettingsRow label="Confidence Threshold" htmlFor="confidence_threshold">
                        <input
                          id="confidence_threshold"
                          type="number"
                          step="0.05"
                          min={0.1}
                          max={1}
                          value={Number(formState.confidence_threshold ?? 0.75)}
                          onChange={(e) =>
                            setFormState((p) => ({
                              ...p,
                              confidence_threshold: Math.min(1, Math.max(0.1, Number(e.target.value) || 0.75)),
                            }))
                          }
                          className={INPUT_CLASS}
                        />
                      </SettingsRow>
                    </SettingsGroup>
                  </div>
                ) : selectedSection.id === "notification-templates" ? (
                  <div className="space-y-6">
                    <SettingsGroup
                      title="Delivery Channels"
                      description="Enable or disable outbound notification channels for platform alerts."
                    >
                      <SettingsRow label="WhatsApp Notifications">
                        <StatusToggle
                          checked={Boolean(formState.whatsapp_notifications ?? true)}
                          onChange={(next) =>
                            setFormState((p) => ({ ...p, whatsapp_notifications: next }))
                          }
                          label="WhatsApp Notifications"
                        />
                      </SettingsRow>
                      <SettingsRow label="Email Notifications">
                        <StatusToggle
                          checked={Boolean(formState.email_notifications ?? true)}
                          onChange={(next) =>
                            setFormState((p) => ({ ...p, email_notifications: next }))
                          }
                          label="Email Notifications"
                        />
                      </SettingsRow>
                      <SettingsRow label="SMS Fallback">
                        <StatusToggle
                          checked={Boolean(formState.sms_fallback ?? false)}
                          onChange={(next) => setFormState((p) => ({ ...p, sms_fallback: next }))}
                          label="SMS Fallback"
                        />
                      </SettingsRow>
                    </SettingsGroup>

                    <SettingsGroup
                      title="Message Templates"
                      description="Supported placeholders: {organisation}, {plan}, {days}, {amount}, {reference}."
                      isLast
                    >
                      <SettingsRow
                        label="Subscription Expiry"
                        htmlFor="subscription_expiry_template"
                      >
                        <textarea
                          id="subscription_expiry_template"
                          rows={3}
                          value={String(formState.subscription_expiry_template ?? "")}
                          onChange={(e) =>
                            setFormState((p) => ({
                              ...p,
                              subscription_expiry_template: e.target.value,
                            }))
                          }
                          className="w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-sm text-[#111827] focus:border-[#104D45] focus:bg-white focus:outline-none"
                        />
                      </SettingsRow>
                      <SettingsRow label="Payment Receipt" htmlFor="payment_receipt_template">
                        <textarea
                          id="payment_receipt_template"
                          rows={3}
                          value={String(formState.payment_receipt_template ?? "")}
                          onChange={(e) =>
                            setFormState((p) => ({
                              ...p,
                              payment_receipt_template: e.target.value,
                            }))
                          }
                          className="w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-sm text-[#111827] focus:border-[#104D45] focus:bg-white focus:outline-none"
                        />
                      </SettingsRow>
                      <SettingsRow
                        label="Account Activation"
                        htmlFor="account_activation_template"
                      >
                        <textarea
                          id="account_activation_template"
                          rows={2}
                          value={String(formState.account_activation_template ?? "")}
                          onChange={(e) =>
                            setFormState((p) => ({
                              ...p,
                              account_activation_template: e.target.value,
                            }))
                          }
                          className="w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-sm text-[#111827] focus:border-[#104D45] focus:bg-white focus:outline-none"
                        />
                      </SettingsRow>
                    </SettingsGroup>
                  </div>
                ) : selectedSection.id === "admin-accounts" ? (
                  <div className="space-y-6">
                    <SettingsGroup
                      title="Super Admin Governance"
                      description="Control platform-level administrator accounts and approval rules."
                    >
                      <SettingsRow label="Allow Multiple Super Admins">
                        <StatusToggle
                          checked={Boolean(formState.allow_multiple_superadmins ?? true)}
                          onChange={(next) =>
                            setFormState((p) => ({ ...p, allow_multiple_superadmins: next }))
                          }
                          label="Allow Multiple Super Admins"
                        />
                      </SettingsRow>
                      <SettingsRow label="Require Invite Approval">
                        <StatusToggle
                          checked={Boolean(formState.require_invite_approval ?? true)}
                          onChange={(next) =>
                            setFormState((p) => ({ ...p, require_invite_approval: next }))
                          }
                          label="Require Invite Approval"
                        />
                      </SettingsRow>
                      <SettingsRow label="Max Super Admins" htmlFor="max_superadmins">
                        <input
                          id="max_superadmins"
                          type="number"
                          min={1}
                          max={25}
                          value={Number(formState.max_superadmins ?? 5)}
                          onChange={(e) =>
                            setFormState((p) => ({
                              ...p,
                              max_superadmins: Math.max(1, Number(e.target.value) || 1),
                            }))
                          }
                          className={INPUT_CLASS}
                        />
                      </SettingsRow>
                    </SettingsGroup>

                    <SettingsGroup
                      title="Centre Role Defaults"
                      description="Default desk role and audit settings for organisation staff."
                      isLast
                    >
                      <SettingsRow label="Default Staff Role" htmlFor="default_desk_role">
                        <select
                          id="default_desk_role"
                          value={String(formState.default_desk_role ?? "Operator")}
                          onChange={(e) =>
                            setFormState((p) => ({ ...p, default_desk_role: e.target.value }))
                          }
                          className={INPUT_CLASS}
                        >
                          <option value="Operator">Operator</option>
                          <option value="Manager">Manager</option>
                          <option value="Owner">Owner</option>
                        </select>
                      </SettingsRow>
                      <SettingsRow label="Allow Owners to Manage Staff">
                        <StatusToggle
                          checked={Boolean(formState.allow_owner_staff_management ?? true)}
                          onChange={(next) =>
                            setFormState((p) => ({ ...p, allow_owner_staff_management: next }))
                          }
                          label="Allow Owners to Manage Staff"
                        />
                      </SettingsRow>
                      <SettingsRow label="Audit Admin Actions">
                        <StatusToggle
                          checked={Boolean(formState.audit_admin_actions ?? true)}
                          onChange={(next) =>
                            setFormState((p) => ({ ...p, audit_admin_actions: next }))
                          }
                          label="Audit Admin Actions"
                        />
                      </SettingsRow>
                    </SettingsGroup>
                  </div>
                ) : selectedSection.id === "security" ? (
                  <div className="space-y-6">
                    <SettingsGroup
                      title="Authentication & Password Policy"
                      description="Baseline password rules and login rate limits for all accounts."
                    >
                      <SettingsRow label="Minimum Password Length" htmlFor="min_password_length">
                        <input
                          id="min_password_length"
                          type="number"
                          min={6}
                          max={32}
                          value={Number(formState.min_password_length ?? 8)}
                          onChange={(e) =>
                            setFormState((p) => ({
                              ...p,
                              min_password_length: Math.max(6, Number(e.target.value) || 8),
                            }))
                          }
                          className={INPUT_CLASS}
                        />
                      </SettingsRow>
                      <SettingsRow label="Require MFA for Super Admins">
                        <StatusToggle
                          checked={Boolean(formState.require_mfa_superadmin ?? false)}
                          onChange={(next) =>
                            setFormState((p) => ({ ...p, require_mfa_superadmin: next }))
                          }
                          label="Require MFA for Super Admins"
                        />
                      </SettingsRow>
                      <SettingsRow label="Max Login Attempts / Min" htmlFor="max_login_attempts">
                        <input
                          id="max_login_attempts"
                          type="number"
                          min={3}
                          max={30}
                          value={Number(formState.max_login_attempts ?? 10)}
                          onChange={(e) =>
                            setFormState((p) => ({
                              ...p,
                              max_login_attempts: Math.max(3, Number(e.target.value) || 10),
                            }))
                          }
                          className={INPUT_CLASS}
                        />
                      </SettingsRow>
                    </SettingsGroup>

                    <SettingsGroup
                      title="Session & JWT Lifetimes"
                      description="Access and refresh token durations enforced across web sessions."
                      isLast
                    >
                      <SettingsRow label="Access Token Expiry (Mins)" htmlFor="access_token_minutes">
                        <input
                          id="access_token_minutes"
                          type="number"
                          min={5}
                          max={120}
                          value={Number(formState.access_token_minutes ?? 15)}
                          onChange={(e) =>
                            setFormState((p) => ({
                              ...p,
                              access_token_minutes: Math.max(5, Number(e.target.value) || 15),
                            }))
                          }
                          className={INPUT_CLASS}
                        />
                      </SettingsRow>
                      <SettingsRow label="Refresh Token Expiry (Days)" htmlFor="refresh_token_days">
                        <input
                          id="refresh_token_days"
                          type="number"
                          min={1}
                          max={30}
                          value={Number(formState.refresh_token_days ?? 7)}
                          onChange={(e) =>
                            setFormState((p) => ({
                              ...p,
                              refresh_token_days: Math.max(1, Number(e.target.value) || 7),
                            }))
                          }
                          className={INPUT_CLASS}
                        />
                      </SettingsRow>
                      <SettingsRow label="Single Active Session Only">
                        <StatusToggle
                          checked={Boolean(formState.single_session_only ?? false)}
                          onChange={(next) =>
                            setFormState((p) => ({ ...p, single_session_only: next }))
                          }
                          label="Single Active Session Only"
                        />
                      </SettingsRow>
                    </SettingsGroup>
                  </div>
                ) : selectedSection.id === "backup-retention" ? (
                  <div className="space-y-6">
                    <SettingsGroup
                      title="Automated Backups"
                      description="PostgreSQL database snapshot schedule and timing."
                    >
                      <SettingsRow label="Enable Automated Backups">
                        <StatusToggle
                          checked={Boolean(formState.auto_backup_enabled ?? true)}
                          onChange={(next) =>
                            setFormState((p) => ({ ...p, auto_backup_enabled: next }))
                          }
                          label="Enable Automated Backups"
                        />
                      </SettingsRow>
                      <SettingsRow label="Backup Frequency" htmlFor="backup_frequency">
                        <select
                          id="backup_frequency"
                          disabled={!Boolean(formState.auto_backup_enabled ?? true)}
                          value={String(formState.backup_frequency ?? "Daily")}
                          onChange={(e) =>
                            setFormState((p) => ({ ...p, backup_frequency: e.target.value }))
                          }
                          className={INPUT_CLASS}
                        >
                          <option value="Daily">Daily</option>
                          <option value="Weekly">Weekly</option>
                          <option value="Monthly">Monthly</option>
                        </select>
                      </SettingsRow>
                      <SettingsRow label="Backup Time (UTC)" htmlFor="backup_time_utc">
                        <input
                          id="backup_time_utc"
                          type="time"
                          disabled={!Boolean(formState.auto_backup_enabled ?? true)}
                          value={String(formState.backup_time_utc ?? "02:00")}
                          onChange={(e) =>
                            setFormState((p) => ({ ...p, backup_time_utc: e.target.value }))
                          }
                          className={INPUT_CLASS}
                        />
                      </SettingsRow>
                    </SettingsGroup>

                    <SettingsGroup
                      title="Data Retention Policies"
                      description="How long soft-deleted accounts, logs, and documents are retained."
                      isLast
                    >
                      <SettingsRow
                        label="Deleted User Retention (Days)"
                        htmlFor="deleted_user_retention_days"
                      >
                        <input
                          id="deleted_user_retention_days"
                          type="number"
                          min={7}
                          max={365}
                          value={Number(formState.deleted_user_retention_days ?? 30)}
                          onChange={(e) =>
                            setFormState((p) => ({
                              ...p,
                              deleted_user_retention_days: Math.max(7, Number(e.target.value) || 30),
                            }))
                          }
                          className={INPUT_CLASS}
                        />
                      </SettingsRow>
                      <SettingsRow
                        label="Audit Log Retention (Days)"
                        htmlFor="audit_log_retention_days"
                      >
                        <input
                          id="audit_log_retention_days"
                          type="number"
                          min={30}
                          max={730}
                          value={Number(formState.audit_log_retention_days ?? 90)}
                          onChange={(e) =>
                            setFormState((p) => ({
                              ...p,
                              audit_log_retention_days: Math.max(30, Number(e.target.value) || 90),
                            }))
                          }
                          className={INPUT_CLASS}
                        />
                      </SettingsRow>
                      <SettingsRow
                        label="PUC Document Retention (Years)"
                        htmlFor="puc_document_retention_years"
                      >
                        <input
                          id="puc_document_retention_years"
                          type="number"
                          min={1}
                          max={10}
                          value={Number(formState.puc_document_retention_years ?? 3)}
                          onChange={(e) =>
                            setFormState((p) => ({
                              ...p,
                              puc_document_retention_years: Math.max(1, Number(e.target.value) || 3),
                            }))
                          }
                          className={INPUT_CLASS}
                        />
                      </SettingsRow>
                    </SettingsGroup>
                  </div>
                ) : (
                  <div className="space-y-6">
                    <SettingsGroup
                      title="Support Desk Defaults"
                      description="Ticket intake, default priority, and response SLA targets."
                    >
                      <SettingsRow label="Enable Support Portal">
                        <StatusToggle
                          checked={Boolean(formState.support_portal_enabled ?? true)}
                          onChange={(next) =>
                            setFormState((p) => ({ ...p, support_portal_enabled: next }))
                          }
                          label="Enable Support Portal"
                        />
                      </SettingsRow>
                      <SettingsRow label="Default Ticket Priority" htmlFor="default_priority">
                        <select
                          id="default_priority"
                          value={String(formState.default_priority ?? "Medium")}
                          onChange={(e) =>
                            setFormState((p) => ({ ...p, default_priority: e.target.value }))
                          }
                          className={INPUT_CLASS}
                        >
                          <option value="Low">Low</option>
                          <option value="Medium">Medium</option>
                          <option value="High">High</option>
                          <option value="Urgent">Urgent</option>
                        </select>
                      </SettingsRow>
                      <SettingsRow label="SLA Response Target (Hours)" htmlFor="sla_response_hours">
                        <input
                          id="sla_response_hours"
                          type="number"
                          min={1}
                          max={168}
                          value={Number(formState.sla_response_hours ?? 24)}
                          onChange={(e) =>
                            setFormState((p) => ({
                              ...p,
                              sla_response_hours: Math.max(1, Number(e.target.value) || 24),
                            }))
                          }
                          className={INPUT_CLASS}
                        />
                      </SettingsRow>
                    </SettingsGroup>

                    <SettingsGroup
                      title="Categories & Escalation"
                      description="Comma-separated ticket categories and escalation routing."
                      isLast
                    >
                      <SettingsRow label="Ticket Categories" htmlFor="ticket_categories">
                        <textarea
                          id="ticket_categories"
                          rows={2}
                          value={String(formState.categories ?? "")}
                          onChange={(e) =>
                            setFormState((p) => ({ ...p, categories: e.target.value }))
                          }
                          className="w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-sm text-[#111827] focus:border-[#104D45] focus:bg-white focus:outline-none"
                        />
                      </SettingsRow>
                      <SettingsRow label="Auto-Escalate Urgent Tickets">
                        <StatusToggle
                          checked={Boolean(formState.auto_escalate_urgent ?? true)}
                          onChange={(next) =>
                            setFormState((p) => ({ ...p, auto_escalate_urgent: next }))
                          }
                          label="Auto-Escalate Urgent Tickets"
                        />
                      </SettingsRow>
                      <SettingsRow label="Escalation Email" htmlFor="escalation_email">
                        <input
                          id="escalation_email"
                          type="email"
                          value={String(formState.escalation_email ?? "")}
                          onChange={(e) =>
                            setFormState((p) => ({ ...p, escalation_email: e.target.value }))
                          }
                          placeholder="support@polcrm.in"
                          className={INPUT_CLASS}
                        />
                      </SettingsRow>
                    </SettingsGroup>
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
