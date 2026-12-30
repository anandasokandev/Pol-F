"use client";

import { Check, ChevronLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";

import { AccessDeniedCard } from "@/components/shared/access-denied-card";
import { SuperAdminHeader } from "@/components/superadmin/superadmin-header";
import { Skeleton } from "@/components/ui/skeleton";
import { PermissionGuard } from "@/features/auth/components/permission-guard";
import { DEFAULT_PLAN_MODULES } from "@/features/superadmin/constants/plan-modules";
import { usePlanDetail, useUpdatePlan } from "@/features/superadmin/hooks/use-superadmin";
import type { PlanModule } from "@/features/superadmin/types/superadmin.types";

function ToggleSwitch({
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
      <span className="text-sm font-medium text-[#111827]">{checked ? "Enabled" : "Disabled"}</span>
    </div>
  );
}

export function PlanEditView({ id }: { id: string }) {
  const router = useRouter();
  const planQuery = usePlanDetail(id);
  const updateMutation = useUpdatePlan();
  const plan = planQuery.data;

  const [planName, setPlanName] = React.useState("");
  const [pricingModel, setPricingModel] = React.useState<"Flat" | "Per-Centre">("Flat");
  const [monthlyPrice, setMonthlyPrice] = React.useState("");
  const [yearlyPrice, setYearlyPrice] = React.useState("");
  const [freeTrial, setFreeTrial] = React.useState(true);
  const [trialDays, setTrialDays] = React.useState(14);
  const [customPricing, setCustomPricing] = React.useState(false);

  const [maxCentres, setMaxCentres] = React.useState(5);
  const [maxStaff, setMaxStaff] = React.useState(15);
  const [ocrScans, setOcrScans] = React.useState(1000);
  const [storageGb, setStorageGb] = React.useState(5);

  const [modules, setModules] = React.useState<PlanModule[]>([]);

  const [whatsappEnabled, setWhatsappEnabled] = React.useState(false);
  const [includedMessages, setIncludedMessages] = React.useState(0);
  const [extraMessagePrice, setExtraMessagePrice] = React.useState("0.80");

  React.useEffect(() => {
    if (!plan) return;
    setPlanName(plan.name);
    setPricingModel(plan.pricing_model ?? "Flat");
    setMonthlyPrice(plan.monthly_price ?? "");
    setYearlyPrice(plan.yearly_price ?? "");
    setFreeTrial(plan.trial_enabled);
    setTrialDays(plan.trial_days);
    setCustomPricing(plan.is_custom);
    setMaxCentres(plan.max_centres);
    setMaxStaff(plan.max_staff);
    setOcrScans(plan.ocr_scans_per_month);
    setStorageGb(plan.document_storage_gb);
    setModules(plan.modules && plan.modules.length > 0 ? plan.modules : DEFAULT_PLAN_MODULES);
    setWhatsappEnabled(plan.whatsapp_enabled);
    setIncludedMessages(plan.included_messages);
    setExtraMessagePrice(plan.extra_message_price);
  }, [plan]);

  const toggleModule = (modId: string) => {
    setModules((prev) => prev.map((m) => (m.id === modId ? { ...m, enabled: !m.enabled } : m)));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!plan) return;
    await updateMutation.mutateAsync({
      id: plan.id,
      payload: {
        name: planName,
        pricing_model: pricingModel,
        monthly_price: customPricing ? null : Number(monthlyPrice) || 0,
        yearly_price: customPricing ? null : Number(yearlyPrice) || 0,
        is_custom: customPricing,
        trial_enabled: freeTrial,
        trial_days: trialDays,
        max_centres: maxCentres,
        max_staff: maxStaff,
        ocr_scans_per_month: ocrScans,
        document_storage_gb: storageGb,
        modules,
        whatsapp_enabled: whatsappEnabled,
        included_messages: includedMessages,
        extra_message_price: Number(extraMessagePrice) || 0,
      },
    });
  };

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
        <form onSubmit={handleSave} className="w-full space-y-5 px-4 py-5 sm:px-6 lg:px-8">
          <SuperAdminHeader activeTab="plans" />

          <Link
            href="/superadmin/plans"
            className="inline-flex items-center gap-1 text-sm font-medium text-[#4B5563] hover:text-[#111827]"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Subscription Plans</span>
          </Link>

          {planQuery.isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-16 w-full rounded-2xl" />
              <Skeleton className="h-96 w-full rounded-2xl" />
            </div>
          ) : !plan ? (
            <div className="rounded-2xl border bg-white p-10 text-center text-sm text-[#6B7280]">
              Plan not found.
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-2xl font-bold tracking-tight text-[#111827] sm:text-[28px]">
                    Edit Plan
                  </h1>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{planName}</span>
                    <span className="font-normal text-[#166534]/80">{plan.status}</span>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => router.push("/superadmin/plans")}
                    className="inline-flex h-10 items-center rounded-full border border-[#E5E7EB] bg-white px-5 text-sm font-medium text-[#111827] transition-colors hover:bg-[#F9FAFB]"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={updateMutation.isPending}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0B3B35]"
                  >
                    <Check className="h-4 w-4" />
                    <span>{updateMutation.isPending ? "Saving..." : "Save Plan"}</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <section className="rounded-2xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs lg:col-span-6">
                  <h2 className="text-lg font-bold text-[#111827]">Plan &amp; Pricing</h2>
                  <p className="mt-0.5 mb-5 text-sm text-[#6B7280]">
                    Configure plan details, pricing, and trial settings.
                  </p>

                  <div className="space-y-4">
                    <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12">
                      <label
                        htmlFor="plan_name"
                        className="text-sm font-medium text-[#111827] sm:col-span-4"
                      >
                        Plan name <span className="text-destructive">*</span>
                      </label>
                      <input
                        id="plan_name"
                        value={planName}
                        onChange={(e) => setPlanName(e.target.value)}
                        className="h-10 rounded-lg border border-[#D1D5DB] bg-white px-3 text-sm text-[#111827] sm:col-span-8"
                      />
                    </div>

                    <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12">
                      <label
                        htmlFor="pricing_model"
                        className="text-sm font-medium text-[#111827] sm:col-span-4"
                      >
                        Pricing model
                      </label>
                      <select
                        id="pricing_model"
                        value={pricingModel}
                        onChange={(e) => setPricingModel(e.target.value as "Flat" | "Per-Centre")}
                        className="h-10 rounded-lg border border-[#D1D5DB] bg-white px-3 text-sm text-[#111827] sm:col-span-8"
                      >
                        <option value="Per-Centre">Per-Centre (₹ / centre)</option>
                        <option value="Flat">Flat Rate (whole organisation)</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12">
                      <label
                        htmlFor="monthly_price"
                        className="text-sm font-medium text-[#111827] sm:col-span-4"
                      >
                        Monthly price <span className="text-destructive">*</span>
                      </label>
                      <div className="flex h-10 items-center overflow-hidden rounded-lg border border-[#D1D5DB] bg-white sm:col-span-8">
                        <span className="flex h-full items-center border-r border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#4B5563]">
                          ₹
                        </span>
                        <input
                          id="monthly_price"
                          value={monthlyPrice}
                          onChange={(e) => {
                            const val = e.target.value;
                            setMonthlyPrice(val);
                            if (pricingModel === "Per-Centre") {
                              setYearlyPrice(String((Number(val) || 0) * 12));
                            }
                          }}
                          className="h-full w-full px-3 text-sm text-[#111827] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12">
                      <label
                        htmlFor="yearly_price"
                        className="text-sm font-medium text-[#111827] sm:col-span-4"
                      >
                        Yearly price <span className="text-destructive">*</span>
                      </label>
                      <div className="flex h-10 items-center overflow-hidden rounded-lg border border-[#D1D5DB] bg-white sm:col-span-8">
                        <span className="flex h-full items-center border-r border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#4B5563]">
                          ₹
                        </span>
                        <input
                          id="yearly_price"
                          value={yearlyPrice}
                          onChange={(e) => setYearlyPrice(e.target.value)}
                          className="h-full w-full px-3 text-sm text-[#111827] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 items-center gap-2 pt-1 sm:grid-cols-12">
                      <div className="sm:col-span-4">
                        <div className="text-sm font-medium text-[#111827]">Free trial</div>
                        <div className="text-xs text-[#6B7280]">
                          Allow new organisations to try this plan.
                        </div>
                      </div>
                      <div className="sm:col-span-8">
                        <ToggleSwitch
                          checked={freeTrial}
                          onChange={setFreeTrial}
                          label="Enable free trial"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-12">
                      <label
                        htmlFor="trial_days"
                        className="text-sm font-medium text-[#111827] sm:col-span-4"
                      >
                        Trial days <span className="text-destructive">*</span>
                      </label>
                      <input
                        id="trial_days"
                        type="number"
                        min={0}
                        value={trialDays}
                        onChange={(e) => setTrialDays(Number(e.target.value))}
                        className="h-10 rounded-lg border border-[#D1D5DB] bg-white px-3 text-sm text-[#111827] sm:col-span-8"
                      />
                    </div>

                    <div className="grid grid-cols-1 items-center gap-2 pt-1 sm:grid-cols-12">
                      <div className="sm:col-span-4">
                        <div className="text-sm font-medium text-[#111827]">
                          Custom enterprise pricing
                        </div>
                        <div className="text-xs text-[#6B7280]">
                          Show &ldquo;Contact us&rdquo; for large or custom requirements.
                        </div>
                      </div>
                      <div className="sm:col-span-8">
                        <ToggleSwitch
                          checked={customPricing}
                          onChange={setCustomPricing}
                          label="Enable custom enterprise pricing"
                        />
                      </div>
                    </div>
                  </div>
                </section>

                <section
                  id="modules"
                  className="rounded-2xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs lg:col-span-6"
                >
                  <h2 className="text-lg font-bold text-[#111827]">Module Access</h2>
                  <p className="mt-0.5 mb-4 text-sm text-[#6B7280]">
                    Choose which modules are available in this plan.
                  </p>

                  {modules.length === 0 ? (
                    <p className="text-sm text-[#6B7280]">No modules configured for this plan.</p>
                  ) : (
                    <ul className="divide-y divide-[#F3F4F6]">
                      {modules.map((mod) => (
                        <li key={mod.id} className="flex items-center justify-between gap-4 py-2.5">
                          <label className="flex cursor-pointer items-center gap-3 text-sm font-semibold text-[#111827]">
                            <input
                              type="checkbox"
                              checked={mod.enabled}
                              onChange={() => toggleModule(mod.id)}
                              className="h-4 w-4 rounded border-[#D1D5DB] accent-[#104D45]"
                            />
                            <span>{mod.name}</span>
                          </label>
                          <span className="text-right text-xs text-[#4B5563]">
                            {mod.description}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>

                <section className="rounded-2xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs lg:col-span-6">
                  <h2 className="text-lg font-bold text-[#111827]">Usage Limits</h2>
                  <p className="mt-0.5 mb-5 text-sm text-[#6B7280]">
                    Set the usage quotas for this plan.
                  </p>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {pricingModel !== "Per-Centre" ? (
                      <div className="space-y-1.5">
                        <label htmlFor="max_centres" className="text-sm font-medium text-[#111827]">
                          Max centres <span className="text-destructive">*</span>
                        </label>
                        <input
                          id="max_centres"
                          type="number"
                          min={1}
                          value={maxCentres}
                          onChange={(e) => setMaxCentres(Number(e.target.value))}
                          className="h-10 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 text-sm text-[#111827]"
                        />
                      </div>
                    ) : null}

                    <div className="space-y-1.5">
                      <label htmlFor="max_staff" className="text-sm font-medium text-[#111827]">
                        {pricingModel === "Per-Centre" ? "Max staff / centre" : "Max staff"}{" "}
                        <span className="text-destructive">*</span>
                      </label>
                      <input
                        id="max_staff"
                        type="number"
                        min={1}
                        value={maxStaff}
                        onChange={(e) => setMaxStaff(Number(e.target.value))}
                        className="h-10 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 text-sm text-[#111827]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="ocr_scans" className="text-sm font-medium text-[#111827]">
                        OCR scans / month <span className="text-destructive">*</span>
                      </label>
                      <input
                        id="ocr_scans"
                        type="number"
                        min={0}
                        value={ocrScans}
                        onChange={(e) => setOcrScans(Number(e.target.value))}
                        className="h-10 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 text-sm text-[#111827]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="doc_storage" className="text-sm font-medium text-[#111827]">
                        Document storage (GB) <span className="text-destructive">*</span>
                      </label>
                      <select
                        id="doc_storage"
                        value={storageGb}
                        onChange={(e) => setStorageGb(Number(e.target.value))}
                        className="h-10 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 text-sm text-[#111827]"
                      >
                        {[1, 2, 5, 10, 50].map((opt) => (
                          <option key={opt} value={opt}>
                            {opt} GB
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </section>

                <section className="rounded-2xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs lg:col-span-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-lg font-bold text-[#111827]">Messaging Add-ons</h2>
                    <span className="rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
                      Optional add-on
                    </span>
                  </div>
                  <p className="mt-0.5 mb-5 text-sm text-[#6B7280]">
                    Enable and configure additional messaging services for this plan.
                  </p>

                  <div className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <div className="text-sm font-semibold text-[#111827]">
                          Enable WhatsApp add-on
                        </div>
                        <div className="text-xs text-[#6B7280]">
                          Send PUC alerts, renewals and updates via WhatsApp.
                        </div>
                      </div>
                      <ToggleSwitch
                        checked={whatsappEnabled}
                        onChange={setWhatsappEnabled}
                        label="Enable WhatsApp add-on"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="included_messages"
                          className="text-sm font-medium text-[#111827]"
                        >
                          Included messages / month <span className="text-destructive">*</span>
                        </label>
                        <input
                          id="included_messages"
                          type="number"
                          min={0}
                          value={includedMessages}
                          onChange={(e) => setIncludedMessages(Number(e.target.value))}
                          className="h-10 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 text-sm text-[#111827]"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="extra_message_price"
                          className="text-sm font-medium text-[#111827]"
                        >
                          Extra message price <span className="text-destructive">*</span>
                        </label>
                        <div className="flex h-10 items-center overflow-hidden rounded-lg border border-[#D1D5DB] bg-white">
                          <span className="flex h-full items-center border-r border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#4B5563]">
                            ₹
                          </span>
                          <input
                            id="extra_message_price"
                            value={extraMessagePrice}
                            onChange={(e) => setExtraMessagePrice(e.target.value)}
                            className="h-full w-full px-3 text-sm text-[#111827] focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            </>
          )}
        </form>
      </div>
    </PermissionGuard>
  );
}
