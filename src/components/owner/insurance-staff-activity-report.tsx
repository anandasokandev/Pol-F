"use client";

import { parseISO, subDays } from "date-fns";
import {
  ArrowUpRight,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Filter,
  Flag,
  MessageCircle,
  Phone,
  PhoneOff,
} from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { InsuranceEnquiry, OwnerCentreOption } from "@/features/owner/types/owner.types";
import { cn, formatDate } from "@/lib/utils";

type StaffSubTab =
  "Activity History" | "Pending Follow-ups" | "Converted Enquiries" | "Closed Enquiries";

type DateRangeOption = "This Month" | "Last 30 Days" | "Last 90 Days" | "All Time";

interface ActivityEntryRow {
  id: string;
  enquiry: InsuranceEnquiry;
  createdAt: string;
  kind: string;
  activityLabel: string;
  outcomeLabel: string;
  remarks: string;
}

interface InsuranceStaffActivityReportProps {
  staffName: string;
  enquiries: InsuranceEnquiry[];
  centres: OwnerCentreOption[];
  selectedCentreId: string;
  onSelectCentreId: (id: string) => void;
  onBack?: () => void;
  onViewEnquiry: (enquiry: InsuranceEnquiry) => void;
}

function deriveOutcome(kind: string, message: string, enquiryStatus: string): string {
  const lower = message.toLowerCase();
  if (enquiryStatus === "Converted" || lower.includes("confirmed") || lower.includes("converted")) {
    return "Converted";
  }
  if (enquiryStatus === "Closed" || lower.includes("not interested") || lower.includes("closed")) {
    return "Not interested";
  }
  if (lower.includes("no answer") || lower.includes("no response") || lower.includes("missed")) {
    return "No response";
  }
  if (lower.includes("quote") && (lower.includes("asked") || lower.includes("request"))) {
    return "Quote requested";
  }
  if (kind === "whatsapp" && lower.includes("plan")) {
    return "Quote requested";
  }
  return "Answered";
}

function OutcomePill({ outcome }: { outcome: string }) {
  if (outcome === "Answered") {
    return (
      <span className="inline-flex rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
        Answered
      </span>
    );
  }
  if (outcome === "Converted") {
    return (
      <span className="inline-flex rounded-full bg-[#BEF264] px-3 py-1 text-xs font-semibold text-[#14532D]">
        Converted
      </span>
    );
  }
  if (outcome === "Quote requested") {
    return (
      <span className="inline-flex rounded-full bg-[#DBEAFE] px-3 py-1 text-xs font-semibold text-[#1E40AF]">
        Quote requested
      </span>
    );
  }
  return (
    <span className="inline-flex rounded-full bg-[#F3F4F6] px-3 py-1 text-xs font-semibold text-[#374151]">
      {outcome}
    </span>
  );
}

function ActivityIcon({ kind, outcome }: { kind: string; outcome: string }) {
  if (outcome === "Converted") {
    return <CheckCircle2 className="h-4 w-4 shrink-0 text-[#104D45]" />;
  }
  if (outcome === "Not interested") {
    return <Flag className="h-4 w-4 shrink-0 text-[#374151]" />;
  }
  if (kind === "whatsapp") {
    return <MessageCircle className="h-4 w-4 shrink-0 text-[#16A34A]" />;
  }
  if (kind === "quote") {
    return <FileText className="h-4 w-4 shrink-0 text-[#4B5563]" />;
  }
  if (outcome === "No response") {
    return <PhoneOff className="h-4 w-4 shrink-0 text-[#92400E]" />;
  }
  return <Phone className="h-4 w-4 shrink-0 text-[#104D45]" />;
}

export function InsuranceStaffActivityReport({
  staffName,
  enquiries,
  centres,
  selectedCentreId,
  onSelectCentreId,
  onBack,
  onViewEnquiry,
}: InsuranceStaffActivityReportProps) {
  const [activeTab, setActiveTab] = React.useState<StaffSubTab>("Activity History");
  const [dateRange, setDateRange] = React.useState<DateRangeOption>("This Month");
  const [activityTypeFilter, setActivityTypeFilter] = React.useState("Activity Type");
  const [outcomeFilter, setOutcomeFilter] = React.useState("Outcome");
  const [page, setPage] = React.useState(1);
  const pageSize = 6;

  const activeCentre = centres.find((c) => c.id === selectedCentreId);

  const staffEnquiries = React.useMemo(() => {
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
      if ((e.assigned_to ?? "Unassigned") !== staffName) return false;
      if (selectedCentreId !== "all" && e.centre_id !== selectedCentreId) return false;
      if (cutoff) {
        try {
          if (parseISO(e.created_at) < cutoff) return false;
        } catch {
          // keep
        }
      }
      return true;
    });
  }, [enquiries, staffName, selectedCentreId, dateRange]);

  const assignedCount = staffEnquiries.length;
  const contactedCount = staffEnquiries.filter(
    (e) => e.status !== "New" && e.status !== "Open"
  ).length;
  const overdueCount = staffEnquiries.filter((e) => e.is_overdue).length;
  const convertedCount = staffEnquiries.filter((e) => e.status === "Converted").length;

  const pendingFollowups = React.useMemo(
    () =>
      staffEnquiries.filter(
        (e) => e.status !== "Converted" && e.status !== "Closed" && (e.followup_at || e.is_overdue)
      ),
    [staffEnquiries]
  );
  const convertedEnquiries = React.useMemo(
    () => staffEnquiries.filter((e) => e.status === "Converted"),
    [staffEnquiries]
  );
  const closedEnquiries = React.useMemo(
    () => staffEnquiries.filter((e) => e.status === "Closed"),
    [staffEnquiries]
  );

  // Build chronological activity history rows across staffEnquiries
  const activityRows = React.useMemo<ActivityEntryRow[]>(() => {
    const rows: ActivityEntryRow[] = [];
    for (const enq of staffEnquiries) {
      if (enq.activities.length > 0) {
        for (const act of enq.activities) {
          const outcomeLabel = deriveOutcome(act.kind, act.message, enq.status);
          const activityLabel =
            outcomeLabel === "Converted"
              ? "Follow-up completed"
              : outcomeLabel === "Not interested"
                ? "Enquiry closed"
                : act.kind === "whatsapp"
                  ? "WhatsApp"
                  : act.kind === "quote"
                    ? "Quote shared"
                    : act.kind === "call"
                      ? outcomeLabel === "No response"
                        ? "Call attempt"
                        : "Call"
                      : "Note";
          rows.push({
            id: act.id,
            enquiry: enq,
            createdAt: act.created_at,
            kind: act.kind,
            activityLabel,
            outcomeLabel,
            remarks: act.message,
          });
        }
      } else {
        rows.push({
          id: `enq-${enq.id}`,
          enquiry: enq,
          createdAt: enq.created_at,
          kind: "note",
          activityLabel:
            enq.status === "Converted"
              ? "Follow-up completed"
              : enq.status === "Closed"
                ? "Enquiry closed"
                : "Enquiry assigned",
          outcomeLabel:
            enq.status === "Converted"
              ? "Converted"
              : enq.status === "Closed"
                ? "Not interested"
                : "Answered",
          remarks: enq.notes || `Enquiry ${enq.code} (${enq.enquiry_type})`,
        });
      }
    }

    return rows
      .filter((r) => {
        if (activityTypeFilter !== "Activity Type") {
          const normalized = activityTypeFilter.toLowerCase();
          if (r.kind !== normalized) return false;
        }
        if (outcomeFilter !== "Outcome" && r.outcomeLabel !== outcomeFilter) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [staffEnquiries, activityTypeFilter, outcomeFilter]);

  const currentItemsCount =
    activeTab === "Activity History"
      ? activityRows.length
      : activeTab === "Pending Follow-ups"
        ? pendingFollowups.length
        : activeTab === "Converted Enquiries"
          ? convertedEnquiries.length
          : closedEnquiries.length;

  const totalPages = Math.max(1, Math.ceil(currentItemsCount / pageSize));
  const pagedActivities = activityRows.slice((page - 1) * pageSize, page * pageSize);
  const pagedEnquiries = (
    activeTab === "Pending Follow-ups"
      ? pendingFollowups
      : activeTab === "Converted Enquiries"
        ? convertedEnquiries
        : closedEnquiries
  ).slice((page - 1) * pageSize, page * pageSize);

  React.useEffect(() => {
    setPage(1);
  }, [activeTab, selectedCentreId, dateRange, activityTypeFilter, outcomeFilter]);

  const handleExportCsv = () => {
    if (activityRows.length === 0) {
      toast.info("No activity records to export.");
      return;
    }
    const headers = [
      "Date & Time",
      "RC Number",
      "Customer",
      "Centre",
      "Activity",
      "Outcome",
      "Remarks",
      "Next Follow-up",
    ];
    const csvRows = activityRows.map((r) => [
      r.createdAt,
      r.enquiry.rc_number,
      r.enquiry.customer_name,
      r.enquiry.centre_name,
      r.activityLabel,
      r.outcomeLabel,
      r.remarks,
      r.enquiry.followup_at ?? "",
    ]);
    const csv = [
      headers.join(","),
      ...csvRows.map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${staffName.toLowerCase().replace(/\s+/g, "-")}-activity-report.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Staff activity report exported.");
  };

  return (
    <div className="space-y-4 rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="mb-1 inline-flex items-center gap-1 text-xs font-medium text-[#6B7280] hover:text-[#111827]"
            >
              <span>&lt; Staff Performance</span>
            </button>
          ) : null}
          <h2 className="text-2xl font-bold tracking-tight text-[#111827]">
            {staffName} — Activity Report
          </h2>
          <p className="text-xs font-medium text-[#6B7280]">
            {activeCentre ? activeCentre.name : "All Centres"} • {dateRange}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#D1D5DB] bg-white px-4 text-xs font-semibold text-[#111827] hover:bg-[#F9FAFB]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export PDF</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#D1D5DB] bg-white px-4 text-xs font-semibold text-[#111827] hover:bg-[#F9FAFB]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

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
          <DropdownMenuContent align="start">
            <DropdownMenuItem onClick={() => onSelectCentreId("all")}>All Centres</DropdownMenuItem>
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
              <Calendar className="h-4 w-4 text-[#4B5563]" />
              <span>{dateRange}</span>
              <ChevronDown className="h-4 w-4 text-[#6B7280]" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            {(["This Month", "Last 30 Days", "Last 90 Days", "All Time"] as DateRangeOption[]).map(
              (opt) => (
                <DropdownMenuItem key={opt} onClick={() => setDateRange(opt)}>
                  {opt}
                </DropdownMenuItem>
              )
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
            >
              <span>{activityTypeFilter}</span>
              <ChevronDown className="h-4 w-4 text-[#6B7280]" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onClick={() => setActivityTypeFilter("Activity Type")}>
              All Activities
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setActivityTypeFilter("Call")}>Call</DropdownMenuItem>
            <DropdownMenuItem onClick={() => setActivityTypeFilter("WhatsApp")}>
              WhatsApp
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setActivityTypeFilter("Quote")}>
              Quote
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setActivityTypeFilter("Note")}>Note</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
            >
              <span>{outcomeFilter}</span>
              <ChevronDown className="h-4 w-4 text-[#6B7280]" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onClick={() => setOutcomeFilter("Outcome")}>
              All Outcomes
            </DropdownMenuItem>
            {["Answered", "No response", "Quote requested", "Converted", "Not interested"].map(
              (o) => (
                <DropdownMenuItem key={o} onClick={() => setOutcomeFilter(o)}>
                  {o}
                </DropdownMenuItem>
              )
            )}
          </DropdownMenuContent>
        </DropdownMenu>

        <button
          type="button"
          onClick={() => {
            onSelectCentreId("all");
            setDateRange("This Month");
            setActivityTypeFilter("Activity Type");
            setOutcomeFilter("Outcome");
          }}
          className="inline-flex h-10 items-center gap-2 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white shadow-2xs hover:bg-[#0D4039]"
        >
          <Filter className="h-4 w-4" />
          <span>Filter</span>
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => setActiveTab("Activity History")}
          className="rounded-2xl border border-[#C6EFA4] bg-gradient-to-br from-[#EEFAD9] to-[#E3F7C5] p-4 text-left"
        >
          <div className="flex items-center justify-between text-sm font-semibold text-[#111827]">
            <span>Assigned</span>
            <ChevronRight className="h-4 w-4" />
          </div>
          <div className="mt-1.5 text-3xl font-bold text-[#111827]">{assignedCount}</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("Activity History")}
          className="rounded-2xl border border-[#E5E7EB] bg-white p-4 text-left"
        >
          <div className="flex items-center justify-between text-sm font-semibold text-[#111827]">
            <span>Contacted</span>
            <ChevronRight className="h-4 w-4 text-[#6B7280]" />
          </div>
          <div className="mt-1.5 text-3xl font-bold text-[#111827]">{contactedCount}</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("Pending Follow-ups")}
          className="rounded-2xl border border-[#E5E7EB] bg-white p-4 text-left"
        >
          <div className="flex items-center justify-between text-sm font-semibold text-[#111827]">
            <span>Overdue</span>
            <ChevronRight className="h-4 w-4 text-[#6B7280]" />
          </div>
          <div className="mt-1.5 text-3xl font-bold text-[#111827]">{overdueCount}</div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("Converted Enquiries")}
          className="rounded-2xl border border-[#E5E7EB] bg-white p-4 text-left"
        >
          <div className="flex items-center justify-between text-sm font-semibold text-[#111827]">
            <span>Converted</span>
            <ChevronRight className="h-4 w-4 text-[#6B7280]" />
          </div>
          <div className="mt-1.5 text-3xl font-bold text-[#111827]">{convertedCount}</div>
        </button>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { label: "Activity History" as StaffSubTab, badge: null },
            { label: "Pending Follow-ups" as StaffSubTab, badge: pendingFollowups.length },
            { label: "Converted Enquiries" as StaffSubTab, badge: convertedEnquiries.length },
            { label: "Closed Enquiries" as StaffSubTab, badge: null },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.label;
          return (
            <button
              key={tab.label}
              type="button"
              onClick={() => setActiveTab(tab.label)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-[#104D45] font-semibold text-white"
                  : "border border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F9FAFB]"
              )}
            >
              <span>{tab.label}</span>
              {tab.badge !== null ? (
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs font-bold",
                    tab.label === "Pending Follow-ups"
                      ? "bg-[#FEF3C7] text-[#92400E]"
                      : "bg-[#E5F9D4] text-[#166534]"
                  )}
                >
                  {tab.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        {activeTab === "Activity History" ? (
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead>
              <tr className="rounded-xl bg-[#F3F4F6] text-xs font-semibold text-[#111827]">
                <th className="rounded-l-xl px-4 py-3">Date &amp; Time</th>
                <th className="px-4 py-3">Vehicle / Customer</th>
                <th className="px-4 py-3">Centre</th>
                <th className="px-4 py-3">Activity</th>
                <th className="px-4 py-3">Outcome</th>
                <th className="px-4 py-3">Remarks</th>
                <th className="px-4 py-3">Next Follow-up</th>
                <th className="rounded-r-xl px-4 py-3 text-right" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F4F6]">
              {pagedActivities.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-sm text-[#6B7280]">
                    No activity records found for {staffName}.
                  </td>
                </tr>
              ) : (
                pagedActivities.map((row) => (
                  <tr key={row.id} className="hover:bg-[#F9FAFB]">
                    <td className="px-4 py-3 text-xs">
                      <div className="font-semibold text-[#111827]">
                        {formatDate(row.createdAt, "dd MMM yyyy")}
                      </div>
                      <div className="text-[#6B7280]">{formatDate(row.createdAt, "hh:mm a")}</div>
                    </td>

                    <td className="px-4 py-3">
                      <div className="font-bold text-[#111827]">{row.enquiry.rc_number}</div>
                      <div className="text-xs text-[#6B7280]">{row.enquiry.customer_name}</div>
                    </td>

                    <td className="px-4 py-3 text-sm text-[#374151]">{row.enquiry.centre_name}</td>

                    <td className="px-4 py-3">
                      <div className="flex items-start gap-2">
                        <div className="mt-0.5">
                          <ActivityIcon kind={row.kind} outcome={row.outcomeLabel} />
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-[#111827]">
                            {row.activityLabel}
                          </div>
                          <div className="text-xs text-[#6B7280]">
                            {formatDate(row.createdAt, "hh:mm a")}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3">
                      <OutcomePill outcome={row.outcomeLabel} />
                    </td>

                    <td className="max-w-[260px] px-4 py-3 text-xs text-[#374151]">
                      {row.remarks}
                    </td>

                    <td className="px-4 py-3 text-xs">
                      {row.enquiry.followup_at ? (
                        <div className="space-y-1">
                          {row.enquiry.is_overdue ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-semibold text-[#92400E]">
                              <Clock className="h-3 w-3" />
                              Overdue
                            </span>
                          ) : null}
                          <div className="text-[#374151]">
                            {formatDate(row.enquiry.followup_at, "dd MMM yyyy, hh:mm a")}
                          </div>
                        </div>
                      ) : (
                        <span className="text-[#9CA3AF]">—</span>
                      )}
                    </td>

                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onViewEnquiry(row.enquiry)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#111827] hover:text-[#104D45]"
                      >
                        <span>View Enquiry</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        ) : (
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead>
              <tr className="rounded-xl bg-[#F3F4F6] text-xs font-semibold text-[#111827]">
                <th className="rounded-l-xl px-4 py-3">Vehicle / Customer</th>
                <th className="px-4 py-3">Centre</th>
                <th className="px-4 py-3">Enquiry Type</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Next Follow-up</th>
                <th className="rounded-r-xl px-4 py-3 text-right" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F4F6]">
              {pagedEnquiries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-sm text-[#6B7280]">
                    No enquiries found in this category.
                  </td>
                </tr>
              ) : (
                pagedEnquiries.map((enq) => (
                  <tr key={enq.id} className="hover:bg-[#F9FAFB]">
                    <td className="px-4 py-3">
                      <div className="font-bold text-[#111827]">{enq.rc_number}</div>
                      <div className="text-xs text-[#6B7280]">{enq.customer_name}</div>
                    </td>
                    <td className="px-4 py-3 text-[#374151]">{enq.centre_name}</td>
                    <td className="px-4 py-3 text-[#374151]">{enq.enquiry_type}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex rounded-full bg-[#F3F4F6] px-3 py-1 text-xs font-semibold text-[#111827]">
                        {enq.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#374151]">
                      {enq.followup_at ? formatDate(enq.followup_at, "dd MMM yyyy, hh:mm a") : "—"}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onViewEnquiry(enq)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#111827] hover:text-[#104D45]"
                      >
                        <span>View Enquiry</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F3F4F6] pt-3 text-xs text-[#6B7280]">
        <span>
          Showing {currentItemsCount === 0 ? 0 : (page - 1) * pageSize + 1} –{" "}
          {Math.min(page * pageSize, currentItemsCount)} of {currentItemsCount} records
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-[#374151] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="flex h-8 min-w-[32px] items-center justify-center rounded-xl bg-[#104D45] px-2.5 font-semibold text-white">
            {page}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-[#374151] disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
