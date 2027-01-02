"use client";

import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Car,
  Check,
  ChevronDown,
  Clock,
  Download,
  Filter,
  Layers,
  TrendingUp,
  X,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";
import {
  Bar,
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
import { useSuperAdminOverview } from "@/features/superadmin/hooks/use-superadmin";
import type { OrganisationStatus } from "@/features/superadmin/types/superadmin.types";
import { formatDate } from "@/lib/utils";

const STATUS_COLORS: Record<string, string> = {
  Active: "#104D45",
  Trial: "#A3E635",
  Expired: "#FACC15",
  Suspended: "#D1D5DB",
};

function StatusPill({ status }: { status: OrganisationStatus }) {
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
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEE2E2] px-3 py-1 text-xs font-semibold text-[#991B1B]">
      <X className="h-3.5 w-3.5" aria-hidden="true" />
      {status}
    </span>
  );
}

function SubscriptionGauge({ breakdown }: { breakdown: { label: string; count: number }[] }) {
  const total = breakdown.reduce((acc, item) => acc + item.count, 0);
  const radius = 84;
  const strokeWidth = 24;
  const cx = 115;
  const cy = 108;
  const circumference = Math.PI * radius;
  const gapAngle = 5;
  const activeSegments = breakdown.filter((s) => s.count > 0);
  const totalGap = gapAngle * Math.max(0, activeSegments.length - 1);
  const usableAngle = 180 - totalGap;

  let currentAngle = 180;

  return (
    <svg
      viewBox="0 0 230 130"
      className="w-full max-w-[240px]"
      aria-label="Subscription status gauge"
    >
      {total === 0 ? (
        <path
          d={`M ${cx - radius} ${cy} A ${radius} ${radius} 0 0 1 ${cx + radius} ${cy}`}
          fill="none"
          stroke="#E5E7EB"
          strokeWidth={strokeWidth}
        />
      ) : (
        activeSegments.map((seg) => {
          const sweep = (seg.count / total) * usableAngle;
          const startRad = (currentAngle * Math.PI) / 180;
          const endRad = ((currentAngle - sweep) * Math.PI) / 180;

          const x1 = cx + radius * Math.cos(startRad);
          const y1 = cy - radius * Math.sin(startRad);
          const x2 = cx + radius * Math.cos(endRad);
          const y2 = cy - radius * Math.sin(endRad);

          currentAngle -= sweep + gapAngle;

          return (
            <path
              key={seg.label}
              d={`M ${x1} ${y1} A ${radius} ${radius} 0 0 1 ${x2} ${y2}`}
              fill="none"
              stroke={STATUS_COLORS[seg.label] ?? "#D1D5DB"}
              strokeWidth={strokeWidth}
              strokeLinecap="butt"
              strokeDasharray={circumference}
            />
          );
        })
      )}
      <text x={cx} y={cy - 18} textAnchor="middle" className="fill-[#111827] text-[28px] font-bold">
        {total.toLocaleString("en-IN")}
      </text>
      <text
        x={cx}
        y={cy + 4}
        textAnchor="middle"
        className="fill-[#6B7280] text-[12px] font-medium"
      >
        Subscriptions
      </text>
    </svg>
  );
}

export function SuperAdminOverview() {
  const [period, setPeriod] = React.useState("This month");
  const [chartGranularity, setChartGranularity] = React.useState("Monthly");
  const overviewQuery = useSuperAdminOverview();
  const data = overviewQuery.data;

  const breakdown = data?.subscription_breakdown ?? [
    { label: "Active", count: 0 },
    { label: "Trial", count: 0 },
    { label: "Expired", count: 0 },
    { label: "Suspended", count: 0 },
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
        <div className="w-full space-y-6 px-4 py-5 sm:px-6 lg:px-8">
          <SuperAdminHeader activeTab="dashboard" />

          {/* Title & Action Controls */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h1 className="text-xl font-bold tracking-tight text-[#111827] sm:text-2xl lg:text-[28px]">
              Platform Overview
            </h1>

            <div className="grid w-full grid-cols-3 gap-1.5 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-2.5">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex h-9 w-full items-center justify-center gap-1 rounded-full border border-[#E5E7EB] bg-white px-2 text-[11px] font-medium whitespace-nowrap text-[#111827] transition-colors hover:bg-[#F9FAFB] sm:h-10 sm:w-auto sm:gap-2 sm:px-4 sm:text-sm"
                  >
                    <span className="truncate">{period}</span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B7280] sm:h-4 sm:w-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {["This week", "This month", "This quarter", "This year"].map((item) => (
                    <DropdownMenuItem key={item} onClick={() => setPeriod(item)}>
                      {item}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <button
                type="button"
                onClick={() => toast.info("Exporting overview...")}
                className="inline-flex h-9 w-full items-center justify-center gap-1 rounded-full border border-[#E5E7EB] bg-white px-2 text-[11px] font-medium whitespace-nowrap text-[#111827] transition-colors hover:bg-[#F9FAFB] sm:h-10 sm:w-auto sm:gap-2 sm:px-4 sm:text-sm"
              >
                <Download className="h-3.5 w-3.5 shrink-0 text-[#374151] sm:h-4 sm:w-4" />
                <span>Export</span>
              </button>

              <button
                type="button"
                onClick={() => overviewQuery.refetch()}
                className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-[#104D45] px-2.5 text-[11px] font-medium whitespace-nowrap text-white transition-colors hover:bg-[#0B3B35] sm:h-10 sm:w-auto sm:gap-2 sm:py-1.5 sm:pr-4 sm:pl-1.5 sm:text-sm"
              >
                <span className="hidden h-7 w-7 items-center justify-center rounded-full bg-[#9AE643] text-[#104D45] sm:flex">
                  <Filter className="h-3.5 w-3.5" />
                </span>
                <Filter className="h-3.5 w-3.5 text-[#9AE643] sm:hidden" />
                <span>Filter</span>
              </button>
            </div>
          </div>

          {overviewQuery.isLoading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              {Array.from({ length: 4 }).map((_, idx) => (
                <Skeleton key={idx} className="h-36 rounded-2xl" />
              ))}
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="relative">
                <section
                  aria-label="Platform metrics"
                  className="grid snap-x snap-mandatory [scrollbar-width:none] auto-cols-[minmax(175px,72%)] grid-flow-col gap-3 overflow-x-auto pr-6 pb-1 [-ms-overflow-style:none] sm:grid-flow-row sm:grid-cols-4 sm:gap-4 sm:overflow-visible sm:pr-0 sm:pb-0 [&::-webkit-scrollbar]:hidden"
                >
                  <div className="relative min-w-0 snap-start overflow-hidden rounded-2xl bg-gradient-to-br from-[#A6F04D] via-[#92E53B] to-[#7CD92B] p-4 text-[#111827] shadow-xs lg:p-5">
                    <div className="flex items-start justify-between">
                      <span className="text-xs font-semibold text-[#111827]/90 sm:text-sm">
                        Total Organisations
                      </span>
                      <Link
                        href="/superadmin/organisations"
                        aria-label="View organisations"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[#111827] shadow-xs transition-transform hover:scale-105 lg:h-9 lg:w-9"
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </Link>
                    </div>
                    <div className="mt-2.5 text-2xl font-bold tracking-tight lg:mt-3 lg:text-4xl">
                      {(data?.total_organisations ?? 0).toLocaleString("en-IN")}
                    </div>
                    <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-1 text-[11px] font-medium text-[#111827] lg:mt-4 lg:gap-1.5 lg:px-3 lg:text-xs">
                      <TrendingUp
                        className="h-3 w-3 text-[#15803D] lg:h-3.5 lg:w-3.5"
                        aria-hidden="true"
                      />
                      <span>Registered orgs</span>
                    </div>
                  </div>

                  <div className="min-w-0 snap-start rounded-2xl border border-[#E5E7EB]/80 bg-white p-4 shadow-xs lg:p-5">
                    <div className="flex items-start justify-between">
                      <span className="text-xs font-semibold text-[#374151] sm:text-sm">
                        Active Centres
                      </span>
                      <Link
                        href="/superadmin/centres"
                        aria-label="View active centres"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#111827] transition-colors hover:bg-[#F9FAFB] lg:h-9 lg:w-9"
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </Link>
                    </div>
                    <div className="mt-2.5 text-2xl font-bold tracking-tight text-[#111827] lg:mt-3 lg:text-4xl">
                      {(data?.active_centres ?? 0).toLocaleString("en-IN")}
                    </div>
                    <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#ECFCCB] px-2.5 py-1 text-[11px] font-medium text-[#374151] lg:mt-4 lg:gap-1.5 lg:px-3 lg:text-xs">
                      <Car
                        className="h-3 w-3 text-[#104D45] lg:h-3.5 lg:w-3.5"
                        aria-hidden="true"
                      />
                      <span>Testing centres</span>
                    </div>
                  </div>

                  <div className="min-w-0 snap-start rounded-2xl border border-[#E5E7EB]/80 bg-white p-4 shadow-xs lg:p-5">
                    <div className="flex items-start justify-between">
                      <span className="text-xs font-semibold text-[#374151] sm:text-sm">MRR</span>
                      <Link
                        href="/superadmin/subscriptions"
                        aria-label="View MRR details"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#111827] transition-colors hover:bg-[#F9FAFB] lg:h-9 lg:w-9"
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </Link>
                    </div>
                    <div className="mt-2.5 truncate text-2xl font-bold tracking-tight text-[#111827] lg:mt-3 lg:text-4xl">
                      ₹{(data?.mrr ?? 0).toLocaleString("en-IN")}
                    </div>
                    <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#ECFCCB] px-2.5 py-1 text-[11px] font-medium text-[#374151] lg:mt-4 lg:gap-1.5 lg:px-3 lg:text-xs">
                      <Layers
                        className="h-3 w-3 text-[#104D45] lg:h-3.5 lg:w-3.5"
                        aria-hidden="true"
                      />
                      <span>Monthly revenue</span>
                    </div>
                  </div>

                  <div className="min-w-0 snap-start rounded-2xl border border-[#E5E7EB]/80 bg-white p-4 shadow-xs lg:p-5">
                    <div className="flex items-start justify-between">
                      <span className="text-xs font-semibold text-[#374151] sm:text-sm">
                        Expiring Subs
                      </span>
                      <Link
                        href="/superadmin/subscriptions"
                        aria-label="View expiring subscriptions"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#111827] transition-colors hover:bg-[#F9FAFB] lg:h-9 lg:w-9"
                      >
                        <ArrowUpRight className="h-4 w-4" />
                      </Link>
                    </div>
                    <div className="mt-2.5 text-2xl font-bold tracking-tight text-[#111827] lg:mt-3 lg:text-4xl">
                      {(data?.expiring_subscriptions ?? 0).toLocaleString("en-IN")}
                    </div>
                    <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-[#ECFCCB] px-2.5 py-1 text-[11px] font-medium text-[#374151] lg:mt-4 lg:gap-1.5 lg:px-3 lg:text-xs">
                      <Calendar
                        className="h-3 w-3 text-[#104D45] lg:h-3.5 lg:w-3.5"
                        aria-hidden="true"
                      />
                      <span>Due in 30 days</span>
                    </div>
                  </div>
                </section>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#F4F6F6] to-transparent sm:hidden"
                />
              </div>
              <div className="flex items-center justify-end gap-1 pr-1 text-[11px] font-medium text-[#6B7280] sm:hidden">
                <span>Swipe for more</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </div>
            </div>
          )}

          {/* Charts Row */}
          <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="min-w-0 rounded-2xl border border-[#E5E7EB]/80 bg-white p-4 shadow-xs sm:p-5 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-[#111827] sm:text-lg">
                  Organisation Growth &amp; MRR
                </h2>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      type="button"
                      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-[#374151] hover:bg-[#F9FAFB]"
                    >
                      <span>{chartGranularity}</span>
                      <ChevronDown className="h-3.5 w-3.5 text-[#6B7280]" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    {["Monthly", "Quarterly", "Yearly"].map((item) => (
                      <DropdownMenuItem key={item} onClick={() => setChartGranularity(item)}>
                        {item}
                      </DropdownMenuItem>
                    ))}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {(data?.growth_series?.length ?? 0) === 0 ? (
                <div className="flex h-[230px] items-center justify-center text-sm text-[#6B7280]">
                  No growth data recorded yet.
                </div>
              ) : (
                <div className="h-[210px] w-full min-w-0 sm:h-[230px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart
                      data={data?.growth_series ?? []}
                      margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                    >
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
                        dataKey="new_orgs"
                        name="New Organisations"
                        fill="#9AE643"
                        radius={[8, 8, 4, 4]}
                        barSize={38}
                      />
                      <Line
                        yAxisId="right"
                        type="monotone"
                        dataKey="mrr"
                        name="MRR"
                        stroke="#104D45"
                        strokeWidth={2.5}
                      />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs lg:col-span-5">
              <h2 className="text-base font-bold text-[#111827] sm:text-lg">Subscription Status</h2>

              <div className="my-auto flex flex-col items-center justify-between gap-6 py-4 sm:flex-row">
                <SubscriptionGauge breakdown={breakdown} />

                <ul className="w-full max-w-[190px] space-y-3 text-sm">
                  {breakdown.map((item) => (
                    <li key={item.label} className="flex items-center justify-between gap-4">
                      <span className="inline-flex items-center gap-2.5 text-[#374151]">
                        <span
                          className="h-3 w-3 rounded-[3px]"
                          style={{ backgroundColor: STATUS_COLORS[item.label] ?? "#D1D5DB" }}
                        />
                        <span>{item.label}</span>
                      </span>
                      <span className="font-semibold text-[#111827]">
                        {item.count.toLocaleString("en-IN")}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          {/* Recent Organisations Table */}
          <section className="rounded-2xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-[#111827] sm:text-lg">
                Recent Organisations
              </h2>
              <Link
                href="/superadmin/organisations"
                className="inline-flex items-center gap-1 text-sm font-semibold text-[#104D45] hover:underline"
              >
                <span>View all</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="bg-[#F9FAFB] text-xs font-semibold text-[#6B7280]">
                    <th className="rounded-l-lg px-4 py-3">Organisation</th>
                    <th className="px-4 py-3">Owner</th>
                    <th className="px-4 py-3">Centres</th>
                    <th className="px-4 py-3">Plan</th>
                    <th className="px-4 py-3">Joined</th>
                    <th className="rounded-r-lg px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F4F6]">
                  {(data?.recent_organisations ?? []).length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-8 text-center text-sm text-[#6B7280]">
                        No organisations registered yet.
                      </td>
                    </tr>
                  ) : (
                    (data?.recent_organisations ?? []).map((org) => (
                      <tr key={org.id} className="transition-colors hover:bg-[#F9FAFB]">
                        <td className="px-4 py-3.5 font-medium text-[#111827]">{org.name}</td>
                        <td className="px-4 py-3.5 text-[#374151]">{org.owner_name}</td>
                        <td className="px-4 py-3.5 text-[#374151]">{org.centres_used}</td>
                        <td className="px-4 py-3.5 text-[#374151]">{org.plan_name || "—"}</td>
                        <td className="px-4 py-3.5 text-[#374151]">
                          {formatDate(org.created_at, "dd MMM yyyy")}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusPill status={org.status} />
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
