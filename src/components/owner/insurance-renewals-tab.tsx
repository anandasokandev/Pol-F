"use client";

import { differenceInCalendarDays, parseISO } from "date-fns";
import {
  Ban,
  Building2,
  Calendar,
  Car,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileText,
  Filter,
  Info,
  MapPin,
  Maximize2,
  MessageCircle,
  Phone,
  RefreshCw,
  Search,
  User,
  XCircle,
} from "lucide-react";
import * as React from "react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type {
  InsuranceEnquiry,
  InsurancePolicy,
  OwnerCentreOption,
} from "@/features/owner/types/owner.types";
import { cn, formatDate } from "@/lib/utils";

type RenewalBucket = "Due Today" | "Next 7 Days" | "Next 30 Days" | "Expired" | "Renewed";

type RenewalStatusLabel =
  "Pending" | "Contacted" | "Quote Shared" | "Follow-up" | "No response" | "Renewed";

interface RenewalRow {
  policy: InsurancePolicy;
  linkedEnquiry: InsuranceEnquiry | null;
  coverageLabel: string;
  expiryDateStr: string;
  daysLeft: number;
  isRenewed: boolean;
  renewalStatus: RenewalStatusLabel;
  isOverdue: boolean;
  assignedStaff: string | null;
  lastContactActor: string | null;
  lastContactAt: string | null;
}

interface InsuranceRenewalsTabProps {
  policies: InsurancePolicy[];
  enquiries: InsuranceEnquiry[];
  centres: OwnerCentreOption[];
  staffNames: string[];
  selectedCentreId: string;
  onSelectCentreId: (id: string) => void;
  onViewEnquiry: (enquiry: InsuranceEnquiry) => void;
  onNewEnquiry: (policy: InsurancePolicy) => void;
  onViewPolicy: (policy: InsurancePolicy) => void;
  onExportCsv: (rows: RenewalRow[]) => void;
}

function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length >= 10) {
    const last10 = digits.slice(-10);
    return `${last10.slice(0, 2)}••• ${last10.slice(-5)}`;
  }
  return phone;
}

function getEffectiveExpiryAndCoverage(policy: InsurancePolicy): {
  coverageLabel: string;
  expiryDateStr: string;
} {
  if (policy.policy_type === "Own Damage" || policy.policy_type === "Own damage") {
    return {
      coverageLabel: "Own Damage",
      expiryDateStr: policy.od_expiry_date ?? policy.expiry_date,
    };
  }
  if (policy.policy_type === "Third-party" || policy.policy_type === "Third Party") {
    return {
      coverageLabel: "Third-party",
      expiryDateStr: policy.tp_expiry_date ?? policy.expiry_date,
    };
  }
  // Comprehensive: pick whichever component is expiring sooner (OD if present and <= TP)
  if (policy.od_expiry_date && policy.tp_expiry_date) {
    const od = parseISO(policy.od_expiry_date);
    const tp = parseISO(policy.tp_expiry_date);
    if (od <= tp) {
      return { coverageLabel: "Own Damage", expiryDateStr: policy.od_expiry_date };
    }
    return { coverageLabel: "Third-party", expiryDateStr: policy.tp_expiry_date };
  }
  return {
    coverageLabel: policy.od_expiry_date ? "Own Damage" : policy.policy_type || "Comprehensive",
    expiryDateStr: policy.od_expiry_date ?? policy.tp_expiry_date ?? policy.expiry_date,
  };
}

function RenewalStatusPill({
  status,
  isOverdue,
}: {
  status: RenewalStatusLabel;
  isOverdue: boolean;
}) {
  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      {status === "Contacted" ? (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DBEAFE] px-3 py-1 text-xs font-semibold text-[#1E40AF]">
          <Phone className="h-3 w-3" />
          Contacted
        </span>
      ) : status === "Quote Shared" ? (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EDE9FE] px-3 py-1 text-xs font-semibold text-[#5B21B6]">
          <FileText className="h-3 w-3" />
          Quote Shared
        </span>
      ) : status === "Follow-up" ? (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#92400E]">
          <RefreshCw className="h-3 w-3" />
          Follow-up
        </span>
      ) : status === "No response" ? (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEE2E2] px-3 py-1 text-xs font-semibold text-[#991B1B]">
          <XCircle className="h-3 w-3" />
          No response
        </span>
      ) : status === "Renewed" ? (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
          <Check className="h-3 w-3" />
          Renewed
        </span>
      ) : (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F4F6] px-3 py-1 text-xs font-semibold text-[#374151]">
          <Ban className="h-3 w-3" />
          Pending
        </span>
      )}

      {isOverdue && status !== "Renewed" ? (
        <span className="inline-flex items-center rounded-full bg-[#FEE2E2] px-2.5 py-1 text-xs font-semibold text-[#991B1B]">
          Overdue
        </span>
      ) : null}
    </div>
  );
}

export function InsuranceRenewalsTab({
  policies,
  enquiries,
  centres,
  staffNames,
  selectedCentreId,
  onSelectCentreId,
  onViewEnquiry,
  onNewEnquiry,
  onViewPolicy,
  onExportCsv,
}: InsuranceRenewalsTabProps) {
  const [activeBucket, setActiveBucket] = React.useState<RenewalBucket>("Next 30 Days");
  const [search, setSearch] = React.useState("");
  const [coverageFilter, setCoverageFilter] = React.useState("All Coverage");
  const [staffFilter, setStaffFilter] = React.useState("All Staff");
  const [statusFilter, setStatusFilter] = React.useState("All Status");
  const [dateSort, setDateSort] = React.useState<"asc" | "desc">("asc");
  const [overdueOnly, setOverdueOnly] = React.useState(false);
  const [unassignedOnly, setUnassignedOnly] = React.useState(false);
  const [page, setPage] = React.useState(1);
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const pageSize = 7;

  const activeCentre = centres.find((c) => c.id === selectedCentreId);

  const renewalRows = React.useMemo<RenewalRow[]>(() => {
    const today = new Date();

    // Index enquiries by normalized RC number (prefer Renewal enquiries, most recent first)
    const enquiryByRc = new Map<string, InsuranceEnquiry>();
    const sortedEnq = [...enquiries].sort((a, b) => b.created_at.localeCompare(a.created_at));
    for (const enq of sortedEnq) {
      const key = enq.rc_number.replace(/\s+/g, "").toUpperCase();
      const existing = enquiryByRc.get(key);
      if (!existing || (existing.enquiry_type !== "Renewal" && enq.enquiry_type === "Renewal")) {
        enquiryByRc.set(key, enq);
      }
    }

    return policies
      .filter((p) => p.status !== "Cancelled")
      .map((policy) => {
        const rcKey = policy.rc_number.replace(/\s+/g, "").toUpperCase();
        const linkedEnquiry = enquiryByRc.get(rcKey) ?? null;
        const { coverageLabel, expiryDateStr } = getEffectiveExpiryAndCoverage(policy);

        let daysLeft = 0;
        try {
          daysLeft = differenceInCalendarDays(parseISO(expiryDateStr), today);
        } catch {
          daysLeft = 0;
        }

        const isRenewed =
          policy.status === "Renewed" ||
          (linkedEnquiry?.enquiry_type === "Renewal" && linkedEnquiry.status === "Converted");

        let renewalStatus: RenewalStatusLabel = "Pending";
        if (isRenewed) {
          renewalStatus = "Renewed";
        } else if (linkedEnquiry) {
          if (linkedEnquiry.status === "Contacted") renewalStatus = "Contacted";
          else if (linkedEnquiry.status === "Quote Shared") renewalStatus = "Quote Shared";
          else if (linkedEnquiry.status === "Follow-up") renewalStatus = "Follow-up";
          else if (linkedEnquiry.status === "Closed") renewalStatus = "No response";
          else if (linkedEnquiry.status === "Converted") renewalStatus = "Renewed";
          else renewalStatus = "Pending";
        }

        const latestActivity =
          linkedEnquiry && linkedEnquiry.activities.length > 0 ? linkedEnquiry.activities[0] : null;

        return {
          policy,
          linkedEnquiry,
          coverageLabel,
          expiryDateStr,
          daysLeft,
          isRenewed,
          renewalStatus,
          isOverdue: Boolean(linkedEnquiry?.is_overdue && !isRenewed),
          assignedStaff: linkedEnquiry?.assigned_to ?? null,
          lastContactActor: latestActivity?.actor ?? linkedEnquiry?.assigned_to ?? null,
          lastContactAt: latestActivity?.created_at ?? null,
        };
      });
  }, [policies, enquiries]);

  const bucketCounts = React.useMemo(() => {
    const counts: Record<RenewalBucket, number> = {
      "Due Today": 0,
      "Next 7 Days": 0,
      "Next 30 Days": 0,
      Expired: 0,
      Renewed: 0,
    };
    for (const r of renewalRows) {
      if (selectedCentreId !== "all" && r.policy.centre_id !== selectedCentreId) continue;
      if (r.isRenewed) {
        counts.Renewed += 1;
        continue;
      }
      if (r.daysLeft < 0) {
        counts.Expired += 1;
      } else {
        if (r.daysLeft === 0) counts["Due Today"] += 1;
        if (r.daysLeft <= 7) counts["Next 7 Days"] += 1;
        if (r.daysLeft <= 30) counts["Next 30 Days"] += 1;
      }
    }
    return counts;
  }, [renewalRows, selectedCentreId]);

  const overdueFollowupsCount = React.useMemo(
    () =>
      renewalRows.filter(
        (r) =>
          (selectedCentreId === "all" || r.policy.centre_id === selectedCentreId) && r.isOverdue
      ).length,
    [renewalRows, selectedCentreId]
  );

  const filteredRows = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return renewalRows
      .filter((r) => {
        if (selectedCentreId !== "all" && r.policy.centre_id !== selectedCentreId) return false;

        // Bucket filter
        if (activeBucket === "Renewed") {
          if (!r.isRenewed) return false;
        } else if (activeBucket === "Expired") {
          if (r.isRenewed || r.daysLeft >= 0) return false;
        } else if (activeBucket === "Due Today") {
          if (r.isRenewed || r.daysLeft !== 0) return false;
        } else if (activeBucket === "Next 7 Days") {
          if (r.isRenewed || r.daysLeft < 0 || r.daysLeft > 7) return false;
        } else if (activeBucket === "Next 30 Days") {
          if (r.isRenewed || r.daysLeft < 0 || r.daysLeft > 30) return false;
        }

        if (coverageFilter !== "All Coverage" && r.coverageLabel !== coverageFilter) {
          return false;
        }

        if (staffFilter === "Unassigned") {
          if (r.assignedStaff) return false;
        } else if (staffFilter !== "All Staff" && r.assignedStaff !== staffFilter) {
          return false;
        }

        if (statusFilter !== "All Status" && r.renewalStatus !== statusFilter) {
          return false;
        }

        if (overdueOnly && !r.isOverdue) return false;
        if (unassignedOnly && r.assignedStaff) return false;

        if (q) {
          const hay =
            `${r.policy.rc_number} ${r.policy.customer_name} ${r.policy.customer_phone} ${r.policy.insurer}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) =>
        dateSort === "asc"
          ? a.expiryDateStr.localeCompare(b.expiryDateStr)
          : b.expiryDateStr.localeCompare(a.expiryDateStr)
      );
  }, [
    renewalRows,
    selectedCentreId,
    activeBucket,
    coverageFilter,
    staffFilter,
    statusFilter,
    overdueOnly,
    unassignedOnly,
    search,
    dateSort,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const pagedRows = filteredRows.slice((page - 1) * pageSize, page * pageSize);

  React.useEffect(() => {
    setPage(1);
  }, [
    activeBucket,
    search,
    selectedCentreId,
    coverageFilter,
    staffFilter,
    statusFilter,
    overdueOnly,
    unassignedOnly,
  ]);

  const resetFilters = () => {
    setSearch("");
    setCoverageFilter("All Coverage");
    setStaffFilter("All Staff");
    setStatusFilter("All Status");
    setOverdueOnly(false);
    setUnassignedOnly(false);
    setDateSort("asc");
  };

  const buckets: RenewalBucket[] = [
    "Due Today",
    "Next 7 Days",
    "Next 30 Days",
    "Expired",
    "Renewed",
  ];

  return (
    <div
      className={cn(
        "rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs",
        isFullscreen && "fixed inset-4 z-50 overflow-y-auto shadow-2xl"
      )}
    >
      {/* Time-bucket filter pills */}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {buckets.map((bucket) => {
          const isActive = activeBucket === bucket;
          return (
            <button
              key={bucket}
              type="button"
              onClick={() => setActiveBucket(bucket)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-[#104D45] font-semibold text-white shadow-2xs"
                  : "border border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F9FAFB]"
              )}
            >
              <span>{bucket}</span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-xs font-semibold",
                  isActive ? "bg-white text-[#104D45]" : "bg-[#F3F4F6] text-[#111827]"
                )}
              >
                {bucketCounts[bucket]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Filter Bar */}
      <div className="mb-3 flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[230px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search RC number, name or mobile"
            className="h-10 w-full rounded-full border border-[#E5E7EB] bg-white pr-4 pl-10 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#104D45] focus:outline-none"
          />
        </div>

        {/* All Centres */}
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
            <DropdownMenuItem onClick={() => onSelectCentreId("all")}>All Centres</DropdownMenuItem>
            {centres.map((c) => (
              <DropdownMenuItem key={c.id} onClick={() => onSelectCentreId(c.id)}>
                {c.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Coverage */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
            >
              <span>{coverageFilter === "All Coverage" ? "Coverage" : coverageFilter}</span>
              <ChevronDown className="h-4 w-4 text-[#6B7280]" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            {["All Coverage", "Own Damage", "Third-party", "Comprehensive"].map((cov) => (
              <DropdownMenuItem key={cov} onClick={() => setCoverageFilter(cov)}>
                {cov}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Assigned Staff */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
            >
              <span>{staffFilter === "All Staff" ? "Assigned Staff" : staffFilter}</span>
              <ChevronDown className="h-4 w-4 text-[#6B7280]" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onClick={() => setStaffFilter("All Staff")}>
              All Staff
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setStaffFilter("Unassigned")}>
              Unassigned
            </DropdownMenuItem>
            {staffNames.map((name) => (
              <DropdownMenuItem key={name} onClick={() => setStaffFilter(name)}>
                {name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Follow-up Status */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
            >
              <span>{statusFilter === "All Status" ? "Follow-up Status" : statusFilter}</span>
              <ChevronDown className="h-4 w-4 text-[#6B7280]" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            {[
              "All Status",
              "Pending",
              "Contacted",
              "Quote Shared",
              "Follow-up",
              "No response",
              "Renewed",
            ].map((st) => (
              <DropdownMenuItem key={st} onClick={() => setStatusFilter(st)}>
                {st}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>

        {/* Expiry date sort */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
            >
              <Calendar className="h-4 w-4 text-[#6B7280]" />
              <span>{dateSort === "asc" ? "Expiry date" : "Latest expiry"}</span>
              <ChevronDown className="h-4 w-4 text-[#6B7280]" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setDateSort("asc")}>Earliest first</DropdownMenuItem>
            <DropdownMenuItem onClick={() => setDateSort("desc")}>Latest first</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <button
          type="button"
          onClick={resetFilters}
          title="Reset filters"
          className="inline-flex h-10 items-center gap-2 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white shadow-2xs hover:bg-[#0D4039]"
        >
          <Filter className="h-4 w-4" />
          <span>Filter</span>
        </button>
      </div>

      {/* Checkbox & Overdue Indicator Row */}
      <div className="mb-4 flex flex-wrap items-center gap-4 text-xs text-[#374151]">
        <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
          <input
            type="checkbox"
            checked={overdueOnly}
            onChange={(e) => setOverdueOnly(e.target.checked)}
            className="h-4 w-4 rounded border-[#D1D5DB] text-[#104D45] focus:ring-[#104D45]"
          />
          <span>Overdue follow-ups only</span>
        </label>

        <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
          <input
            type="checkbox"
            checked={unassignedOnly}
            onChange={(e) => setUnassignedOnly(e.target.checked)}
            className="h-4 w-4 rounded border-[#D1D5DB] text-[#104D45] focus:ring-[#104D45]"
          />
          <span>Unassigned only</span>
        </label>

        <span className="h-4 w-px bg-[#E5E7EB]" />

        <button
          type="button"
          onClick={() => setOverdueOnly((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#92400E] hover:bg-[#FDE68A]"
        >
          <span>{overdueFollowupsCount} overdue follow-ups</span>
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1040px] text-left text-sm">
          <thead>
            <tr className="rounded-xl bg-[#F3F4F6] text-xs font-semibold text-[#111827]">
              <th className="rounded-l-xl px-4 py-3">Vehicle / Customer</th>
              <th className="px-4 py-3">Centre</th>
              <th className="px-4 py-3">Coverage</th>
              <th className="px-4 py-3">Expiry Date</th>
              <th className="px-4 py-3">Renewal Status</th>
              <th className="px-4 py-3">Assigned Staff</th>
              <th className="px-4 py-3">Last Contact</th>
              <th className="rounded-r-xl px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3F4F6]">
            {pagedRows.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-12 text-center text-sm text-[#6B7280]">
                  No renewals match the selected filters.
                </td>
              </tr>
            ) : (
              pagedRows.map((row) => {
                const { policy, linkedEnquiry } = row;
                const cleanPhone = policy.customer_phone.replace(/\D/g, "");
                const daysCaption =
                  row.daysLeft === 0
                    ? "(Today)"
                    : row.daysLeft > 0
                      ? `(${row.daysLeft} ${row.daysLeft === 1 ? "day" : "days"})`
                      : `(${Math.abs(row.daysLeft)}d ago)`;

                return (
                  <tr key={policy.id} className="hover:bg-[#F9FAFB]/80">
                    {/* Vehicle / Customer */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-start gap-2.5">
                        <Car className="mt-0.5 h-4 w-4 shrink-0 text-[#4B5563]" />
                        <div>
                          <div className="font-bold text-[#111827]">{policy.rc_number}</div>
                          <div className="text-xs text-[#6B7280]">
                            {policy.customer_name} ({maskPhone(policy.customer_phone)})
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Centre */}
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1.5 text-sm text-[#374151]">
                        <MapPin className="h-3.5 w-3.5 text-[#6B7280]" />
                        {policy.centre_name}
                      </span>
                    </td>

                    {/* Coverage */}
                    <td className="px-4 py-3.5">
                      <span className="inline-flex rounded-full bg-[#F3F4F6] px-3 py-1 text-xs font-semibold text-[#111827]">
                        {row.coverageLabel}
                      </span>
                    </td>

                    {/* Expiry Date */}
                    <td className="px-4 py-3.5">
                      <div className="flex items-start gap-1.5 text-xs">
                        <Calendar className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#4B5563]" />
                        <div>
                          <div className="font-semibold text-[#111827]">
                            {formatDate(row.expiryDateStr, "dd MMM yyyy")}
                          </div>
                          <div
                            className={cn(
                              "text-[#6B7280]",
                              row.daysLeft < 0 && !row.isRenewed && "font-medium text-[#991B1B]"
                            )}
                          >
                            {daysCaption}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Renewal Status */}
                    <td className="px-4 py-3.5">
                      <RenewalStatusPill status={row.renewalStatus} isOverdue={row.isOverdue} />
                    </td>

                    {/* Assigned Staff */}
                    <td className="px-4 py-3.5">
                      {row.assignedStaff ? (
                        <span className="inline-flex items-center gap-1.5 text-sm text-[#374151]">
                          <User className="h-3.5 w-3.5 text-[#6B7280]" />
                          {row.assignedStaff}
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#92400E]">
                          Unassigned
                        </span>
                      )}
                    </td>

                    {/* Last Contact */}
                    <td className="px-4 py-3.5 text-xs">
                      {row.lastContactAt ? (
                        <div>
                          <div className="font-semibold text-[#111827]">
                            {row.lastContactActor ?? "Staff"}
                          </div>
                          <div className="text-[#6B7280]">
                            {formatDate(row.lastContactAt, "dd MMM yyyy, hh:mm a")}
                          </div>
                        </div>
                      ) : (
                        <span className="text-[#9CA3AF]">—</span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <a
                          href={`tel:${policy.customer_phone}`}
                          title="Call customer"
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F3F4F6]"
                        >
                          <Phone className="h-3.5 w-3.5" />
                        </a>
                        <a
                          href={`https://wa.me/${cleanPhone}`}
                          target="_blank"
                          rel="noreferrer"
                          title="WhatsApp customer"
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E5F9D4] text-[#166534] hover:bg-[#D5F5BA]"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                        </a>
                        {linkedEnquiry ? (
                          <button
                            type="button"
                            onClick={() => onViewEnquiry(linkedEnquiry)}
                            className="inline-flex h-8 items-center rounded-full border border-[#D1D5DB] bg-white px-3 text-xs font-semibold text-[#111827] hover:bg-[#F9FAFB]"
                          >
                            View Enquiry
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onNewEnquiry(policy)}
                            className="inline-flex h-8 items-center rounded-full border border-[#D1D5DB] bg-white px-3 text-xs font-semibold text-[#111827] hover:bg-[#F9FAFB]"
                          >
                            New Enquiry
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onViewPolicy(policy)}
                          title="View policy details"
                          className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F3F4F6]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Footer */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#F3F4F6] pt-3 text-xs text-[#4B5563]">
        <div className="inline-flex items-center gap-1.5">
          <Info className="h-4 w-4 text-[#6B7280]" />
          <span>Renewal completed after replacement coverage is verified.</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#374151] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[44px] text-center text-xs font-semibold text-[#111827]">
            {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#374151] disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <span className="mx-1 h-4 w-px bg-[#E5E7EB]" />

          <button
            type="button"
            onClick={() => onExportCsv(filteredRows)}
            title="Export filtered renewals CSV"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F9FAFB]"
          >
            <Download className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            title={isFullscreen ? "Exit fullscreen" : "Expand table"}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F9FAFB]"
          >
            <Maximize2 className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
