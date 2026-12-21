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

  const subsQuery = useSubscriptions({
    page,
    page_size: 10,
    search: search.trim() || undefined,
    status: activeTab !== "All" ? activeTab : undefined,
    plan: planFilter !== "All Plans" ? planFilter : undefined,
    billing_cycle: cycleFilter !== "Billing cycle" ? cycleFilter : undefined,
  });

  const renewMutation = useRenewSubscription();
  const cancelMutation = useCancelSubscription();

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
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h1 className="text-2xl font-bold tracking-tight text-[#111827] sm:text-[28px]">
              Subscriptions
            </h1>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => toast.info("Exporting subscriptions...")}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#111827] transition-colors hover:bg-[#F9FAFB]"
              >
                <Download className="h-4 w-4 text-[#374151]" />
                <span>Export</span>
              </button>

              <button
                type="button"
                onClick={() => toast.info("Use POST /api/v1/superadmin/subscriptions to assign.")}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0B3B35]"
              >
                <Plus className="h-4 w-4" />
                <span>Assign Subscription</span>
              </button>
            </div>
          </div>

          {/* 6 Status Summary Pills */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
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
                      ? "flex items-center justify-between rounded-full bg-[#104D45] px-4 py-3 text-sm font-semibold text-white shadow-xs transition-colors"
                      : "flex items-center justify-between rounded-full border border-[#E5E7EB] bg-white px-4 py-3 text-sm font-semibold text-[#111827] shadow-xs transition-colors hover:bg-[#F9FAFB]"
                  }
                >
                  <span className="truncate">{tab.label}</span>
                  <span
                    className={
                      isSelected
                        ? "rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-[#111827]"
                        : "rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-xs font-bold text-[#111827]"
                    }
                  >
                    {tab.count.toLocaleString("en-IN")}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & Filters Bar */}
          <div className="flex flex-col gap-3 rounded-2xl border border-[#E5E7EB]/80 bg-white p-3.5 shadow-xs lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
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
                className="h-10 w-full rounded-full border border-[#E5E7EB] bg-[#F9FAFB] pr-4 pl-10 text-sm text-[#111827] placeholder:text-[#6B7280] focus:border-[#104D45] focus:bg-white focus:outline-none"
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
                                      <Calendar className="h-4 w-4" /> Extend validity / trial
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
    </PermissionGuard>
  );
}
