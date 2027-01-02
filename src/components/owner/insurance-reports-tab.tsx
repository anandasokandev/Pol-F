"use client";

import { differenceInMinutes, parseISO, subDays } from "date-fns";
import {
  ArrowUpRight,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Filter,
  User,
  XCircle,
} from "lucide-react";
import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { InsuranceStaffActivityReport } from "@/components/owner/insurance-staff-activity-report";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type {
  InsuranceEnquiry,
  InsuranceLostReasonPoint,
  InsurancePolicy,
  OwnerCentreOption,
} from "@/features/owner/types/owner.types";
import { cn } from "@/lib/utils";

type ReportSubTab = "Overview" | "Centre Performance" | "Staff Performance" | "Renewal Analysis";
type DateRangeOption = "This Month" | "Last 30 Days" | "Last 90 Days" | "All Time";

interface InsuranceReportsTabProps {
  enquiries: InsuranceEnquiry[];
  policies: InsurancePolicy[];
  centres: OwnerCentreOption[];
  staffNames: string[];
  selectedCentreId: string;
  onSelectCentreId: (id: string) => void;
  onJumpToEnquiries: () => void;
  onJumpToRenewals: () => void;
  onViewEnquiry: (enquiry: InsuranceEnquiry) => void;
  totalCommissionEarned?: number;
  lostReasonBreakdown?: InsuranceLostReasonPoint[];
  deskRole?: "Owner" | "Manager" | "Operator" | null;
  currentUserName?: string;
}

const SOURCE_COLORS = ["#9EE647", "#104D45", "#B6E2C5", "#34D399", "#6EE7B7"];

export function InsuranceReportsTab({
  enquiries,
  policies,
  centres,
  staffNames,
  selectedCentreId,
  onSelectCentreId,
  onJumpToEnquiries,
  onJumpToRenewals,
  onViewEnquiry,
  totalCommissionEarned = 0,
  lostReasonBreakdown = [],
  deskRole,
  currentUserName,
}: InsuranceReportsTabProps) {
  const [reportTab, setReportTab] = React.useState<ReportSubTab>("Overview");
  const [selectedStaffName, setSelectedStaffName] = React.useState<string | null>(null);
  const [staffFilter, setStaffFilter] = React.useState("Assigned Staff");
  const [dateRange, setDateRange] = React.useState<DateRangeOption>("This Month");
  const [groupBy, setGroupBy] = React.useState<"Monthly" | "Weekly">("Monthly");
  const [enquiryTypeFilter, setEnquiryTypeFilter] = React.useState("Enquiry Type");
  const [coverageFilter, setCoverageFilter] = React.useState("Coverage Type");

  const activeCentre = centres.find((c) => c.id === selectedCentreId);

  const filteredEnquiries = React.useMemo(() => {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const cutoff =
      dateRange === "This Month"
        ? monthStart
        : dateRange === "Last 30 Days"
          ? subDays(now, 30)
          : dateRange === "Last 90 Days"
            ? subDays(now, 90)
            : null;

    return enquiries.filter((e) => {
      if (selectedCentreId !== "all" && e.centre_id !== selectedCentreId) return false;
      if (staffFilter !== "Assigned Staff" && (e.assigned_to ?? "Unassigned") !== staffFilter) {
        return false;
      }
      if (enquiryTypeFilter !== "Enquiry Type" && e.enquiry_type !== enquiryTypeFilter) {
        return false;
      }
      if (cutoff) {
        try {
          if (parseISO(e.created_at) < cutoff) return false;
        } catch {
          // keep if unparseable
        }
      }
      return true;
    });
  }, [enquiries, selectedCentreId, staffFilter, enquiryTypeFilter, dateRange]);

  const filteredPolicies = React.useMemo(() => {
    return policies.filter((p) => {
      if (selectedCentreId !== "all" && p.centre_id !== selectedCentreId) return false;
      if (coverageFilter !== "Coverage Type" && p.policy_type !== coverageFilter) return false;
      return true;
    });
  }, [policies, selectedCentreId, coverageFilter]);

  // KPI metrics
  const totalEnquiries = filteredEnquiries.length;
  const convertedEnquiries = filteredEnquiries.filter((e) => e.status === "Converted").length;
  const conversionRate =
    totalEnquiries > 0 ? ((convertedEnquiries / totalEnquiries) * 100).toFixed(1) : "0.0";
  const overdueFollowups = filteredEnquiries.filter((e) => e.is_overdue).length;
  const lostEnquiries = filteredEnquiries.filter((e) => e.status === "Closed").length;
  const contactedOrProgressed = filteredEnquiries.filter(
    (e) => e.status !== "New" && e.status !== "Open"
  ).length;
  const followupCompletionPct =
    totalEnquiries > 0 ? Math.round((contactedOrProgressed / totalEnquiries) * 100) : 0;

  // Avg first response from earliest activity vs enquiry created_at
  const avgFirstResponseLabel = React.useMemo(() => {
    const diffs: number[] = [];
    for (const e of filteredEnquiries) {
      if (e.activities.length === 0) continue;
      const earliest = e.activities[e.activities.length - 1];
      if (!earliest) continue;
      try {
        const mins = Math.max(
          0,
          differenceInMinutes(parseISO(earliest.created_at), parseISO(e.created_at))
        );
        diffs.push(mins);
      } catch {
        // ignore
      }
    }
    if (diffs.length === 0) return "—";
    const avgMins = Math.round(diffs.reduce((a, b) => a + b, 0) / diffs.length);
    const hrs = Math.floor(avgMins / 60);
    const mins = avgMins % 60;
    return hrs > 0 ? `${hrs}h ${mins}m` : `${mins}m`;
  }, [filteredEnquiries]);

  // Enquiries & Conversions by Centre
  const centrePerformance = React.useMemo(() => {
    const targetCentres =
      selectedCentreId === "all" ? centres : centres.filter((c) => c.id === selectedCentreId);
    return targetCentres.map((c) => {
      const cEnq = filteredEnquiries.filter((e) => e.centre_id === c.id);
      const cConverted = cEnq.filter((e) => e.status === "Converted").length;
      const cContacted = cEnq.filter((e) => e.status !== "New" && e.status !== "Open").length;
      const cPolicies = filteredPolicies.filter((p) => p.centre_id === c.id);
      const cPremium = cPolicies.reduce((sum, p) => sum + p.premium_amount, 0);
      return {
        centreId: c.id,
        name: c.name,
        enquiries: cEnq.length,
        contacted: cContacted,
        converted: cConverted,
        conversionRate: cEnq.length > 0 ? Math.round((cConverted / cEnq.length) * 100) : 0,
        policiesCount: cPolicies.length,
        premiumTotal: cPremium,
      };
    });
  }, [centres, selectedCentreId, filteredEnquiries, filteredPolicies]);

  // Enquiry Sources Donut
  const sourceBreakdown = React.useMemo(() => {
    const counts = new Map<string, number>();
    for (const e of filteredEnquiries) {
      const src = e.source || "Direct Enquiry";
      counts.set(src, (counts.get(src) ?? 0) + 1);
    }
    const entries = Array.from(counts.entries()).map(([name, value], idx) => ({
      name,
      value,
      color: SOURCE_COLORS[idx % SOURCE_COLORS.length]!,
    }));
    if (entries.length === 0) {
      return [
        { name: "PUC Records", value: 0, color: SOURCE_COLORS[0]! },
        { name: "Direct Enquiry", value: 0, color: SOURCE_COLORS[1]! },
        { name: "Renewal", value: 0, color: SOURCE_COLORS[2]! },
      ];
    }
    return entries;
  }, [filteredEnquiries]);

  // Staff Performance
  const staffPerformance = React.useMemo(() => {
    const namesSet = new Set<string>(staffNames);
    for (const e of filteredEnquiries) {
      if (e.assigned_to) namesSet.add(e.assigned_to);
    }
    const list = Array.from(namesSet).map((staff) => {
      const rows = filteredEnquiries.filter((e) => e.assigned_to === staff);
      const contacted = rows.filter((e) => e.status !== "New" && e.status !== "Open").length;
      const overdue = rows.filter((e) => e.is_overdue).length;
      const converted = rows.filter((e) => e.status === "Converted").length;
      return {
        staff,
        assigned: rows.length,
        contacted,
        overdue,
        converted,
        conversionRate: rows.length > 0 ? Math.round((converted / rows.length) * 100) : 0,
      };
    });
    return list.sort((a, b) => b.assigned - a.assigned);
  }, [staffNames, filteredEnquiries]);

  const staffTotals = React.useMemo(
    () =>
      staffPerformance.reduce(
        (acc, r) => ({
          assigned: acc.assigned + r.assigned,
          contacted: acc.contacted + r.contacted,
          overdue: acc.overdue + r.overdue,
          converted: acc.converted + r.converted,
        }),
        { assigned: 0, contacted: 0, overdue: 0, converted: 0 }
      ),
    [staffPerformance]
  );

  // Renewal Analysis
  const renewalStats = React.useMemo(() => {
    const active = filteredPolicies.filter((p) => p.status === "Active").length;
    const expiringSoon = filteredPolicies.filter((p) => p.status === "Expiring Soon").length;
    const expired = filteredPolicies.filter(
      (p) => p.status === "Expired" || p.status === "OD Expired"
    ).length;
    const renewed = filteredPolicies.filter((p) => p.status === "Renewed").length;
    const totalPremium = filteredPolicies.reduce((s, p) => s + p.premium_amount, 0);
    return { active, expiringSoon, expired, renewed, totalPremium };
  }, [filteredPolicies]);

  const resetFilters = () => {
    onSelectCentreId("all");
    setStaffFilter("Assigned Staff");
    setDateRange("This Month");
    setGroupBy("Monthly");
    setEnquiryTypeFilter("Enquiry Type");
    setCoverageFilter("Coverage Type");
  };

  const innerTabs: ReportSubTab[] = [
    "Overview",
    "Centre Performance",
    "Staff Performance",
    "Renewal Analysis",
  ];

  if (deskRole === "Operator") {
    return (
      <InsuranceStaffActivityReport
        staffName={currentUserName || "Operator"}
        enquiries={enquiries}
        centres={centres}
        selectedCentreId={selectedCentreId}
        onSelectCentreId={onSelectCentreId}
        onViewEnquiry={onViewEnquiry}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Inner Report Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {innerTabs.map((tab) => {
          const isActive = reportTab === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => {
                setReportTab(tab);
                if (tab === "Staff Performance" && !selectedStaffName && staffPerformance[0]) {
                  setSelectedStaffName(staffPerformance[0].staff);
                } else if (tab !== "Staff Performance") {
                  setSelectedStaffName(null);
                }
              }}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-[#104D45] font-semibold text-white shadow-2xs"
                  : "border border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F9FAFB]"
              )}
            >
              {tab}
            </button>
          );
        })}
      </div>

      {reportTab === "Staff Performance" && selectedStaffName ? (
        <InsuranceStaffActivityReport
          staffName={selectedStaffName}
          enquiries={enquiries}
          centres={centres}
          selectedCentreId={selectedCentreId}
          onSelectCentreId={onSelectCentreId}
          onBack={() => setSelectedStaffName(null)}
          onViewEnquiry={onViewEnquiry}
        />
      ) : (
        <>
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center gap-2.5">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-[#C6EFA4] bg-[#E5F9D4] px-4 text-sm font-semibold text-[#166534] hover:bg-[#DCF7C5]"
                >
                  <Building2 className="h-4 w-4" />
                  <span>{activeCentre ? activeCentre.name : "All Centres"}</span>
                  <ChevronDown className="h-4 w-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-52">
                <DropdownMenuItem onClick={() => onSelectCentreId("all")}>
                  All Centres
                </DropdownMenuItem>
                {centres.map((c) => (
                  <DropdownMenuItem key={c.id} onClick={() => onSelectCentreId(c.id)}>
                    {c.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
                >
                  <span>{staffFilter}</span>
                  <ChevronDown className="h-4 w-4 text-[#6B7280]" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuItem onClick={() => setStaffFilter("Assigned Staff")}>
                  All Staff
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setStaffFilter("Unassigned")}>
                  Unassigned
                </DropdownMenuItem>
                {staffNames.map((s) => (
                  <DropdownMenuItem key={s} onClick={() => setStaffFilter(s)}>
                    {s}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
                >
                  <Calendar className="h-4 w-4 text-[#4B5563]" />
                  <span>{dateRange}</span>
                  <ChevronDown className="h-4 w-4 text-[#6B7280]" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                {(
                  ["This Month", "Last 30 Days", "Last 90 Days", "All Time"] as DateRangeOption[]
                ).map((opt) => (
                  <DropdownMenuItem key={opt} onClick={() => setDateRange(opt)}>
                    {opt}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
                >
                  <span>Group by {groupBy}</span>
                  <ChevronDown className="h-4 w-4 text-[#6B7280]" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuItem onClick={() => setGroupBy("Monthly")}>
                  Group by Monthly
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setGroupBy("Weekly")}>
                  Group by Weekly
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
                >
                  <span>{enquiryTypeFilter}</span>
                  <ChevronDown className="h-4 w-4 text-[#6B7280]" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuItem onClick={() => setEnquiryTypeFilter("Enquiry Type")}>
                  All Enquiry Types
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setEnquiryTypeFilter("New Policy")}>
                  New Policy
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setEnquiryTypeFilter("Renewal")}>
                  Renewal
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
                >
                  <span>{coverageFilter}</span>
                  <ChevronDown className="h-4 w-4 text-[#6B7280]" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start">
                <DropdownMenuItem onClick={() => setCoverageFilter("Coverage Type")}>
                  All Coverage
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setCoverageFilter("Comprehensive")}>
                  Comprehensive
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setCoverageFilter("Own Damage")}>
                  Own Damage
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setCoverageFilter("Third-party")}>
                  Third-party
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <button
              type="button"
              onClick={resetFilters}
              title="Reset report filters"
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white shadow-2xs hover:bg-[#0D4039]"
            >
              <Filter className="h-4 w-4" />
              <span>Filter</span>
            </button>
          </div>

          {/* KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <button
              type="button"
              onClick={onJumpToEnquiries}
              className="group relative overflow-hidden rounded-3xl border border-[#C6EFA4] bg-gradient-to-br from-[#EEFAD9] to-[#E3F7C5] p-5 text-left shadow-xs transition-shadow hover:shadow-sm"
            >
              <div className="flex items-center justify-between text-sm font-semibold text-[#111827]">
                <span>Total Enquiries</span>
                <ChevronRight className="h-4 w-4 text-[#374151] transition-transform group-hover:translate-x-0.5" />
              </div>
              <div className="mt-2 text-3xl font-bold text-[#111827]">{totalEnquiries}</div>
            </button>

            <button
              type="button"
              onClick={onJumpToEnquiries}
              className="group rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 text-left shadow-xs transition-shadow hover:shadow-sm"
            >
              <div className="flex items-center justify-between text-sm font-semibold text-[#111827]">
                <span>Converted Enquiries</span>
                <ChevronRight className="h-4 w-4 text-[#6B7280] transition-transform group-hover:translate-x-0.5" />
              </div>
              <div className="mt-2 text-3xl font-bold text-[#111827]">{convertedEnquiries}</div>
            </button>

            <div className="rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs">
              <div className="flex items-center justify-between text-sm font-semibold text-[#111827]">
                <span>Conversion Rate</span>
                <ChevronRight className="h-4 w-4 text-[#6B7280]" />
              </div>
              <div className="mt-2 text-3xl font-bold text-[#111827]">{conversionRate}%</div>
              <div className="mt-1 text-xs text-[#6B7280]">
                {convertedEnquiries} of {totalEnquiries} enquiries created in period
              </div>
            </div>

            <button
              type="button"
              onClick={onJumpToEnquiries}
              className="group rounded-3xl border border-[#FDE68A] bg-gradient-to-br from-[#FFF9E6] to-[#FEF2CC] p-5 text-left shadow-xs transition-shadow hover:shadow-sm"
            >
              <div className="flex items-center justify-between text-sm font-semibold text-[#111827]">
                <span>Overdue Follow-ups</span>
                <ChevronRight className="h-4 w-4 text-[#374151] transition-transform group-hover:translate-x-0.5" />
              </div>
              <div className="mt-2 text-3xl font-bold text-[#111827]">{overdueFollowups}</div>
            </button>
          </div>

          {reportTab === "Overview" ? (
            <>
              {/* Charts Row */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                {/* Enquiries & Conversions by Centre */}
                <div className="min-w-0 rounded-3xl border border-[#E5E7EB]/80 bg-white p-4 shadow-xs sm:p-5 lg:col-span-6">
                  <h2 className="mb-3 text-base font-bold text-[#111827]">
                    Enquiries &amp; Conversions by Centre
                  </h2>
                  <div className="h-56 w-full">
                    {centrePerformance.length === 0 ? (
                      <div className="flex h-full items-center justify-center text-sm text-[#6B7280]">
                        No centre data available.
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={centrePerformance}
                          margin={{ top: 20, right: 16, left: -12, bottom: 0 }}
                          barGap={4}
                        >
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                          <XAxis
                            dataKey="name"
                            tick={{ fontSize: 12, fill: "#374151" }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis
                            allowDecimals={false}
                            tick={{ fontSize: 12, fill: "#6B7280" }}
                            axisLine={false}
                            tickLine={false}
                          />
                          <Tooltip
                            contentStyle={{
                              borderRadius: 12,
                              borderColor: "#E5E7EB",
                              fontSize: 12,
                            }}
                          />
                          <Bar
                            dataKey="enquiries"
                            name="Enquiries"
                            fill="#9EE647"
                            radius={[6, 6, 0, 0]}
                            maxBarSize={36}
                          >
                            <LabelList
                              dataKey="enquiries"
                              position="top"
                              style={{ fontSize: 11, fontWeight: 700, fill: "#111827" }}
                            />
                          </Bar>
                          <Bar
                            dataKey="converted"
                            name="Converted"
                            fill="#104D45"
                            radius={[6, 6, 0, 0]}
                            maxBarSize={36}
                          >
                            <LabelList
                              dataKey="converted"
                              position="top"
                              style={{ fontSize: 11, fontWeight: 700, fill: "#111827" }}
                            />
                          </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                  <div className="mt-2 flex items-center justify-center gap-6 text-xs font-medium text-[#374151]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-xs bg-[#9EE647]" />
                      Enquiries
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-xs bg-[#104D45]" />
                      Converted
                    </span>
                  </div>
                </div>

                {/* Enquiry Sources Donut */}
                <div className="min-w-0 rounded-3xl border border-[#E5E7EB]/80 bg-white p-4 shadow-xs sm:p-5 lg:col-span-6">
                  <h2 className="mb-3 text-base font-bold text-[#111827]">Enquiry Sources</h2>
                  <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
                    <div className="relative h-56 w-56 shrink-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={sourceBreakdown}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={56}
                            outerRadius={86}
                            paddingAngle={2}
                          >
                            {sourceBreakdown.map((entry) => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <span className="text-xs font-medium text-[#6B7280]">Total</span>
                        <span className="text-2xl font-bold text-[#111827]">{totalEnquiries}</span>
                      </div>
                    </div>

                    <div className="w-full flex-1 space-y-3 pr-2">
                      {sourceBreakdown.map((item) => (
                        <div
                          key={item.name}
                          className="flex items-center justify-between text-sm text-[#111827]"
                        >
                          <span className="inline-flex items-center gap-2.5 font-medium">
                            <span
                              className="h-3 w-3 rounded-xs"
                              style={{ backgroundColor: item.color }}
                            />
                            {item.name}
                          </span>
                          <span className="font-bold">{item.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* 3-Metric Strip */}
              <div className="grid grid-cols-1 divide-y divide-[#E5E7EB] rounded-2xl border border-[#E5E7EB]/80 bg-white shadow-xs md:grid-cols-3 md:divide-x md:divide-y-0">
                <div className="flex items-center gap-2.5 px-5 py-3.5 text-sm">
                  <Clock className="h-4 w-4 text-[#4B5563]" />
                  <span className="text-[#4B5563]">Avg. first response</span>
                  <span className="font-bold text-[#111827]">{avgFirstResponseLabel}</span>
                </div>

                <div className="flex items-center justify-start gap-2.5 px-5 py-3.5 text-sm md:justify-center">
                  <CheckCircle2 className="h-4 w-4 text-[#4B5563]" />
                  <span className="text-[#4B5563]">Follow-up completion</span>
                  <span className="font-bold text-[#111827]">{followupCompletionPct}%</span>
                </div>

                <button
                  type="button"
                  onClick={onJumpToEnquiries}
                  className="flex items-center justify-between px-5 py-3.5 text-sm hover:bg-[#F9FAFB]"
                >
                  <span className="inline-flex items-center gap-2.5">
                    <XCircle className="h-4 w-4 text-[#4B5563]" />
                    <span className="text-[#4B5563]">Lost enquiries</span>
                    <span className="font-bold text-[#111827]">{lostEnquiries}</span>
                  </span>
                  <ChevronRight className="h-4 w-4 text-[#6B7280]" />
                </button>
              </div>

              {/* Lost Reason Analysis & Owner Commission */}
              {lostReasonBreakdown.length > 0 || totalCommissionEarned > 0 ? (
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                  <div className="rounded-3xl border border-[#C6EFA4] bg-gradient-to-br from-[#EAF9D6] to-[#DCF6BC] p-5 shadow-xs lg:col-span-4">
                    <div className="text-xs font-semibold tracking-wide text-[#166534] uppercase">
                      Owner Commission Earned
                    </div>
                    <div className="mt-2 text-3xl font-bold text-[#111827]">
                      ₹{totalCommissionEarned.toLocaleString("en-IN")}
                    </div>
                    <p className="mt-1 text-xs text-[#374151]">
                      Total commission recorded across policies (Owner-only metric).
                    </p>
                  </div>
                  <div className="rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs lg:col-span-8">
                    <h3 className="mb-3 text-sm font-bold text-[#111827]">Lost Reason Analysis</h3>
                    {lostReasonBreakdown.length === 0 ? (
                      <p className="text-xs text-[#6B7280]">No lost enquiries recorded yet.</p>
                    ) : (
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {lostReasonBreakdown.map((item) => (
                          <div
                            key={item.reason}
                            className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-2.5 text-xs"
                          >
                            <div>
                              <div className="font-semibold text-[#111827]">{item.reason}</div>
                              <div className="text-[11px] text-[#6B7280]">
                                ₹{item.premium_lost.toLocaleString("en-IN")} premium lost
                              </div>
                            </div>
                            <span className="rounded-full bg-[#FEE2E2] px-2.5 py-0.5 font-bold text-[#991B1B]">
                              {item.count}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ) : null}

              {/* Staff Performance Table */}
              <div className="rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-base font-bold text-[#111827]">Staff Performance</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setReportTab("Staff Performance");
                      if (staffPerformance[0]) {
                        setSelectedStaffName(staffPerformance[0].staff);
                      }
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#104D45] underline underline-offset-2 hover:text-[#0B3B35]"
                  >
                    <span>View staff report</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-sm">
                    <thead>
                      <tr className="rounded-xl bg-[#F3F4F6] text-xs font-semibold text-[#111827]">
                        <th className="rounded-l-xl px-4 py-2.5">Staff</th>
                        <th className="px-4 py-2.5 text-center">Assigned</th>
                        <th className="px-4 py-2.5 text-center">Contacted</th>
                        <th className="px-4 py-2.5 text-center">Overdue</th>
                        <th className="px-4 py-2.5 text-center">Converted</th>
                        <th className="rounded-r-xl px-4 py-2.5 text-right" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3F4F6]">
                      {staffPerformance.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-sm text-[#6B7280]">
                            No staff activity recorded in this period.
                          </td>
                        </tr>
                      ) : (
                        staffPerformance.map((row) => (
                          <tr
                            key={row.staff}
                            onClick={() => {
                              setSelectedStaffName(row.staff);
                              setReportTab("Staff Performance");
                            }}
                            className="cursor-pointer hover:bg-[#F9FAFB]"
                          >
                            <td className="px-4 py-3 font-medium text-[#111827]">
                              <span className="inline-flex items-center gap-2">
                                <User className="h-4 w-4 text-[#6B7280]" />
                                {row.staff}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-center text-[#111827]">{row.assigned}</td>
                            <td className="px-4 py-3 text-center text-[#111827]">
                              {row.contacted}
                            </td>
                            <td className="px-4 py-3 text-center text-[#111827]">{row.overdue}</td>
                            <td className="px-4 py-3 text-center text-[#111827]">
                              {row.converted}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <ChevronRight className="inline h-4 w-4 text-[#6B7280]" />
                            </td>
                          </tr>
                        ))
                      )}
                      <tr className="bg-[#F9FAFB] font-bold text-[#111827]">
                        <td className="px-4 py-3">Total</td>
                        <td className="px-4 py-3 text-center">{staffTotals.assigned}</td>
                        <td className="px-4 py-3 text-center">{staffTotals.contacted}</td>
                        <td className="px-4 py-3 text-center">{staffTotals.overdue}</td>
                        <td className="px-4 py-3 text-center">{staffTotals.converted}</td>
                        <td className="px-4 py-3" />
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : reportTab === "Centre Performance" ? (
            <div className="rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs">
              <h2 className="mb-3 text-base font-bold text-[#111827]">Centre Performance</h2>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-sm">
                  <thead>
                    <tr className="rounded-xl bg-[#F3F4F6] text-xs font-semibold text-[#111827]">
                      <th className="rounded-l-xl px-4 py-3">Centre</th>
                      <th className="px-4 py-3 text-center">Enquiries</th>
                      <th className="px-4 py-3 text-center">Contacted</th>
                      <th className="px-4 py-3 text-center">Converted</th>
                      <th className="px-4 py-3 text-center">Conversion %</th>
                      <th className="px-4 py-3 text-center">Policies</th>
                      <th className="rounded-r-xl px-4 py-3 text-right">Premium Collected</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F4F6]">
                    {centrePerformance.map((c) => (
                      <tr key={c.centreId} className="hover:bg-[#F9FAFB]">
                        <td className="px-4 py-3.5 font-semibold text-[#111827]">{c.name}</td>
                        <td className="px-4 py-3.5 text-center">{c.enquiries}</td>
                        <td className="px-4 py-3.5 text-center">{c.contacted}</td>
                        <td className="px-4 py-3.5 text-center">{c.converted}</td>
                        <td className="px-4 py-3.5 text-center font-semibold text-[#104D45]">
                          {c.conversionRate}%
                        </td>
                        <td className="px-4 py-3.5 text-center">{c.policiesCount}</td>
                        <td className="px-4 py-3.5 text-right font-semibold text-[#111827]">
                          ₹{c.premiumTotal.toLocaleString("en-IN")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : reportTab === "Staff Performance" ? (
            <div className="rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs">
              <h2 className="mb-3 text-base font-bold text-[#111827]">
                Detailed Staff Performance
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-sm">
                  <thead>
                    <tr className="rounded-xl bg-[#F3F4F6] text-xs font-semibold text-[#111827]">
                      <th className="rounded-l-xl px-4 py-3">Staff</th>
                      <th className="px-4 py-3 text-center">Assigned</th>
                      <th className="px-4 py-3 text-center">Contacted</th>
                      <th className="px-4 py-3 text-center">Overdue</th>
                      <th className="px-4 py-3 text-center">Converted</th>
                      <th className="rounded-r-xl px-4 py-3 text-right">Conversion Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F4F6]">
                    {staffPerformance.map((row) => (
                      <tr
                        key={row.staff}
                        onClick={() => setSelectedStaffName(row.staff)}
                        className="cursor-pointer hover:bg-[#F9FAFB]"
                      >
                        <td className="px-4 py-3.5 font-semibold text-[#111827]">{row.staff}</td>
                        <td className="px-4 py-3.5 text-center">{row.assigned}</td>
                        <td className="px-4 py-3.5 text-center">{row.contacted}</td>
                        <td className="px-4 py-3.5 text-center text-[#991B1B]">{row.overdue}</td>
                        <td className="px-4 py-3.5 text-center text-[#166534]">{row.converted}</td>
                        <td className="px-4 py-3.5 text-right font-semibold text-[#104D45]">
                          {row.conversionRate}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-[#111827]">Renewal Analysis</h2>
                <button
                  type="button"
                  onClick={onJumpToRenewals}
                  className="inline-flex items-center gap-1 rounded-full bg-[#104D45] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#0D4039]"
                >
                  <span>Open Renewals Tracker</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <div className="rounded-2xl border border-[#E5E7EB] p-4">
                  <div className="text-xs font-medium text-[#6B7280]">Active Policies</div>
                  <div className="mt-1 text-2xl font-bold text-[#166534]">
                    {renewalStats.active}
                  </div>
                </div>
                <div className="rounded-2xl border border-[#E5E7EB] p-4">
                  <div className="text-xs font-medium text-[#6B7280]">Expiring Soon</div>
                  <div className="mt-1 text-2xl font-bold text-[#92400E]">
                    {renewalStats.expiringSoon}
                  </div>
                </div>
                <div className="rounded-2xl border border-[#E5E7EB] p-4">
                  <div className="text-xs font-medium text-[#6B7280]">Expired</div>
                  <div className="mt-1 text-2xl font-bold text-[#991B1B]">
                    {renewalStats.expired}
                  </div>
                </div>
                <div className="rounded-2xl border border-[#E5E7EB] p-4">
                  <div className="text-xs font-medium text-[#6B7280]">Renewed</div>
                  <div className="mt-1 text-2xl font-bold text-[#104D45]">
                    {renewalStats.renewed}
                  </div>
                </div>
                <div className="rounded-2xl border border-[#E5E7EB] p-4">
                  <div className="text-xs font-medium text-[#6B7280]">Total Policy Premium</div>
                  <div className="mt-1 text-2xl font-bold text-[#111827]">
                    ₹{renewalStats.totalPremium.toLocaleString("en-IN")}
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
