"use client";

import {
  AlertCircle,
  Ban,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Download,
  Eye,
  Filter,
  MoreHorizontal,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  X,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { toast } from "sonner";

import { AccessDeniedCard } from "@/components/shared/access-denied-card";
import { SuperAdminHeader } from "@/components/superadmin/superadmin-header";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import {
  useCancelSubscription,
  useCreateSubscription,
  useOrganisations,
  usePlans,
  useRecordSubscriptionPayment,
  useRenewSubscription,
  useSubscriptions,
} from "@/features/superadmin/hooks/use-superadmin";
import type {
  PaymentVerificationStatus,
  SubscriptionStatus,
} from "@/features/superadmin/types/superadmin.types";
import { formatDate } from "@/lib/utils";

type StatusTab = "All" | SubscriptionStatus;

export function PaymentStatusPill({ payment }: { payment: PaymentVerificationStatus | string }) {
  if (payment === "Verified") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
        Verified
      </span>
    );
  }
  if (payment === "Pending") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#92400E]">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        Pending
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-[#F3F4F6] px-3 py-1 text-xs font-semibold text-[#4B5563]">
      {payment}
    </span>
  );
}

export function SubscriptionStatusPill({ status }: { status: SubscriptionStatus | string }) {
  if (status === "Active") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
        Active
      </span>
    );
  }
  if (status === "Trial") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#92400E]">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        Trial
      </span>
    );
  }
  if (status === "Expiring Soon") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#92400E]">
        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
        Expiring Soon
      </span>
    );
  }
  if (status === "Expired") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEE2E2] px-3 py-1 text-xs font-semibold text-[#991B1B]">
        <X className="h-3.5 w-3.5" aria-hidden="true" />
        Expired
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F4F6] px-3 py-1 text-xs font-semibold text-[#374151]">
      <Ban className="h-3.5 w-3.5" aria-hidden="true" />
      {status}
    </span>
  );
}

export function SubscriptionsView() {
  const [activeTab, setActiveTab] = React.useState<StatusTab>("All");
  const [search, setSearch] = React.useState("");
  const [planFilter, setPlanFilter] = React.useState("All Plans");
  const [cycleFilter, setCycleFilter] = React.useState("Billing cycle");
  const [expiryFilter, setExpiryFilter] = React.useState("Expiry date");
  const [page, setPage] = React.useState(1);

  const [assignOpen, setAssignOpen] = React.useState(false);
  const [assignOrgId, setAssignOrgId] = React.useState("");
  const [assignPlanId, setAssignPlanId] = React.useState("");
  const [assignCycle, setAssignCycle] = React.useState<"Monthly" | "Yearly">("Monthly");
  const [assignIsTrial, setAssignIsTrial] = React.useState(false);
  const [assignCentres, setAssignCentres] = React.useState("1");
  const [assignPayAmount, setAssignPayAmount] = React.useState("");
  const [assignPayRef, setAssignPayRef] = React.useState("");

  const subsQuery = useSubscriptions({
    page,
    page_size: 10,
    search: search.trim() || undefined,
    status: activeTab !== "All" ? activeTab : undefined,
    plan: planFilter !== "All Plans" ? planFilter : undefined,
    billing_cycle: cycleFilter !== "Billing cycle" ? cycleFilter : undefined,
  });

  const orgsQuery = useOrganisations({ page: 1, page_size: 100 });
  const plansQuery = usePlans({ status: "Active" });
  const orgs = orgsQuery.data?.data ?? [];
  const activePlans = plansQuery.data?.data ?? [];

  const renewMutation = useRenewSubscription();
  const cancelMutation = useCancelSubscription();
  const createSubMutation = useCreateSubscription();
  const recordPaymentMutation = useRecordSubscriptionPayment();

  const counts = subsQuery.data?.counts ?? {
    All: 0,
    Active: 0,
    Trial: 0,
    "Expiring Soon": 0,
    Expired: 0,
    Cancelled: 0,
  };
  const items = subsQuery.data?.data ?? [];
  const totalRecords = subsQuery.data?.total_records ?? 0;
  const totalPages = Math.max(1, subsQuery.data?.total_pages ?? 1);

  const statusTabs: { id: StatusTab; label: string; count: number }[] = [
    { id: "All", label: "All", count: counts.All ?? 0 },
    { id: "Active", label: "Active", count: counts.Active ?? 0 },
    { id: "Trial", label: "Trial", count: counts.Trial ?? 0 },
    { id: "Expiring Soon", label: "Expiring Soon", count: counts["Expiring Soon"] ?? 0 },
    { id: "Expired", label: "Expired", count: counts.Expired ?? 0 },
    { id: "Cancelled", label: "Cancelled", count: counts.Cancelled ?? 0 },
  ];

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
          <SuperAdminHeader activeTab="subscriptions" />

          {/* Header & Actions */}
          <div className="flex items-center justify-between gap-2">
            <h1 className="min-w-0 truncate text-lg font-bold tracking-tight text-[#111827] sm:text-2xl lg:text-[28px]">
              Subscriptions
            </h1>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
              <button
                type="button"
                onClick={() => {
                  if (items.length === 0) {
                    toast.info("No subscriptions to export.");
                    return;
                  }
                  const headers = [
                    "Code",
                    "Organisation",
                    "Plan",
                    "Billing Cycle",
                    "Expires At",
                    "Payment Status",
                    "Status",
                  ];
                  const rows = items.map((s) => [
                    s.code,
                    s.organisation_name,
                    s.plan_name,
                    s.billing_cycle,
                    s.expires_at,
                    s.payment_status,
                    s.status,
                  ]);
                  const csv = [
                    headers.join(","),
                    ...rows.map((r) =>
                      r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")
                    ),
                  ].join("\n");
                  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                  const url = URL.createObjectURL(blob);
                  const link = document.createElement("a");
                  link.href = url;
                  link.download = `subscriptions-${new Date().toISOString().slice(0, 10)}.csv`;
                  link.click();
                  URL.revokeObjectURL(url);
                  toast.success("Subscriptions exported.");
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-2.5 text-[11px] font-medium whitespace-nowrap text-[#111827] transition-colors hover:bg-[#F9FAFB] sm:h-10 sm:gap-2 sm:px-4 sm:text-sm"
              >
                <Download className="h-3.5 w-3.5 shrink-0 text-[#374151] sm:h-4 sm:w-4" />
                <span>Export</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const defaultPlan = activePlans[0];
                  const defaultCycle: "Monthly" | "Yearly" =
                    defaultPlan?.pricing_model === "Per-Centre" ? "Yearly" : "Monthly";
                  setAssignOrgId(orgs[0]?.id ?? "");
                  setAssignPlanId(defaultPlan?.id ?? "");
                  setAssignCycle(defaultCycle);
                  setAssignIsTrial(false);
                  const initialCentres = Math.max(1, orgs[0]?.centres_used ?? 1);
                  setAssignCentres(String(initialCentres));
                  const rate =
                    defaultCycle === "Yearly"
                      ? Number(
                          defaultPlan?.yearly_price ?? Number(defaultPlan?.monthly_price ?? 0) * 12
                        )
                      : Number(defaultPlan?.monthly_price ?? 0);
                  const mult = defaultPlan?.pricing_model === "Per-Centre" ? initialCentres : 1;
                  setAssignPayAmount(rate > 0 ? String(rate * mult) : "");
                  setAssignPayRef(`PAY-${Date.now().toString().slice(-6)}`);
                  setAssignOpen(true);
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#104D45] px-3 text-[11px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#0B3B35] sm:h-10 sm:gap-2 sm:px-5 sm:text-sm"
              >
                <Plus className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                <span>Assign Subscription</span>
              </button>
            </div>
          </div>

          {/* 6 Status Summary Pills */}
          <div className="flex w-full max-w-full [scrollbar-width:none] items-center gap-1.5 overflow-x-auto pb-0.5 whitespace-nowrap [-ms-overflow-style:none] sm:grid sm:grid-cols-3 sm:gap-3 sm:overflow-visible sm:pb-0 lg:grid-cols-6 [&::-webkit-scrollbar]:hidden">
            {statusTabs.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setPage(1);
                  }}
                  className={
                    isSelected
                      ? "flex shrink-0 items-center justify-between gap-2 rounded-full bg-[#104D45] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors sm:px-4 sm:py-3 sm:text-sm"
                      : "flex shrink-0 items-center justify-between gap-2 rounded-full border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#111827] shadow-xs transition-colors hover:bg-[#F9FAFB] sm:px-4 sm:py-3 sm:text-sm"
                  }
                >
                  <span className="truncate">{tab.label}</span>
                  <span
                    className={
                      isSelected
                        ? "rounded-full bg-white px-1.5 py-0.5 text-[11px] font-bold text-[#111827] sm:px-2.5 sm:text-xs"
                        : "rounded-full bg-[#F3F4F6] px-1.5 py-0.5 text-[11px] font-bold text-[#111827] sm:px-2.5 sm:text-xs"
                    }
                  >
                    {tab.count.toLocaleString("en-IN")}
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
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search organisation or subscription ID"
                aria-label="Search subscriptions"
                className="h-9 w-full rounded-full border border-[#E5E7EB] bg-[#F9FAFB] pr-3 pl-8 text-xs text-[#111827] placeholder:text-[#6B7280] focus:border-[#104D45] focus:bg-white focus:outline-none sm:h-10 sm:pr-4 sm:pl-10 sm:text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-4 text-sm font-medium text-[#111827] hover:bg-white"
                  >
                    <span>{planFilter}</span>
                    <ChevronDown className="h-4 w-4 text-[#6B7280]" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {["All Plans", "Starter", "Professional", "Enterprise"].map((plan) => (
                    <DropdownMenuItem
                      key={plan}
                      onClick={() => {
                        setPlanFilter(plan);
                        setPage(1);
                      }}
                    >
                      {plan}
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
                    <span>{cycleFilter}</span>
                    <ChevronDown className="h-4 w-4 text-[#6B7280]" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {["Billing cycle", "Monthly", "Yearly"].map((cycle) => (
                    <DropdownMenuItem
                      key={cycle}
                      onClick={() => {
                        setCycleFilter(cycle);
                        setPage(1);
                      }}
                    >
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
                    <Calendar className="h-4 w-4 text-[#4B5563]" />
                    <span>{expiryFilter}</span>
                    <ChevronDown className="h-4 w-4 text-[#6B7280]" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {["Expiry date", "Next 7 days", "Next 30 days", "Expired"].map((range) => (
                    <DropdownMenuItem key={range} onClick={() => setExpiryFilter(range)}>
                      {range}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <button
                type="button"
                onClick={() => subsQuery.refetch()}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[#104D45] py-1.5 pr-4 pl-1.5 text-sm font-medium text-white transition-colors hover:bg-[#0B3B35]"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#9AE643] text-[#104D45]">
                  <Filter className="h-3.5 w-3.5" />
                </span>
                <span>Filter</span>
              </button>
            </div>
          </div>

          {/* Subscriptions Table */}
          <div className="rounded-2xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs">
            {subsQuery.isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="bg-[#F9FAFB] text-xs font-semibold text-[#374151]">
                      <th className="rounded-l-lg px-4 py-3.5">Organisation / ID</th>
                      <th className="px-4 py-3.5">Plan</th>
                      <th className="px-4 py-3.5">Cycle</th>
                      <th className="px-4 py-3.5">Expiry Date</th>
                      <th className="px-4 py-3.5">Payment</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="rounded-r-lg px-4 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F4F6]">
                    {items.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-10 text-center text-sm text-[#6B7280]">
                          No subscriptions found.
                        </td>
                      </tr>
                    ) : (
                      items.map((sub) => (
                        <tr key={sub.id} className="transition-colors hover:bg-[#F9FAFB]">
                          <td className="px-4 py-3.5">
                            <Link
                              href={`/superadmin/subscriptions/${sub.code}`}
                              className="font-semibold text-[#111827] hover:text-[#104D45] hover:underline"
                            >
                              {sub.organisation_name}
                            </Link>
                            <div className="text-xs text-[#6B7280]">{sub.code}</div>
                          </td>
                          <td className="px-4 py-3.5 text-[#374151]">{sub.plan_name}</td>
                          <td className="px-4 py-3.5 text-[#374151]">{sub.billing_cycle}</td>
                          <td className="px-4 py-3.5 text-[#374151]">
                            {formatDate(sub.expires_at, "MMM dd, yyyy")}
                          </td>
                          <td className="px-4 py-3.5">
                            <PaymentStatusPill payment={sub.payment_status} />
                          </td>
                          <td className="px-4 py-3.5">
                            <SubscriptionStatusPill status={sub.status} />
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center justify-end gap-2">
                              <Link
                                href={`/superadmin/subscriptions/${sub.code}`}
                                aria-label={`View ${sub.organisation_name} subscription`}
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F4F6] text-[#374151] transition-colors hover:bg-[#E5E7EB]"
                              >
                                <Eye className="h-4 w-4" />
                              </Link>

                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <button
                                    type="button"
                                    aria-label={`More actions for ${sub.code}`}
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F4F6] text-[#374151] transition-colors hover:bg-[#E5E7EB]"
                                  >
                                    <MoreHorizontal className="h-4 w-4" />
                                  </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-52">
                                  <DropdownMenuItem asChild>
                                    <Link href={`/superadmin/subscriptions/${sub.code}`}>
                                      <Eye className="h-4 w-4" /> View subscription
                                    </Link>
                                  </DropdownMenuItem>
                                  <DropdownMenuItem asChild>
                                    <Link href={`/superadmin/subscriptions/${sub.code}`}>
                                      <Pencil className="h-4 w-4" /> Change plan
                                    </Link>
                                  </DropdownMenuItem>
                                  <DropdownMenuItem asChild>
                                    <Link href={`/superadmin/subscriptions/${sub.code}`}>
                                      <Calendar className="h-4 w-4" />{" "}
                                      {sub.status === "Trial" ? "Extend trial" : "Extend validity"}
                                    </Link>
                                  </DropdownMenuItem>
                                  <DropdownMenuItem asChild>
                                    <Link href={`/superadmin/subscriptions/${sub.code}`}>
                                      <CreditCard className="h-4 w-4" /> Record payment
                                    </Link>
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() =>
                                      toast.success(`Reminder sent to ${sub.organisation_name}`)
                                    }
                                  >
                                    <Send className="h-4 w-4" /> Send reminder
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => renewMutation.mutate(sub.id)}>
                                    <RefreshCw className="h-4 w-4" /> Renew subscription
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() => cancelMutation.mutate(sub.id)}
                                    className="text-destructive focus:text-destructive"
                                  >
                                    <Ban className="h-4 w-4" /> Cancel subscription
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination Footer */}
            <div className="mt-5 flex flex-col items-center justify-between gap-3 pt-2 sm:flex-row">
              <div className="text-xs font-medium text-[#6B7280]">
                Showing {items.length} of {totalRecords.toLocaleString("en-IN")} subscriptions
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F9FAFB] disabled:opacity-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="flex h-9 min-w-[36px] items-center justify-center rounded-xl bg-[#104D45] px-3 text-xs font-semibold text-white">
                  {page}
                </span>
                <button
                  type="button"
                  aria-label="Next page"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F9FAFB] disabled:opacity-50"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Assign Subscription Modal */}
      <Dialog open={assignOpen} onOpenChange={setAssignOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Assign Subscription</DialogTitle>
            <DialogDescription>
              Assign a subscription plan or trial to an organisation.
            </DialogDescription>
          </DialogHeader>
          {(() => {
            const selectedOrg = orgs.find((o) => o.id === assignOrgId);
            const chosenPlan = activePlans.find((p) => p.id === assignPlanId);
            const hasExistingActive = Boolean(
              selectedOrg?.subscription_id && selectedOrg?.has_active_subscription
            );
            const isSamePlanRenewal = Boolean(
              hasExistingActive &&
              !assignIsTrial &&
              chosenPlan &&
              selectedOrg?.plan_name === chosenPlan.name &&
              selectedOrg?.billing_cycle === assignCycle
            );
            const durationDays = assignIsTrial
              ? Math.max(1, chosenPlan?.trial_days ?? 14)
              : assignCycle === "Yearly"
                ? 365
                : 30;
            const baseDate =
              isSamePlanRenewal && selectedOrg?.expires_at
                ? new Date(Math.max(new Date(selectedOrg.expires_at).getTime(), Date.now()))
                : new Date();
            const newExpiryDate = new Date(baseDate.getTime() + durationDays * 24 * 60 * 60 * 1000);

            return (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!assignOrgId || !chosenPlan) return;
                  if (isSamePlanRenewal && selectedOrg?.subscription_id) {
                    await renewMutation.mutateAsync(selectedOrg.subscription_id);
                    const amt = Number(assignPayAmount) || 0;
                    if (amt > 0) {
                      await recordPaymentMutation.mutateAsync({
                        id: selectedOrg.subscription_id,
                        payload: {
                          amount: amt,
                          reference:
                            assignPayRef.trim() || `PAY-${Date.now().toString().slice(-6)}`,
                        },
                      });
                    }
                    setAssignOpen(false);
                    return;
                  }

                  const billedCentres =
                    chosenPlan.pricing_model === "Per-Centre"
                      ? Math.max(1, selectedOrg?.centres_used ?? 1, Number(assignCentres) || 1)
                      : 1;
                  const created = await createSubMutation.mutateAsync({
                    organisation_id: assignOrgId,
                    plan_id: chosenPlan.id,
                    billing_cycle: assignCycle,
                    duration_days: durationDays,
                    is_trial: assignIsTrial,
                    ...(chosenPlan.pricing_model === "Per-Centre"
                      ? { purchased_centres: billedCentres }
                      : {}),
                  });
                  const amt = !assignIsTrial ? Number(assignPayAmount) || 0 : 0;
                  if (amt > 0) {
                    await recordPaymentMutation.mutateAsync({
                      id: created.id,
                      payload: {
                        amount: amt,
                        reference: assignPayRef.trim() || `PAY-${Date.now().toString().slice(-6)}`,
                      },
                    });
                  }
                  setAssignOpen(false);
                }}
                className="space-y-4"
              >
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#374151]">
                    Organisation
                  </label>
                  <select
                    required
                    value={assignOrgId}
                    onChange={(e) => {
                      const oid = e.target.value;
                      setAssignOrgId(oid);
                      const orgObj = orgs.find((o) => o.id === oid);
                      const p = activePlans.find((item) => item.id === assignPlanId);
                      if (orgObj && p) {
                        const c = Math.max(1, orgObj.centres_used);
                        setAssignCentres(String(c));
                        const rate =
                          assignCycle === "Yearly"
                            ? Number(p.yearly_price ?? Number(p.monthly_price ?? 0) * 12)
                            : Number(p.monthly_price ?? 0);
                        setAssignPayAmount(
                          String(p.pricing_model === "Per-Centre" ? rate * c : rate)
                        );
                      }
                    }}
                    className="border-input h-10 w-full rounded-lg border bg-white px-3 text-sm"
                  >
                    <option value="">Select organisation</option>
                    {orgs.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name} ({o.code})
                      </option>
                    ))}
                  </select>
                </div>

                {hasExistingActive && selectedOrg ? (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs">
                    <div className="font-semibold text-amber-900">
                      {isSamePlanRenewal
                        ? "Renewal (same plan & cycle — extends from current expiry)"
                        : "Active subscription already exists"}
                    </div>
                    {!isSamePlanRenewal ? (
                      <p className="mt-1 text-amber-800">
                        Cannot assign a new subscription or trial while an active subscription is
                        running. Use <strong>Change Plan</strong> or <strong>Renew</strong> on the
                        existing subscription instead.
                      </p>
                    ) : null}
                    <div className="mt-2 grid grid-cols-2 gap-2 text-[#374151]">
                      <div>
                        <div className="text-[#6B7280]">Current Plan</div>
                        <div className="font-semibold text-[#111827]">
                          {selectedOrg.plan_name ?? "—"} ({selectedOrg.billing_cycle ?? "Monthly"})
                        </div>
                      </div>
                      <div>
                        <div className="text-[#6B7280]">Current Expiry</div>
                        <div className="font-semibold text-[#111827]">
                          {selectedOrg.expires_at ? formatDate(selectedOrg.expires_at) : "—"}
                        </div>
                      </div>
                      {isSamePlanRenewal ? (
                        <>
                          <div>
                            <div className="text-[#6B7280]">Renewed Plan</div>
                            <div className="font-semibold text-[#104D45]">
                              {chosenPlan?.name ?? "—"} ({assignCycle})
                            </div>
                          </div>
                          <div>
                            <div className="text-[#6B7280]">New Expiry</div>
                            <div className="font-semibold text-[#104D45]">
                              {formatDate(newExpiryDate.toISOString())}
                            </div>
                          </div>
                        </>
                      ) : null}
                    </div>
                  </div>
                ) : null}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#374151]">Plan</label>
                    <select
                      required
                      value={assignPlanId}
                      onChange={(e) => {
                        const pid = e.target.value;
                        setAssignPlanId(pid);
                        const p = activePlans.find((item) => item.id === pid);
                        if (p) {
                          const nextCycle: "Monthly" | "Yearly" =
                            p.pricing_model === "Per-Centre" ? "Yearly" : assignCycle;
                          setAssignCycle(nextCycle);
                          const rate =
                            nextCycle === "Yearly"
                              ? Number(p.yearly_price ?? Number(p.monthly_price ?? 0) * 12)
                              : Number(p.monthly_price ?? 0);
                          const orgObj = orgs.find((o) => o.id === assignOrgId);
                          const mult =
                            p.pricing_model === "Per-Centre"
                              ? Math.max(1, orgObj?.centres_used ?? 1, Number(assignCentres) || 1)
                              : 1;
                          setAssignPayAmount(String(rate * mult));
                        }
                      }}
                      className="border-input h-10 w-full rounded-lg border bg-white px-3 text-sm"
                    >
                      <option value="">Select plan</option>
                      {activePlans.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({p.pricing_model})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#374151]">Cycle</label>
                    <select
                      value={assignIsTrial ? "Trial" : assignCycle}
                      onChange={(e) => {
                        const v = e.target.value;
                        if (v === "Trial") {
                          setAssignIsTrial(true);
                        } else {
                          setAssignIsTrial(false);
                          const nextCycle = v as "Monthly" | "Yearly";
                          setAssignCycle(nextCycle);
                          const p = activePlans.find((item) => item.id === assignPlanId);
                          if (p) {
                            const rate =
                              nextCycle === "Yearly"
                                ? Number(p.yearly_price ?? Number(p.monthly_price ?? 0) * 12)
                                : Number(p.monthly_price ?? 0);
                            const orgObj = orgs.find((o) => o.id === assignOrgId);
                            const mult =
                              p.pricing_model === "Per-Centre"
                                ? Math.max(1, orgObj?.centres_used ?? 1, Number(assignCentres) || 1)
                                : 1;
                            setAssignPayAmount(String(rate * mult));
                          }
                        }
                      }}
                      className="border-input h-10 w-full rounded-lg border bg-white px-3 text-sm"
                    >
                      {activePlans.find((p) => p.id === assignPlanId)?.pricing_model !==
                      "Per-Centre" ? (
                        <option value="Monthly">Monthly</option>
                      ) : null}
                      <option value="Yearly">Yearly (charged annually)</option>
                      <option value="Trial">Free Trial</option>
                    </select>
                  </div>
                </div>

                {activePlans.find((p) => p.id === assignPlanId)?.pricing_model === "Per-Centre" ? (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#374151]">
                      Number of Centres (billed upfront)
                    </label>
                    <input
                      type="number"
                      min={Math.max(1, orgs.find((o) => o.id === assignOrgId)?.centres_used ?? 1)}
                      value={assignCentres}
                      onChange={(e) => {
                        const val = e.target.value;
                        setAssignCentres(val);
                        const p = activePlans.find((item) => item.id === assignPlanId);
                        if (p) {
                          const rate =
                            assignCycle === "Yearly"
                              ? Number(p.yearly_price ?? Number(p.monthly_price ?? 0) * 12)
                              : Number(p.monthly_price ?? 0);
                          const orgObj = orgs.find((o) => o.id === assignOrgId);
                          const mult = Math.max(1, orgObj?.centres_used ?? 1, Number(val) || 1);
                          setAssignPayAmount(String(rate * mult));
                        }
                      }}
                      className="border-input h-10 w-full rounded-lg border px-3 text-sm"
                    />
                  </div>
                ) : null}

                {!assignIsTrial ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#374151]">
                        Payment Amount (₹, optional)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={assignPayAmount}
                        onChange={(e) => setAssignPayAmount(e.target.value)}
                        className="border-input h-10 w-full rounded-lg border px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#374151]">
                        Payment Reference
                      </label>
                      <input
                        type="text"
                        value={assignPayRef}
                        onChange={(e) => setAssignPayRef(e.target.value)}
                        className="border-input h-10 w-full rounded-lg border px-3 text-sm"
                      />
                    </div>
                  </div>
                ) : null}

                <DialogFooter>
                  <button
                    type="button"
                    onClick={() => setAssignOpen(false)}
                    className="h-10 rounded-lg border px-4 text-sm font-medium"
                  >
                    Cancel
                  </button>
                  {hasExistingActive && !isSamePlanRenewal && selectedOrg?.subscription_code ? (
                    <Link
                      href={`/superadmin/subscriptions/${selectedOrg.subscription_code}`}
                      onClick={() => setAssignOpen(false)}
                      className="inline-flex h-10 items-center rounded-lg bg-[#104D45] px-4 text-sm font-semibold text-white"
                    >
                      Open Subscription (Change Plan)
                    </Link>
                  ) : (
                    <button
                      type="submit"
                      disabled={
                        createSubMutation.isPending ||
                        renewMutation.isPending ||
                        recordPaymentMutation.isPending ||
                        (hasExistingActive && !isSamePlanRenewal)
                      }
                      className="h-10 rounded-lg bg-[#104D45] px-4 text-sm font-semibold text-white disabled:opacity-50"
                    >
                      {createSubMutation.isPending || renewMutation.isPending
                        ? "Saving..."
                        : isSamePlanRenewal
                          ? "Renew Subscription"
                          : "Assign & Activate"}
                    </button>
                  )}
                </DialogFooter>
              </form>
            );
          })()}
        </DialogContent>
      </Dialog>
    </PermissionGuard>
  );
}
