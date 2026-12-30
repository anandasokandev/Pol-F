"use client";

import {
  ArrowRight,
  Building2,
  Calendar,
  ChevronDown,
  Download,
  FlaskConical,
  RefreshCw,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { toast } from "sonner";

import { OwnerHeader } from "@/components/owner/owner-header";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/features/auth/hooks/use-auth";
import { useOwnerRenewals, useOwnerReports, usePucRecords } from "@/features/owner/hooks/use-owner";

const SUB_TABS = ["Overview", "PUC Tests", "Financial", "Renewals", "Staff"] as const;
type ReportSubTab = (typeof SUB_TABS)[number];

const DATE_RANGE_OPTIONS = [
  { id: "last_6_months", label: "Last 6 months" },
  { id: "this_month", label: "This month" },
  { id: "last_30_days", label: "Last 30 days" },
  { id: "all", label: "All time" },
] as const;

const CATEGORY_COLORS: Record<string, string> = {
  "Two Wheelers": "#104D45",
  Cars: "#A3E635",
  "Three Wheelers": "#D9F99D",
  Other: "#E5E7EB",
};

export function OwnerReportsView() {
  const router = useRouter();
  const { data: user, isLoading: isSessionLoading } = useSession();

  const [subTab, setSubTab] = React.useState<ReportSubTab>("Overview");
  const [selectedCentreId, setSelectedCentreId] = React.useState<string>("all");
  const [dateRange, setDateRange] = React.useState<string>("last_6_months");
  const [groupBy, setGroupBy] = React.useState<"Monthly" | "Weekly">("Monthly");

  React.useEffect(() => {
    if (!isSessionLoading && user?.is_superadmin) {
      router.replace("/superadmin");
    } else if (!isSessionLoading && !user) {
      router.replace("/login");
    } else if (!isSessionLoading && user?.desk_role === "Operator") {
      router.replace("/desk");
    }
  }, [isSessionLoading, user, router]);

  const {
    data: reports,
    isLoading,
    isError,
    refetch,
  } = useOwnerReports({
    centre_id: selectedCentreId,
    date_range: dateRange,
    group_by: groupBy,
  });

  const todayRecordsQuery = usePucRecords({
    date_range: "today",
    centre_id: selectedCentreId !== "all" ? selectedCentreId : undefined,
    page: 1,
    page_size: 100,
  });
  const todayRenewalsQuery = useOwnerRenewals({
    bucket: "due_today",
    centre_id: selectedCentreId !== "all" ? selectedCentreId : undefined,
    page: 1,
    page_size: 1,
  });

  const todayItems = todayRecordsQuery.data?.items ?? [];
  const todayTestsCount = todayRecordsQuery.data?.total ?? 0;
  const todayPassedCount = todayItems.filter((r) => r.status === "Passed").length;
  const todayFailedCount = todayItems.filter((r) => r.status === "Failed").length;
  const todayCollections = todayItems.reduce((sum, r) => sum + (r.test_fee || 0), 0);
  const todayRenewalsDue = todayRenewalsQuery.data?.total ?? 0;

  const centres = React.useMemo(() => reports?.centres ?? [], [reports?.centres]);

  if (!isSessionLoading && user?.desk_role === "Operator") {
    return null;
  }
  const activeCentre = centres.find((c) => c.id === selectedCentreId);
  const dateRangeLabel =
    DATE_RANGE_OPTIONS.find((opt) => opt.id === dateRange)?.label ?? "Last 6 months";

  const handleExportCsv = () => {
    const rows = reports?.centre_performance ?? [];
    if (rows.length === 0) {
      toast.info("No centre performance data available to export.");
      return;
    }
    const headers = [
      "Centre",
      "Tests",
      "Pass Rate (%)",
      "Collections (INR)",
      "Expenses (INR)",
      "Cash Surplus (INR)",
      "Renewal Rate (%)",
    ];
    const csvLines = [
      headers.join(","),
      ...rows.map((r) =>
        [
          `"${r.centre_name.replace(/"/g, '""')}"`,
          r.tests,
          r.pass_rate_pct,
          r.collections,
          r.expenses,
          r.cash_surplus,
          r.renewal_rate_pct,
        ].join(",")
      ),
    ];
    const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `pucdesk-owner-report-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Exported report CSV.");
  };

  if (isSessionLoading || !user || user.is_superadmin) {
    return (
      <div className="min-h-screen w-full bg-[#F5F7F9] px-4 py-6 sm:px-6 lg:px-8">
        <div className="w-full space-y-6">
          <Skeleton className="h-12 w-full rounded-full" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Skeleton className="h-32 rounded-3xl" />
            <Skeleton className="h-32 rounded-3xl" />
            <Skeleton className="h-32 rounded-3xl" />
            <Skeleton className="h-32 rounded-3xl" />
          </div>
        </div>
      </div>
    );
  }

  const totalCategoryCount = (reports?.vehicle_categories ?? []).reduce(
    (acc, item) => acc + item.count,
    0
  );
  const pieData =
    totalCategoryCount > 0
      ? (reports?.vehicle_categories ?? [])
      : [{ category: "Other", count: 1, percentage: 0 }];

  return (
    <div className="min-h-screen w-full bg-[#F5F7F9] px-4 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto w-full space-y-5">
        <OwnerHeader activeTab="reports" />

        {/* Page Title & Export Actions */}
        <div className="flex items-center justify-between gap-2 pt-1 sm:gap-4">
          <h1 className="text-xl font-bold tracking-tight text-[#111827] sm:text-2xl lg:text-[28px]">
            Reports
          </h1>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#D1D5DB] bg-white px-2.5 text-[11px] font-medium whitespace-nowrap text-[#111827] shadow-2xs transition-colors hover:bg-[#F9FAFB] sm:h-10 sm:gap-2 sm:px-4 sm:text-sm"
            >
              <Download className="h-3.5 w-3.5 shrink-0 text-[#4B5563] sm:h-4 sm:w-4" />
              <span>Export PDF</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#D1D5DB] bg-white px-2.5 text-[11px] font-medium whitespace-nowrap text-[#111827] shadow-2xs transition-colors hover:bg-[#F9FAFB] sm:h-10 sm:gap-2 sm:px-4 sm:text-sm"
            >
              <Download className="h-3.5 w-3.5 shrink-0 text-[#4B5563] sm:h-4 sm:w-4" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Sub-Tabs Row */}
        <div className="flex w-full max-w-full items-center gap-1 overflow-x-auto rounded-2xl bg-[#EAECEF]/70 p-1 whitespace-nowrap [-ms-overflow-style:none] [scrollbar-width:none] sm:w-fit sm:gap-1.5 sm:rounded-full [&::-webkit-scrollbar]:hidden">
          {SUB_TABS.map((tab) => {
            const isActive = tab === subTab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setSubTab(tab)}
                className={
                  isActive
                    ? "shrink-0 rounded-full bg-[#104D45] px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs transition-colors sm:px-5 sm:py-2 sm:text-sm"
                    : "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#374151] transition-colors hover:text-[#111827] sm:px-5 sm:py-2 sm:text-sm"
                }
              >
                {tab}
              </button>
            );
          })}
        </div>

        {/* Filters Row */}
        <div className="grid w-full grid-cols-3 gap-1.5 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-3">
          {/* All Centres */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex h-8 w-full items-center justify-center gap-1 rounded-full border border-[#C6EFA4] bg-[#E5F9D4]/80 px-2 text-[11px] font-medium whitespace-nowrap text-[#111827] hover:bg-[#DCF7C5] sm:h-10 sm:w-auto sm:gap-2 sm:px-4 sm:text-sm"
              >
                <Building2 className="h-3.5 w-3.5 shrink-0 text-[#104D45] sm:h-4 sm:w-4" />
                <span className="truncate">{activeCentre ? activeCentre.name : "All Centres"}</span>
                <ChevronDown className="h-3 w-3 shrink-0 text-[#4B5563] sm:h-4 sm:w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuItem onClick={() => setSelectedCentreId("all")}>
                All Centres ({centres.length})
              </DropdownMenuItem>
              {centres.map((c) => (
                <DropdownMenuItem key={c.id} onClick={() => setSelectedCentreId(c.id)}>
                  {c.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Date Range */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex h-8 w-full items-center justify-center gap-1 rounded-full border border-[#E5E7EB] bg-white px-2 text-[11px] font-medium whitespace-nowrap text-[#111827] shadow-2xs hover:bg-[#F9FAFB] sm:h-10 sm:w-auto sm:gap-2 sm:px-4 sm:text-sm"
              >
                <Calendar className="h-3.5 w-3.5 shrink-0 text-[#4B5563] sm:h-4 sm:w-4" />
                <span className="truncate">{dateRangeLabel}</span>
                <ChevronDown className="h-3 w-3 shrink-0 text-[#6B7280] sm:h-4 sm:w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {DATE_RANGE_OPTIONS.map((opt) => (
                <DropdownMenuItem key={opt.id} onClick={() => setDateRange(opt.id)}>
                  {opt.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Group By */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex h-8 w-full items-center justify-center gap-1 rounded-full border border-[#E5E7EB] bg-white px-2 text-[11px] font-medium whitespace-nowrap text-[#111827] shadow-2xs hover:bg-[#F9FAFB] sm:h-10 sm:w-auto sm:gap-2 sm:px-4 sm:text-sm"
              >
                <span className="truncate">{groupBy}</span>
                <ChevronDown className="h-3 w-3 shrink-0 text-[#6B7280] sm:h-4 sm:w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              <DropdownMenuItem onClick={() => setGroupBy("Monthly")}>Monthly</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setGroupBy("Weekly")}>Weekly</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {isError ? (
          <div className="rounded-3xl border border-[#FEE2E2] bg-white p-8 text-center">
            <p className="text-sm font-medium text-[#991B1B]">Unable to load reports data.</p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-3 rounded-full bg-[#104D45] px-4 py-2 text-xs font-semibold text-white"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            {/* Today's Daily Summary */}
            <div className="rounded-2xl border border-[#E5E7EB]/80 bg-white p-3.5 shadow-xs sm:rounded-3xl sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-[#111827] sm:text-base">
                  Today&apos;s Daily Summary
                </h2>
                <span className="rounded-full bg-[#E5F9D4] px-2.5 py-0.5 text-[11px] font-semibold text-[#166534] sm:px-3 sm:py-1 sm:text-xs">
                  {activeCentre ? activeCentre.name : "All Assigned Centres"} • Today
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
                <div className="rounded-2xl border border-[#E5E7EB]/70 bg-[#F9FAFB] p-3 sm:p-3.5">
                  <div className="text-[11px] font-medium text-[#6B7280] sm:text-xs">
                    Today&apos;s PUC Tests
                  </div>
                  <div className="mt-1 text-lg font-bold text-[#111827] sm:text-2xl">
                    {todayRecordsQuery.isLoading ? "—" : todayTestsCount}
                  </div>
                </div>
                <div className="rounded-2xl border border-[#E5E7EB]/70 bg-[#F9FAFB] p-3 sm:p-3.5">
                  <div className="text-[11px] font-medium text-[#6B7280] sm:text-xs">
                    Passed / Failed
                  </div>
                  <div className="mt-1 text-base font-bold text-[#111827] sm:text-lg">
                    <span className="text-[#166534]">{todayPassedCount}</span>
                    <span className="mx-1.5 text-[#9CA3AF]">/</span>
                    <span className="text-[#DC2626]">{todayFailedCount}</span>
                  </div>
                </div>
                <div className="rounded-2xl border border-[#E5E7EB]/70 bg-[#F9FAFB] p-3 sm:p-3.5">
                  <div className="text-[11px] font-medium text-[#6B7280] sm:text-xs">
                    Today&apos;s Collections
                  </div>
                  <div className="mt-1 text-lg font-bold text-[#111827] sm:text-2xl">
                    ₹{todayCollections.toLocaleString("en-IN")}
                  </div>
                </div>
                <div className="rounded-2xl border border-[#E5E7EB]/70 bg-[#F9FAFB] p-3 sm:p-3.5">
                  <div className="text-[11px] font-medium text-[#6B7280] sm:text-xs">
                    Renewals Due Today
                  </div>
                  <div className="mt-1 text-lg font-bold text-[#111827] sm:text-2xl">
                    {todayRenewalsQuery.isLoading ? "—" : todayRenewalsDue}
                  </div>
                </div>
              </div>
            </div>

            {/* 4 KPI Cards */}
            <div className="space-y-1.5">
              <div className="relative">
                <div className="grid snap-x snap-mandatory auto-cols-[minmax(175px,72%)] grid-flow-col gap-3 overflow-x-auto pr-6 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:grid-flow-row sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:pr-0 sm:pb-0 xl:grid-cols-4 [&::-webkit-scrollbar]:hidden">
                  {/* PUC Tests */}
                  <div className="flex min-w-0 snap-start items-center gap-3 rounded-2xl border border-[#C6EFA4] bg-gradient-to-br from-[#EAF9D6] to-[#DCF6BC] p-3.5 shadow-xs sm:gap-4 sm:rounded-3xl sm:p-5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#B3E57E] bg-white/70 text-[#104D45] sm:h-12 sm:w-12 sm:rounded-2xl">
                      <FlaskConical className="h-4 w-4 sm:h-6 sm:w-6" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-[#374151] sm:text-xs">
                        PUC Tests
                      </div>
                      <div className="truncate text-lg font-bold text-[#111827] sm:text-2xl">
                        {isLoading ? "—" : (reports?.puc_tests ?? 0).toLocaleString("en-IN")}
                      </div>
                      <div className="text-[11px] font-semibold text-[#166534] sm:text-xs">
                        {isLoading ? "0%" : `${reports?.pass_rate_pct ?? 0}%`} passed
                      </div>
                    </div>
                  </div>

                  {/* Collections */}
                  <div className="flex min-w-0 snap-start items-center gap-3 rounded-2xl border border-[#E5E7EB]/80 bg-white p-3.5 shadow-xs sm:gap-4 sm:rounded-3xl sm:p-5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#92400E] sm:h-12 sm:w-12 sm:rounded-2xl">
                      <Wallet className="h-4 w-4 sm:h-6 sm:w-6" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-[#4B5563] sm:text-xs">
                        Collections
                      </div>
                      <div className="truncate text-lg font-bold text-[#111827] sm:text-2xl">
                        {isLoading
                          ? "—"
                          : `₹${(reports?.collections_total ?? 0).toLocaleString("en-IN")}`}
                      </div>
                    </div>
                  </div>

                  {/* Net Cash Surplus */}
                  <div className="flex min-w-0 snap-start items-center gap-3 rounded-2xl border border-[#E5E7EB]/80 bg-white p-3.5 shadow-xs sm:gap-4 sm:rounded-3xl sm:p-5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E5F9D4] text-[#104D45] sm:h-12 sm:w-12 sm:rounded-2xl">
                      <TrendingUp className="h-4 w-4 sm:h-6 sm:w-6" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-[#4B5563] sm:text-xs">
                        Net Cash Surplus
                      </div>
                      <div className="truncate text-lg font-bold text-[#111827] sm:text-2xl">
                        {isLoading
                          ? "—"
                          : `₹${(reports?.net_cash_surplus ?? 0).toLocaleString("en-IN")}`}
                      </div>
                    </div>
                  </div>

                  {/* Renewal Conversion */}
                  <div className="flex min-w-0 snap-start items-center gap-3 rounded-2xl border border-[#E5E7EB]/80 bg-white p-3.5 shadow-xs sm:gap-4 sm:rounded-3xl sm:p-5">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#92400E] sm:h-12 sm:w-12 sm:rounded-2xl">
                      <RefreshCw className="h-4 w-4 sm:h-6 sm:w-6" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-[#4B5563] sm:text-xs">
                        Renewal Conversion
                      </div>
                      <div className="truncate text-lg font-bold text-[#111827] sm:text-2xl">
                        {isLoading ? "—" : `${reports?.renewal_conversion_pct ?? 0}%`}
                      </div>
                    </div>
                  </div>
                </div>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#F5F7F9] to-transparent sm:hidden"
                />
              </div>
              <div className="flex items-center justify-end gap-1 pr-1 text-[11px] font-medium text-[#6B7280] sm:hidden">
                <span>Swipe for more</span>
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </div>
            </div>

            {/* Charts Row */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Income & Expense */}
              <div className="flex min-w-0 flex-col justify-between rounded-3xl border border-[#E5E7EB]/80 bg-white p-4 shadow-xs sm:p-6 lg:col-span-7">
                <h2 className="mb-4 text-lg font-bold text-[#111827]">Income &amp; Expense</h2>

                <div className="h-[250px] w-full">
                  {isLoading ? (
                    <Skeleton className="h-full w-full rounded-2xl" />
                  ) : (reports?.income_expense_series ?? []).length === 0 ? (
                    <div className="flex h-full items-center justify-center rounded-2xl bg-[#F9FAFB] text-sm text-[#6B7280]">
                      No income or expense records in this period.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={reports?.income_expense_series ?? []}
                        margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                        <XAxis
                          dataKey="label"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: "#6B7280", fontSize: 12 }}
                        />
                        <YAxis
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(val: number) => `₹${val.toLocaleString("en-IN")}`}
                          tick={{ fill: "#6B7280", fontSize: 12 }}
                        />
                        <Tooltip
                          contentStyle={{
                            borderRadius: "12px",
                            borderColor: "#E5E7EB",
                            fontSize: "12px",
                          }}
                        />
                        <Bar
                          dataKey="income"
                          name="Income"
                          fill="#9EE647"
                          radius={[6, 6, 0, 0]}
                          maxBarSize={32}
                        />
                        <Bar
                          dataKey="expenses"
                          name="Expenses"
                          fill="#104D45"
                          radius={[6, 6, 0, 0]}
                          maxBarSize={32}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-center gap-6 text-xs font-medium text-[#4B5563]">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-3 w-3 rounded-xs bg-[#9EE647]" />
                    Income
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="h-3 w-3 rounded-xs bg-[#104D45]" />
                    Expenses
                  </span>
                </div>
              </div>

              {/* Vehicle Category Donut */}
              <div className="flex min-w-0 flex-col justify-between rounded-3xl border border-[#E5E7EB]/80 bg-white p-4 shadow-xs sm:p-6 lg:col-span-5">
                <h2 className="mb-4 text-lg font-bold text-[#111827]">Vehicle Category</h2>

                {isLoading ? (
                  <Skeleton className="h-[250px] w-full rounded-2xl" />
                ) : (
                  <div className="flex flex-col items-center gap-6 sm:flex-row">
                    <div className="relative h-[220px] w-[220px] shrink-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={pieData}
                            dataKey="count"
                            nameKey="category"
                            innerRadius={62}
                            outerRadius={94}
                            paddingAngle={2}
                            strokeWidth={0}
                          >
                            {pieData.map((entry) => (
                              <Cell
                                key={entry.category}
                                fill={CATEGORY_COLORS[entry.category] ?? "#E5E7EB"}
                              />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                        <span className="text-xs font-medium text-[#6B7280]">Total</span>
                        <span className="text-2xl font-bold text-[#111827]">
                          {totalCategoryCount.toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>

                    <div className="w-full space-y-3">
                      {(reports?.vehicle_categories ?? []).map((slice) => (
                        <div
                          key={slice.category}
                          className="flex items-center justify-between text-sm"
                        >
                          <span className="inline-flex items-center gap-2.5 text-[#374151]">
                            <span
                              className="h-3.5 w-3.5 rounded-xs"
                              style={{
                                backgroundColor: CATEGORY_COLORS[slice.category] ?? "#E5E7EB",
                              }}
                            />
                            <span>{slice.category}</span>
                          </span>
                          <span className="font-semibold text-[#111827]">{slice.percentage}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Centre-wise Performance Table */}
            <div className="rounded-3xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs">
              <h2 className="mb-4 text-lg font-bold text-[#111827]">Centre-wise Performance</h2>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-left text-sm">
                  <thead>
                    <tr className="rounded-xl bg-[#F3F4F6]/80 text-xs font-semibold text-[#374151]">
                      <th className="rounded-l-xl px-4 py-3">Centre</th>
                      <th className="px-4 py-3">Tests</th>
                      <th className="px-4 py-3">Pass Rate</th>
                      <th className="px-4 py-3">Collections</th>
                      <th className="px-4 py-3">Expenses</th>
                      <th className="px-4 py-3">Cash Surplus</th>
                      <th className="rounded-r-xl px-4 py-3 text-right">Renewal Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F4F6]">
                    {isLoading ? (
                      <tr>
                        <td colSpan={7} className="py-8">
                          <Skeleton className="h-12 w-full rounded-xl" />
                        </td>
                      </tr>
                    ) : (reports?.centre_performance ?? []).length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-sm text-[#6B7280]">
                          No centres found for performance reporting.
                        </td>
                      </tr>
                    ) : (
                      <>
                        {(reports?.centre_performance ?? []).map((row) => (
                          <tr key={row.centre_id} className="hover:bg-[#F9FAFB]">
                            <td className="px-4 py-3.5 font-medium text-[#111827]">
                              {row.centre_name}
                            </td>
                            <td className="px-4 py-3.5 text-[#374151]">
                              {row.tests.toLocaleString("en-IN")}
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-3">
                                <span className="w-12 text-xs font-semibold text-[#111827]">
                                  {row.pass_rate_pct}%
                                </span>
                                <div className="h-2 w-24 overflow-hidden rounded-full bg-[#E5E7EB]">
                                  <div
                                    className="h-full rounded-full bg-[#22C55E]"
                                    style={{ width: `${Math.min(100, row.pass_rate_pct)}%` }}
                                  />
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-[#374151]">
                              ₹{row.collections.toLocaleString("en-IN")}
                            </td>
                            <td className="px-4 py-3.5 text-[#374151]">
                              ₹{row.expenses.toLocaleString("en-IN")}
                            </td>
                            <td className="px-4 py-3.5 font-semibold text-[#166534]">
                              ₹{row.cash_surplus.toLocaleString("en-IN")}
                            </td>
                            <td className="px-4 py-3.5 text-right text-[#374151]">
                              {row.renewal_rate_pct}%
                            </td>
                          </tr>
                        ))}

                        {/* Total Summary Row */}
                        <tr className="bg-[#E5F9D4]/45 font-bold text-[#111827]">
                          <td className="rounded-l-xl px-4 py-3.5">Total</td>
                          <td className="px-4 py-3.5">
                            {(reports?.puc_tests ?? 0).toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center gap-3">
                              <span className="w-12 text-xs font-bold text-[#111827]">
                                {reports?.pass_rate_pct ?? 0}%
                              </span>
                              <div className="h-2 w-24 overflow-hidden rounded-full bg-[#D1FAE5]">
                                <div
                                  className="h-full rounded-full bg-[#104D45]"
                                  style={{
                                    width: `${Math.min(100, reports?.pass_rate_pct ?? 0)}%`,
                                  }}
                                />
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            ₹{(reports?.collections_total ?? 0).toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-3.5">
                            ₹{(reports?.expenses_total ?? 0).toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-3.5 text-[#166534]">
                            ₹{(reports?.net_cash_surplus ?? 0).toLocaleString("en-IN")}
                          </td>
                          <td className="rounded-r-xl px-4 py-3.5 text-right">
                            {reports?.renewal_conversion_pct ?? 0}%
                          </td>
                        </tr>
                      </>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
