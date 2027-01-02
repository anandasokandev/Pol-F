"use client";

import {
  ArrowRight,
  ArrowUpRight,
  Calculator,
  Calendar,
  Check,
  ChevronDown,
  CreditCard,
  Download,
  Filter,
  Layers,
  RotateCcw,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";

import { AccessDeniedCard } from "@/components/shared/access-denied-card";
import { SuperAdminHeader } from "@/components/superadmin/superadmin-header";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { PermissionGuard } from "@/features/auth/components/permission-guard";
import { useSuperAdminReports } from "@/features/superadmin/hooks/use-superadmin";

type ReportTab = "Overview" | "Revenue" | "Subscriptions" | "Organisations" | "Centres";

const REPORT_TABS: ReportTab[] = [
  "Overview",
  "Revenue",
  "Subscriptions",
  "Organisations",
  "Centres",
];

export function ReportsView() {
  const [activeTab, setActiveTab] = React.useState<ReportTab>("Overview");
  const [planFilter, setPlanFilter] = React.useState("All Plans");
  const [dateRange, setDateRange] = React.useState("01 Jul – 31 Dec 2026");
  const [groupBy, setGroupBy] = React.useState("Monthly");

  const reportsQuery = useSuperAdminReports(planFilter);
  const data = reportsQuery.data;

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
          <SuperAdminHeader activeTab="reports" />

          <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
            <h1 className="text-xl font-bold tracking-tight text-[#111827] sm:text-[28px]">
              Reports
            </h1>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toast.info("Exporting PDF...")}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-[#111827] transition-colors hover:bg-[#F9FAFB] sm:h-10 sm:gap-2 sm:px-4 sm:text-sm"
              >
                <Download className="h-3.5 w-3.5 text-[#374151] sm:h-4 sm:w-4" />
                <span>Export PDF</span>
              </button>

              <button
                type="button"
                onClick={() => toast.info("Exporting CSV...")}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-[#111827] transition-colors hover:bg-[#F9FAFB] sm:h-10 sm:gap-2 sm:px-4 sm:text-sm"
              >
                <Download className="h-3.5 w-3.5 text-[#374151] sm:h-4 sm:w-4" />
                <span>Export CSV</span>
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:gap-2.5 sm:overflow-visible sm:pb-0">
            {REPORT_TABS.map((tab) => {
              const isSelected = activeTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={
                    isSelected
                      ? "shrink-0 rounded-full bg-[#104D45] px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-white shadow-xs transition-colors sm:px-5 sm:py-2 sm:text-sm"
                      : "shrink-0 rounded-full border border-[#E5E7EB] bg-white px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-[#111827] shadow-xs transition-colors hover:bg-[#F9FAFB] sm:px-5 sm:py-2 sm:text-sm"
                  }
                >
                  {tab}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-2.5 rounded-2xl border border-[#E5E7EB]/80 bg-white p-3 shadow-xs sm:p-3.5 lg:flex-row lg:items-center lg:justify-between">
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:gap-3">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex h-9 w-full min-w-0 items-center justify-between gap-2 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-xs font-medium text-[#111827] hover:bg-white sm:h-10 sm:w-auto sm:gap-3 sm:px-4 sm:text-sm"
                  >
                    <span className="truncate">{planFilter}</span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B7280] sm:h-4 sm:w-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  {["All Plans", "Starter", "Professional", "Enterprise"].map((plan) => (
                    <DropdownMenuItem key={plan} onClick={() => setPlanFilter(plan)}>
                      {plan}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex h-9 w-full min-w-0 items-center justify-between gap-2 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-xs font-medium text-[#111827] hover:bg-white sm:h-10 sm:w-auto sm:gap-2.5 sm:px-4 sm:text-sm"
                  >
                    <span className="flex min-w-0 items-center gap-1.5 sm:gap-2.5">
                      <Calendar className="h-3.5 w-3.5 shrink-0 text-[#4B5563] sm:h-4 sm:w-4" />
                      <span className="truncate">{dateRange}</span>
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B7280] sm:h-4 sm:w-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  {["01 Jul – 31 Dec 2026", "01 Jan – 30 Jun 2026", "Last 90 days"].map((range) => (
                    <DropdownMenuItem key={range} onClick={() => setDateRange(range)}>
                      {range}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="col-span-2 inline-flex h-9 w-full min-w-0 items-center justify-between gap-2 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-xs font-medium text-[#111827] hover:bg-white sm:col-span-1 sm:h-10 sm:w-auto sm:gap-2.5 sm:px-4 sm:text-sm"
                  >
                    <span className="truncate">Group by: {groupBy}</span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B7280] sm:h-4 sm:w-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start">
                  {["Monthly", "Quarterly", "Weekly"].map((g) => (
                    <DropdownMenuItem key={g} onClick={() => setGroupBy(g)}>
                      {g}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <button
              type="button"
              onClick={() => reportsQuery.refetch()}
              className="inline-flex h-9 items-center justify-center gap-2 self-stretch rounded-full bg-[#104D45] py-1.5 pr-4 pl-1.5 text-xs font-medium text-white transition-colors hover:bg-[#0B3B35] sm:h-10 sm:self-start sm:text-sm lg:self-auto"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#9AE643] text-[#104D45]">
                <Filter className="h-3.5 w-3.5" />
              </span>
              <span>Filter</span>
            </button>
          </div>

          {reportsQuery.isLoading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="h-36 rounded-2xl" />
              ))}
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="relative">
                <section
                  aria-label="Report metrics"
                  className="grid snap-x snap-mandatory auto-cols-[minmax(175px,72%)] grid-flow-col gap-3 overflow-x-auto pb-1 sm:snap-none sm:auto-cols-auto sm:grid-flow-row sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:pb-0 xl:grid-cols-4"
                >
                  <div className="relative snap-start overflow-hidden rounded-2xl bg-gradient-to-br from-[#A6F04D] via-[#92E53B] to-[#7CD92B] p-4 text-[#111827] shadow-xs sm:p-5">
                    <div className="flex items-start justify-between">
                      <span className="text-xs font-semibold text-[#111827]/90 sm:text-sm">
                        Actual Collections
                      </span>
                      <Link
                        href="/superadmin/subscriptions"
                        aria-label="View collections"
                        className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#111827] shadow-xs transition-transform hover:scale-105 sm:h-9 sm:w-9"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      </Link>
                    </div>
                    <div className="mt-2.5 text-2xl font-bold tracking-tight sm:mt-3 sm:text-3xl xl:text-4xl">
                      ₹{(data?.actual_collections ?? 0).toLocaleString("en-IN")}
                    </div>
                    <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/85 px-2.5 py-1 text-[11px] font-medium text-[#111827] sm:mt-4 sm:px-3 sm:text-xs">
                      <CreditCard className="h-3.5 w-3.5 text-[#104D45]" aria-hidden="true" />
                      <span>Payments received in period</span>
                    </div>
                  </div>

                  <div className="snap-start rounded-2xl border border-[#E5E7EB]/80 bg-white p-4 shadow-xs sm:p-5">
                    <div className="flex items-start justify-between">
                      <span className="text-xs font-semibold text-[#374151] sm:text-sm">MRR</span>
                      <Link
                        href="/superadmin/subscriptions"
                        aria-label="View MRR"
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#111827] transition-colors hover:bg-[#F9FAFB] sm:h-9 sm:w-9"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      </Link>
                    </div>
                    <div className="mt-2.5 text-2xl font-bold tracking-tight text-[#111827] sm:mt-3 sm:text-3xl xl:text-4xl">
                      ₹{(data?.mrr ?? 0).toLocaleString("en-IN")}
                    </div>
                    <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#ECFCCB] px-2.5 py-1 text-[11px] font-medium text-[#374151] sm:mt-4 sm:px-3 sm:text-xs">
                      <Layers className="h-3.5 w-3.5 text-[#104D45]" aria-hidden="true" />
                      <span>Monthly recurring revenue</span>
                    </div>
                  </div>

                  <div className="snap-start rounded-2xl border border-[#E5E7EB]/80 bg-white p-4 shadow-xs sm:p-5">
                    <div className="flex items-start justify-between">
                      <span className="text-xs font-semibold text-[#374151] sm:text-sm">ARR</span>
                      <Link
                        href="/superadmin/plans"
                        aria-label="View ARR"
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#111827] transition-colors hover:bg-[#F9FAFB] sm:h-9 sm:w-9"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      </Link>
                    </div>
                    <div className="mt-2.5 text-2xl font-bold tracking-tight text-[#111827] sm:mt-3 sm:text-3xl xl:text-4xl">
                      ₹{(data?.arr ?? 0).toLocaleString("en-IN")}
                    </div>
                    <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#ECFCCB] px-2.5 py-1 text-[11px] font-medium text-[#374151] sm:mt-4 sm:px-3 sm:text-xs">
                      <Calculator className="h-3.5 w-3.5 text-[#104D45]" aria-hidden="true" />
                      <span>MRR &times; 12</span>
                    </div>
                  </div>

                  <div className="snap-start rounded-2xl border border-[#E5E7EB]/80 bg-white p-4 shadow-xs sm:p-5">
                    <div className="flex items-start justify-between">
                      <span className="text-xs font-semibold text-[#374151] sm:text-sm">
                        Refunds
                      </span>
                      <Link
                        href="/superadmin/subscriptions"
                        aria-label="View refunds"
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#111827] transition-colors hover:bg-[#F9FAFB] sm:h-9 sm:w-9"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                      </Link>
                    </div>
                    <div className="mt-2.5 text-2xl font-bold tracking-tight text-[#111827] sm:mt-3 sm:text-3xl xl:text-4xl">
                      ₹{(data?.refunds ?? 0).toLocaleString("en-IN")}
                    </div>
                    <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#ECFCCB] px-2.5 py-1 text-[11px] font-medium text-[#374151] sm:mt-4 sm:px-3 sm:text-xs">
                      <RotateCcw className="h-3.5 w-3.5 text-[#104D45]" aria-hidden="true" />
                      <span>Refunded in period</span>
                    </div>
                  </div>
                </section>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#F6F6F2] to-transparent sm:hidden"
                />
              </div>
              <div className="flex items-center justify-end gap-1 text-[11px] font-medium text-[#6B7280] sm:hidden">
                <span>Swipe for more</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </div>
            </div>
          )}

          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="min-w-0 rounded-2xl border border-[#E5E7EB]/80 bg-white p-4 shadow-xs sm:p-5 lg:col-span-6">
              <h2 className="mb-4 text-base font-bold text-[#111827] sm:text-lg">
                Collections &amp; MRR Trend
              </h2>

              {(data?.trend_series?.length ?? 0) === 0 ? (
                <div className="flex h-[230px] items-center justify-center text-sm text-[#6B7280]">
                  No collection trend data yet.
                </div>
              ) : (
                <div className="h-[230px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={data?.trend_series ?? []}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                      <XAxis dataKey="month" axisLine={false} tickLine={false} />
                      <YAxis yAxisId="left" axisLine={false} tickLine={false} />
                      <YAxis
                        yAxisId="right"
                        orientation="right"
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip />
                      <Bar
                        yAxisId="left"
                        dataKey="collections"
                        fill="#9AE643"
                        radius={[8, 8, 2, 2]}
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="mrr"
                        stroke="#104D45"
                        strokeWidth={2.5}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="min-w-0 rounded-2xl border border-[#E5E7EB]/80 bg-white p-4 shadow-xs sm:p-5 lg:col-span-6">
              <h2 className="mb-4 text-base font-bold text-[#111827] sm:text-lg">
                Organisation &amp; Centre Growth
              </h2>

              {(data?.trend_series?.length ?? 0) === 0 ? (
                <div className="flex h-[230px] items-center justify-center text-sm text-[#6B7280]">
                  No growth trend data yet.
                </div>
              ) : (
                <div className="h-[230px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data?.trend_series ?? []}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                      <XAxis dataKey="month" axisLine={false} tickLine={false} />
                      <YAxis axisLine={false} tickLine={false} />
                      <Tooltip />
                      <Bar dataKey="new_orgs" fill="#104D45" radius={[4, 4, 0, 0]} />
                      <Bar dataKey="new_centres" fill="#9AE643" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-[#E5E7EB]/80 bg-white p-4 shadow-xs sm:p-5">
            <h2 className="mb-4 text-base font-bold text-[#111827] sm:text-lg">
              Plan-wise Performance
            </h2>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="bg-[#F9FAFB] text-xs font-semibold text-[#374151]">
                    <th className="rounded-l-lg px-4 py-3">Plan</th>
                    <th className="px-4 py-3">Active Subscribers</th>
                    <th className="px-4 py-3">Actual Collections</th>
                    <th className="px-4 py-3">MRR</th>
                    <th className="px-4 py-3">Trial Conversion</th>
                    <th className="rounded-r-lg px-4 py-3">Renewal Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F4F6]">
                  {(data?.plan_performance ?? []).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-sm text-[#6B7280]">
                        No plan performance data yet.
                      </td>
                    </tr>
                  ) : (
                    (data?.plan_performance ?? []).map((row) => (
                      <tr
                        key={row.plan}
                        className={
                          row.is_total
                            ? "bg-[#F9FAFB] font-bold text-[#111827]"
                            : "transition-colors hover:bg-[#F9FAFB]"
                        }
                      >
                        <td className="px-4 py-3.5 text-[#111827]">{row.plan}</td>
                        <td className="px-4 py-3.5 text-[#111827]">
                          {row.active_subscribers.toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3.5 text-[#111827]">
                          ₹{row.actual_collections.toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3.5 text-[#111827]">
                          ₹{row.mrr.toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
                            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
                            {row.trial_conversion_pct}%
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            {row.renewal_rate_pct}%
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </PermissionGuard>
  );
}
