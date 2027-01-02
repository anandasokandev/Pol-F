"use client";

import {
  Archive,
  Building2,
  Check,
  ChevronDown,
  Eye,
  Layers,
  MoreHorizontal,
  Pause,
  Pencil,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";

import { AccessDeniedCard } from "@/components/shared/access-denied-card";
import { SuperAdminHeader } from "@/components/superadmin/superadmin-header";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { PermissionGuard } from "@/features/auth/components/permission-guard";
import { DEFAULT_PLAN_MODULES } from "@/features/superadmin/constants/plan-modules";
import {
  useArchivePlan,
  useCreatePlan,
  usePlans,
  useRestorePlan,
} from "@/features/superadmin/hooks/use-superadmin";
import type { PlanRecord, PlanStatus } from "@/features/superadmin/types/superadmin.types";

type StatusTab = "All" | PlanStatus;

function PlanStatusPill({ status }: { status: PlanStatus | string }) {
  if (status === "Active") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
        Active
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F4F6] px-3 py-1 text-xs font-semibold text-[#374151]">
      <Pause className="h-3 w-3" aria-hidden="true" />
      {status}
    </span>
  );
}

export function PlansView() {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<StatusTab>("All");
  const [search, setSearch] = React.useState("");
  const [cycleFilter, setCycleFilter] = React.useState("Billing cycle");
  const [statusFilter, setStatusFilter] = React.useState("Status");

  const [createOpen, setCreateOpen] = React.useState(false);
  const [createCustom, setCreateCustom] = React.useState(false);
  const [viewPlan, setViewPlan] = React.useState<PlanRecord | null>(null);
  const [planName, setPlanName] = React.useState("");
  const [pricingModel, setPricingModel] = React.useState<"Flat" | "Per-Centre">("Per-Centre");
  const [monthlyPrice, setMonthlyPrice] = React.useState("99");
  const [yearlyPrice, setYearlyPrice] = React.useState("999");

  const effectiveStatus =
    statusFilter !== "Status" ? statusFilter : activeTab !== "All" ? activeTab : undefined;

  const plansQuery = usePlans({
    search: search.trim() || undefined,
    status: effectiveStatus,
    billing_cycle: cycleFilter !== "Billing cycle" ? cycleFilter : undefined,
  });

  const createMutation = useCreatePlan();
  const archiveMutation = useArchivePlan();
  const restoreMutation = useRestorePlan();

  const counts = plansQuery.data?.counts ?? { All: 0, Active: 0, Archived: 0 };
  const plans = React.useMemo(() => plansQuery.data?.data ?? [], [plansQuery.data?.data]);
  const customEnterprisePlan = React.useMemo(() => plans.find((p) => p.is_custom) ?? null, [plans]);

  const statusTabs: { id: StatusTab; label: string; count: number }[] = [
    { id: "All", label: "All Plans", count: counts.All ?? 0 },
    { id: "Active", label: "Active", count: counts.Active ?? 0 },
    { id: "Archived", label: "Archived", count: counts.Archived ?? 0 },
  ];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!planName.trim()) return;
    await createMutation.mutateAsync({
      name: planName.trim(),
      pricing_model: pricingModel,
      is_custom: createCustom,
      monthly_price: createCustom ? null : Number(monthlyPrice) || 0,
      yearly_price: createCustom ? null : Number(yearlyPrice) || 0,
      modules: DEFAULT_PLAN_MODULES,
    });
    setPlanName("");
    setCreateCustom(false);
    setCreateOpen(false);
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
        <div className="w-full space-y-5 px-4 py-5 sm:px-6 lg:px-8">
          <SuperAdminHeader activeTab="plans" />

          {/* Header & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
            <h1 className="text-xl font-bold tracking-tight text-[#111827] sm:text-2xl lg:text-[28px]">
              Subscription Plans
            </h1>

            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (customEnterprisePlan) {
                    router.push(`/superadmin/plans/${customEnterprisePlan.slug}`);
                  } else {
                    setCreateCustom(true);
                    setPlanName("Enterprise");
                    setCreateOpen(true);
                  }
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-2.5 text-[11px] font-medium whitespace-nowrap text-[#111827] transition-colors hover:bg-[#F9FAFB] sm:h-10 sm:gap-2 sm:px-4 sm:text-sm"
              >
                <Building2 className="h-3.5 w-3.5 shrink-0 text-[#374151] sm:h-4 sm:w-4" />
                <span>Custom Enterprise</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCreateCustom(false);
                  setCreateOpen(true);
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#104D45] px-3 text-[11px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#0B3B35] sm:h-10 sm:gap-2 sm:px-5 sm:text-sm"
              >
                <Plus className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                <span>Create Plan</span>
              </button>
            </div>
          </div>

          {/* 3 Status Summary Pills */}
          <div className="flex w-full max-w-full [scrollbar-width:none] items-center gap-1.5 overflow-x-auto pb-0.5 whitespace-nowrap [-ms-overflow-style:none] sm:flex-wrap sm:gap-3 sm:overflow-visible sm:pb-0 [&::-webkit-scrollbar]:hidden">
            {statusTabs.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setStatusFilter("Status");
                  }}
                  className={
                    isSelected
                      ? "inline-flex shrink-0 items-center gap-2 rounded-full bg-[#104D45] px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors sm:gap-4 sm:px-5 sm:py-2.5 sm:text-sm"
                      : "inline-flex shrink-0 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#111827] shadow-xs transition-colors hover:bg-[#F9FAFB] sm:gap-4 sm:px-5 sm:py-2.5 sm:text-sm"
                  }
                >
                  <span>{tab.label}</span>
                  <span
                    className={
                      isSelected
                        ? "rounded-full bg-white px-1.5 py-0.5 text-[11px] font-bold text-[#111827] sm:px-2.5 sm:text-xs"
                        : "rounded-full bg-[#F3F4F6] px-1.5 py-0.5 text-[11px] font-bold text-[#111827] sm:px-2.5 sm:text-xs"
                    }
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & Filters Bar */}
          <div className="flex flex-col gap-2 rounded-2xl border border-[#E5E7EB]/80 bg-white p-2.5 shadow-xs sm:gap-3 sm:p-3.5 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280] sm:left-3.5 sm:h-4 sm:w-4"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search plans by name, features or limits"
                aria-label="Search plans"
                className="h-9 w-full rounded-full border border-[#E5E7EB] bg-[#F9FAFB] pr-3 pl-8 text-xs text-[#111827] placeholder:text-[#6B7280] focus:border-[#104D45] focus:bg-white focus:outline-none sm:h-10 sm:pr-4 sm:pl-10 sm:text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 text-xs font-medium text-[#111827] hover:bg-white sm:h-10 sm:flex-none sm:gap-2 sm:px-4 sm:text-sm"
                  >
                    <span className="truncate">{cycleFilter}</span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B7280] sm:h-4 sm:w-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {["Billing cycle", "Monthly", "Yearly", "Custom"].map((cycle) => (
                    <DropdownMenuItem key={cycle} onClick={() => setCycleFilter(cycle)}>
                      {cycle}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-4 text-sm font-medium text-[#111827] hover:bg-white"
                  >
                    <span>{statusFilter}</span>
                    <ChevronDown className="h-4 w-4 text-[#6B7280]" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {["Status", "Active", "Archived"].map((status) => (
                    <DropdownMenuItem key={status} onClick={() => setStatusFilter(status)}>
                      {status}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Plans Table */}
          <div className="rounded-2xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs">
            {plansQuery.isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="bg-[#F9FAFB] text-xs font-semibold text-[#374151]">
                      <th className="rounded-l-lg px-4 py-3.5">Plan</th>
                      <th className="px-4 py-3.5">Monthly</th>
                      <th className="px-4 py-3.5">Yearly</th>
                      <th className="px-4 py-3.5">Trial</th>
                      <th className="px-4 py-3.5">Centres / Staff</th>
                      <th className="px-4 py-3.5">Subscribers</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="rounded-r-lg px-4 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F4F6]">
                    {plans.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-4 py-10 text-center text-sm text-[#6B7280]">
                          No plans configured yet. Click &ldquo;Create Plan&rdquo; to add one.
                        </td>
                      </tr>
                    ) : (
                      plans.map((plan) => {
                        const pct = Math.min(
                          100,
                          Math.round((plan.subscribers_count / Math.max(1, 100)) * 100)
                        );
                        return (
                          <tr key={plan.id} className="transition-colors hover:bg-[#F9FAFB]">
                            <td className="px-4 py-4">
                              <Link
                                href={`/superadmin/plans/${plan.slug}`}
                                className="font-semibold text-[#111827] hover:text-[#104D45] hover:underline"
                              >
                                {plan.name}
                              </Link>
                            </td>
                            <td className="px-4 py-4 text-[#111827]">
                              {plan.is_custom ? (
                                <span className="inline-flex rounded-full bg-[#F3F4F6] px-3 py-1 text-xs font-medium text-[#374151]">
                                  Custom
                                </span>
                              ) : (
                                <span>
                                  ₹{Number(plan.monthly_price ?? 0).toLocaleString("en-IN")}
                                  {plan.pricing_model === "Per-Centre" ? (
                                    <span className="ml-1 text-xs text-[#6B7280]">/ centre</span>
                                  ) : null}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-4 text-[#111827]">
                              {plan.is_custom ? (
                                <span className="inline-flex rounded-full bg-[#F3F4F6] px-3 py-1 text-xs font-medium text-[#374151]">
                                  Custom
                                </span>
                              ) : (
                                <span>
                                  ₹{Number(plan.yearly_price ?? 0).toLocaleString("en-IN")}
                                  {plan.pricing_model === "Per-Centre" ? (
                                    <span className="ml-1 text-xs text-[#6B7280]">/ centre</span>
                                  ) : null}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-4 text-[#374151]">
                              {plan.trial_enabled ? `${plan.trial_days} days` : "No trial"}
                            </td>
                            <td className="px-4 py-4 text-[#374151]">
                              {plan.is_custom
                                ? "Custom"
                                : plan.pricing_model === "Per-Centre"
                                  ? `Per-Centre · ${plan.max_staff} staff/centre`
                                  : `${plan.max_centres} / ${plan.max_staff}`}
                            </td>
                            <td className="px-4 py-4">
                              <div className="font-semibold text-[#111827]">
                                {plan.subscribers_count}
                              </div>
                              <div className="mt-1.5 h-2 w-28 overflow-hidden rounded-full bg-[#E5E7EB]">
                                <div
                                  className="h-full rounded-full bg-[#9AE643]"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <PlanStatusPill status={plan.status} />
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  onClick={() => setViewPlan(plan)}
                                  aria-label={`View ${plan.name} plan`}
                                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F4F6] text-[#374151] transition-colors hover:bg-[#E5E7EB]"
                                >
                                  <Eye className="h-4 w-4" />
                                </button>

                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <button
                                      type="button"
                                      aria-label={`More actions for ${plan.name}`}
                                      className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F4F6] text-[#374151] transition-colors hover:bg-[#E5E7EB]"
                                    >
                                      <MoreHorizontal className="h-4 w-4" />
                                    </button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="w-52">
                                    <DropdownMenuItem onClick={() => setViewPlan(plan)}>
                                      <Eye className="h-4 w-4" /> View plan
                                    </DropdownMenuItem>
                                    <DropdownMenuItem asChild>
                                      <Link href={`/superadmin/plans/${plan.slug}`}>
                                        <Pencil className="h-4 w-4" /> Edit plan
                                      </Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem asChild>
                                      <Link href={`/superadmin/plans/${plan.slug}#modules`}>
                                        <Layers className="h-4 w-4" /> Manage features &amp; limits
                                      </Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    {plan.status === "Archived" ? (
                                      <DropdownMenuItem
                                        onClick={() => restoreMutation.mutate(plan.id)}
                                      >
                                        <RotateCcw className="h-4 w-4" /> Restore plan
                                      </DropdownMenuItem>
                                    ) : (
                                      <DropdownMenuItem
                                        onClick={() => archiveMutation.mutate(plan.id)}
                                      >
                                        <Archive className="h-4 w-4" /> Archive plan
                                      </DropdownMenuItem>
                                    )}
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}

            <div className="mt-4 pt-2 text-xs font-medium text-[#6B7280]">
              Showing {plans.length} {plans.length === 1 ? "plan" : "plans"}
            </div>
          </div>
        </div>
      </div>

      {/* Create Plan Modal */}
      {/* View Plan Summary Modal */}
      <Dialog
        open={Boolean(viewPlan)}
        onOpenChange={(open) => {
          if (!open) setViewPlan(null);
        }}
      >
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>{viewPlan?.name}</DialogTitle>
          </DialogHeader>
          {viewPlan ? (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-1 gap-3 rounded-xl bg-[#F9FAFB] p-4 sm:grid-cols-2">
                <div>
                  <div className="text-xs text-[#6B7280]">Pricing Model</div>
                  <div className="font-semibold text-[#111827]">
                    {viewPlan.is_custom ? "Custom Enterprise" : viewPlan.pricing_model}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#6B7280]">Status</div>
                  <div className="mt-0.5">
                    <PlanStatusPill status={viewPlan.status} />
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#6B7280]">Monthly</div>
                  <div className="font-semibold text-[#111827]">
                    {viewPlan.is_custom || viewPlan.monthly_price === null
                      ? "Custom"
                      : `₹${Number(viewPlan.monthly_price).toLocaleString("en-IN")}${viewPlan.pricing_model === "Per-Centre" ? "/centre" : ""}`}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#6B7280]">Yearly</div>
                  <div className="font-semibold text-[#111827]">
                    {viewPlan.is_custom || viewPlan.yearly_price === null
                      ? "Custom"
                      : `₹${Number(viewPlan.yearly_price).toLocaleString("en-IN")}${viewPlan.pricing_model === "Per-Centre" ? "/centre" : ""}`}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#6B7280]">Trial</div>
                  <div className="font-semibold text-[#111827]">
                    {viewPlan.trial_enabled ? `${viewPlan.trial_days} days` : "Disabled"}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#6B7280]">Subscribers</div>
                  <div className="font-semibold text-[#111827]">{viewPlan.subscribers_count}</div>
                </div>
              </div>
              <DialogFooter>
                <button
                  type="button"
                  onClick={() => setViewPlan(null)}
                  className="h-10 rounded-lg border px-4 text-sm font-medium"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const slug = viewPlan.slug;
                    setViewPlan(null);
                    router.push(`/superadmin/plans/${slug}`);
                  }}
                  className="h-10 rounded-lg bg-[#104D45] px-4 text-sm font-semibold text-white"
                >
                  Edit Plan
                </button>
              </DialogFooter>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Plan</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="new_plan_name" className="text-sm font-medium">
                Plan Name
              </label>
              <input
                id="new_plan_name"
                required
                value={planName}
                onChange={(e) => setPlanName(e.target.value)}
                placeholder="Professional"
                className="border-input h-10 w-full rounded-lg border px-3 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="new_pricing_model" className="text-sm font-medium">
                Pricing Model
              </label>
              <select
                id="new_pricing_model"
                value={pricingModel}
                onChange={(e) => {
                  const next = e.target.value as "Flat" | "Per-Centre";
                  setPricingModel(next);
                  if (next === "Per-Centre") {
                    setMonthlyPrice("99");
                    setYearlyPrice(String(99 * 12));
                  } else {
                    setMonthlyPrice("299");
                    setYearlyPrice("2999");
                  }
                }}
                className="border-input h-10 w-full rounded-lg border bg-white px-3 text-sm"
              >
                <option value="Per-Centre">Per-Centre (e.g. ₹99 / centre / month)</option>
                <option value="Flat">Flat Rate (whole organisation)</option>
              </select>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="new_monthly_price" className="text-sm font-medium">
                  {pricingModel === "Per-Centre"
                    ? "Monthly / Centre (₹)"
                    : "Monthly Flat Price (₹)"}
                </label>
                <input
                  id="new_monthly_price"
                  type="number"
                  value={monthlyPrice}
                  onChange={(e) => {
                    const val = e.target.value;
                    setMonthlyPrice(val);
                    if (pricingModel === "Per-Centre") {
                      setYearlyPrice(String((Number(val) || 0) * 12));
                    }
                  }}
                  className="border-input h-10 w-full rounded-lg border px-3 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="new_yearly_price" className="text-sm font-medium">
                  {pricingModel === "Per-Centre" ? "Yearly / Centre (₹)" : "Yearly Flat Price (₹)"}
                </label>
                <input
                  id="new_yearly_price"
                  type="number"
                  value={yearlyPrice}
                  onChange={(e) => setYearlyPrice(e.target.value)}
                  className="border-input h-10 w-full rounded-lg border px-3 text-sm"
                />
              </div>
            </div>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="h-10 rounded-lg border px-4 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="h-10 rounded-lg bg-[#104D45] px-4 text-sm font-semibold text-white"
              >
                {createMutation.isPending ? "Creating..." : "Create Plan"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </PermissionGuard>
  );
}
