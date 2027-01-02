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
  MessageSquarePlus,
  Phone,
  RefreshCw,
  Search,
  User,
  Users,
  XCircle,
} from "lucide-react";
import * as React from "react";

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
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSession } from "@/features/auth/hooks/use-auth";
import {
  useAddEnquiryActivity,
  useBulkAssignInsuranceRenewals,
  useCreateInsuranceEnquiry,
  useUpdateInsuranceEnquiryStatus,
} from "@/features/owner/hooks/use-owner";
import type {
  InsuranceEnquiry,
  InsuranceEnquiryStatus,
  InsurancePolicy,
  OwnerCentreOption,
} from "@/features/owner/types/owner.types";
import { cn, formatDate, normalizeRcNumber } from "@/lib/utils";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";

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
  const { data: user } = useSession();
  const isManagerOrOwner = user?.desk_role !== "Operator";

  const bulkAssignMutation = useBulkAssignInsuranceRenewals();
  const addActivityMutation = useAddEnquiryActivity();
  const updateEnquiryStatusMutation = useUpdateInsuranceEnquiryStatus();
  const createEnquiryMutation = useCreateInsuranceEnquiry();

  const [activeBucket, setActiveBucket] = React.useState<RenewalBucket>("Next 30 Days");
  const [search, setSearch] = React.useState("");
  const [coverageFilter, setCoverageFilter] = React.useState("All Coverage");
  const [staffFilter, setStaffFilter] = React.useState("All Staff");
  const [statusFilter, setStatusFilter] = React.useState("All Status");
  const [dateSort, setDateSort] = React.useState<"asc" | "desc">("asc");
  const [overdueOnly, setOverdueOnly] = React.useState(false);
  const [unassignedOnly, setUnassignedOnly] = React.useState(false);
  const [myAssignedOnly, setMyAssignedOnly] = React.useState(user?.desk_role === "Operator");
  const [page, setPage] = React.useState(1);
  const [isFullscreen, setIsFullscreen] = React.useState(false);
  const pageSize = 7;

  // Bulk assign state
  const [selectedPolicyIds, setSelectedPolicyIds] = React.useState<string[]>([]);
  const [bulkAssignTarget, setBulkAssignTarget] = React.useState<string>(staffNames[0] ?? "");
  const [autoSplitOpen, setAutoSplitOpen] = React.useState(false);
  const [splitStaffSelection, setSplitStaffSelection] = React.useState<string[]>(staffNames);
  const [showTeamScorecard, setShowTeamScorecard] = React.useState(false);

  // Log Call / Outcome modal state
  const [logRow, setLogRow] = React.useState<RenewalRow | null>(null);
  const [logKind, setLogKind] = React.useState<"call" | "whatsapp" | "note">("call");
  const [logOutcome, setLogOutcome] = React.useState<InsuranceEnquiryStatus>("Contacted");
  const [logLostReason, setLogLostReason] = React.useState("Price too high");
  const [logFollowupDate, setLogFollowupDate] = React.useState("");
  const [logMessage, setLogMessage] = React.useState("");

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

  const teamScorecard = React.useMemo(() => {
    const todayPrefix = new Date().toISOString().slice(0, 10);
    return staffNames.map((name) => {
      const assignedRenewals = renewalRows.filter((r) => r.assignedStaff === name);
      const assignedEnqs = enquiries.filter((e) => e.assigned_to === name);
      const callsToday = assignedEnqs.reduce(
        (acc, e) =>
          acc +
          e.activities.filter(
            (a) =>
              (a.kind === "call" || a.kind === "whatsapp") &&
              a.created_at.slice(0, 10) === todayPrefix
          ).length,
        0
      );
      const totalCalls = assignedEnqs.reduce(
        (acc, e) =>
          acc + e.activities.filter((a) => a.kind === "call" || a.kind === "whatsapp").length,
        0
      );
      const overdue = assignedRenewals.filter((r) => r.isOverdue).length;
      const converted = assignedEnqs.filter((e) => e.status === "Converted").length;
      return {
        name,
        assignedCount: assignedRenewals.length,
        callsToday,
        totalCalls,
        overdue,
        converted,
      };
    });
  }, [staffNames, renewalRows, enquiries]);

  const filteredRows = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return renewalRows
      .filter((r) => {
        if (selectedCentreId !== "all" && r.policy.centre_id !== selectedCentreId) return false;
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
        if (myAssignedOnly && user?.name && r.assignedStaff !== user.name) return false;

        if (q) {
          const compactQ = normalizeRcNumber(q);
          const hay =
            `${r.policy.rc_number} ${r.policy.customer_name} ${r.policy.customer_phone} ${r.policy.insurer}`.toLowerCase();
          const rcHit = compactQ ? normalizeRcNumber(r.policy.rc_number).includes(compactQ) : false;
          if (!hay.includes(q) && !rcHit) return false;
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
    myAssignedOnly,
    user?.name,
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
        "rounded-2xl border border-[#E5E7EB]/80 bg-white p-3.5 shadow-xs sm:rounded-3xl sm:p-5",
        isFullscreen && "fixed inset-4 z-50 overflow-y-auto shadow-2xl"
      )}
    >
      {/* Time-bucket filter pills */}
      <div className="mb-3 flex w-full max-w-full [scrollbar-width:none] items-center gap-1.5 overflow-x-auto pb-0.5 whitespace-nowrap [-ms-overflow-style:none] sm:mb-4 sm:flex-wrap sm:gap-2 sm:overflow-visible sm:pb-0 [&::-webkit-scrollbar]:hidden">
        {buckets.map((bucket) => {
          const isActive = activeBucket === bucket;
          return (
            <button
              key={bucket}
              type="button"
              onClick={() => setActiveBucket(bucket)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors sm:gap-2 sm:px-4 sm:text-sm",
                isActive
                  ? "bg-[#104D45] font-semibold text-white shadow-2xs"
                  : "border border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F9FAFB]"
              )}
            >
              <span>{bucket}</span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[11px] font-semibold sm:px-2 sm:text-xs",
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
      <div className="mb-3 flex flex-wrap items-center gap-2 sm:gap-2.5">
        <div className="relative min-w-0 basis-full lg:min-w-[230px] lg:flex-1 lg:basis-auto">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280] sm:left-3.5 sm:h-4 sm:w-4" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search RC number, name or mobile"
            className="h-9 w-full rounded-full border border-[#E5E7EB] bg-white pr-3 pl-8 text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#104D45] focus:outline-none sm:h-10 sm:pr-4 sm:pl-10 sm:text-sm"
          />
        </div>

        {/* All Centres */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#C6EFA4] bg-[#E5F9D4] px-2.5 text-xs font-semibold text-[#166534] hover:bg-[#DCF7C5] sm:h-10 sm:flex-none sm:gap-2 sm:px-4 sm:text-sm"
            >
              <Building2 className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span className="truncate">{activeCentre ? activeCentre.name : "All Centres"}</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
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
              className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#374151] hover:bg-[#F9FAFB] sm:h-10 sm:flex-none sm:gap-2 sm:px-4 sm:text-sm"
            >
              <span className="truncate">
                {coverageFilter === "All Coverage" ? "Coverage" : coverageFilter}
              </span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B7280] sm:h-4 sm:w-4" />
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
              className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#374151] hover:bg-[#F9FAFB] sm:h-10 sm:flex-none sm:gap-2 sm:px-4 sm:text-sm"
            >
              <span className="truncate">
                {staffFilter === "All Staff" ? "Assigned Staff" : staffFilter}
              </span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B7280] sm:h-4 sm:w-4" />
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
              className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#374151] hover:bg-[#F9FAFB] sm:h-10 sm:flex-none sm:gap-2 sm:px-4 sm:text-sm"
            >
              <span className="truncate">
                {statusFilter === "All Status" ? "Follow-up Status" : statusFilter}
              </span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B7280] sm:h-4 sm:w-4" />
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
              className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#374151] hover:bg-[#F9FAFB] sm:h-10 sm:flex-none sm:gap-2 sm:px-4 sm:text-sm"
            >
              <Calendar className="h-3.5 w-3.5 shrink-0 text-[#6B7280] sm:h-4 sm:w-4" />
              <span className="truncate">
                {dateSort === "asc" ? "Expiry date" : "Latest expiry"}
              </span>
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

        {isManagerOrOwner ? (
          <>
            <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={unassignedOnly}
                onChange={(e) => setUnassignedOnly(e.target.checked)}
                className="h-4 w-4 rounded border-[#D1D5DB] text-[#104D45] focus:ring-[#104D45]"
              />
              <span>Unassigned only</span>
            </label>

            <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={myAssignedOnly}
                onChange={(e) => setMyAssignedOnly(e.target.checked)}
                className="h-4 w-4 rounded border-[#D1D5DB] text-[#104D45] focus:ring-[#104D45]"
              />
              <span>My assigned only</span>
            </label>
          </>
        ) : null}

        <span className="h-4 w-px bg-[#E5E7EB]" />

        <button
          type="button"
          onClick={() => setOverdueOnly((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#92400E] hover:bg-[#FDE68A]"
        >
          <span>{overdueFollowupsCount} overdue follow-ups</span>
        </button>

        {isManagerOrOwner && staffNames.length > 0 ? (
          <>
            <button
              type="button"
              onClick={() => setShowTeamScorecard((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3 py-1 text-xs font-semibold text-[#111827] hover:bg-[#F9FAFB]"
            >
              <Users className="h-3.5 w-3.5 text-[#104D45]" />
              <span>{showTeamScorecard ? "Hide Team Scorecard" : "Team Scorecard"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSplitStaffSelection(staffNames);
                setAutoSplitOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF9D6] px-3 py-1 text-xs font-semibold text-[#104D45] hover:bg-[#DCF7C5]"
            >
              <span>Auto-Split Unassigned</span>
            </button>
          </>
        ) : null}
      </div>

      {/* Owner Team Activity Scorecard */}
      {isManagerOrOwner && showTeamScorecard && teamScorecard.length > 0 ? (
        <div className="mb-4 overflow-x-auto rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-3">
          <div className="mb-2 text-xs font-semibold tracking-wider text-[#4B5563] uppercase">
            Staff Renewal Activity Scorecard (Click staff to filter)
          </div>
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="text-[#6B7280]">
                <th className="py-1.5 pr-4 font-semibold">Staff</th>
                <th className="px-3 py-1.5 font-semibold">Assigned</th>
                <th className="px-3 py-1.5 font-semibold">Calls/WA Today</th>
                <th className="px-3 py-1.5 font-semibold">Total Calls/WA</th>
                <th className="px-3 py-1.5 font-semibold">Overdue</th>
                <th className="px-3 py-1.5 font-semibold">Converted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {teamScorecard.map((s) => (
                <tr
                  key={s.name}
                  onClick={() => setStaffFilter(staffFilter === s.name ? "All Staff" : s.name)}
                  className="cursor-pointer hover:bg-white"
                >
                  <td className="py-2 pr-4 font-semibold text-[#104D45]">{s.name}</td>
                  <td className="px-3 py-2 font-medium text-[#111827]">{s.assignedCount}</td>
                  <td className="px-3 py-2 font-semibold text-[#166534]">{s.callsToday}</td>
                  <td className="px-3 py-2 text-[#374151]">{s.totalCalls}</td>
                  <td className="px-3 py-2 font-semibold text-[#B45309]">{s.overdue}</td>
                  <td className="px-3 py-2 font-semibold text-[#111827]">{s.converted}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {/* Bulk Assign Action Bar */}
      {isManagerOrOwner && selectedPolicyIds.length > 0 ? (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#104D45]/30 bg-[#EAF9D6]/50 px-4 py-2.5 text-xs">
          <div className="font-semibold text-[#104D45]">
            {selectedPolicyIds.length} renewal(s) selected
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={bulkAssignTarget}
              onChange={(e) => setBulkAssignTarget(e.target.value)}
              className="h-8 rounded-lg border border-[#D1D5DB] bg-white px-2.5 text-xs font-medium text-[#111827]"
            >
              {staffNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={bulkAssignMutation.isPending || !bulkAssignTarget}
              onClick={async () => {
                await bulkAssignMutation.mutateAsync({
                  policy_ids: selectedPolicyIds,
                  assigned_to: bulkAssignTarget,
                });
                setSelectedPolicyIds([]);
              }}
              className="h-8 rounded-lg bg-[#104D45] px-3 text-xs font-semibold text-white disabled:opacity-50"
            >
              {bulkAssignMutation.isPending ? "Assigning..." : "Assign Selected"}
            </button>
            <button
              type="button"
              onClick={() => setSelectedPolicyIds([])}
              className="h-8 rounded-lg border border-[#D1D5DB] bg-white px-3 text-xs font-medium text-[#374151]"
            >
              Clear
            </button>
          </div>
        </div>
      ) : null}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[1040px] text-left text-sm">
          <thead>
            <tr className="rounded-xl bg-[#F3F4F6] text-xs font-semibold text-[#111827]">
              {isManagerOrOwner ? (
                <th className="rounded-l-xl px-3 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all visible renewals"
                    checked={
                      pagedRows.length > 0 &&
                      pagedRows.every((r) => selectedPolicyIds.includes(r.policy.id))
                    }
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedPolicyIds(
                          Array.from(
                            new Set([...selectedPolicyIds, ...pagedRows.map((r) => r.policy.id)])
                          )
                        );
                      } else {
                        const pageSet = new Set(pagedRows.map((r) => r.policy.id));
                        setSelectedPolicyIds(selectedPolicyIds.filter((id) => !pageSet.has(id)));
                      }
                    }}
                    className="h-4 w-4 rounded border-[#D1D5DB]"
                  />
                </th>
              ) : null}
              <th className={isManagerOrOwner ? "px-4 py-3" : "rounded-l-xl px-4 py-3"}>
                Vehicle / Customer
              </th>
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
                    {isManagerOrOwner ? (
                      <td className="px-3 py-3.5">
                        <input
                          type="checkbox"
                          aria-label={`Select ${policy.rc_number}`}
                          checked={selectedPolicyIds.includes(policy.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setSelectedPolicyIds((prev) => [...prev, policy.id]);
                            } else {
                              setSelectedPolicyIds((prev) => prev.filter((id) => id !== policy.id));
                            }
                          }}
                          className="h-4 w-4 rounded border-[#D1D5DB]"
                        />
                      </td>
                    ) : null}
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
                        <button
                          type="button"
                          onClick={() => {
                            setLogRow(row);
                            setLogKind("call");
                            setLogOutcome(
                              linkedEnquiry?.status &&
                                linkedEnquiry.status !== "Converted" &&
                                linkedEnquiry.status !== "Closed"
                                ? linkedEnquiry.status
                                : "Contacted"
                            );
                            setLogFollowupDate(
                              linkedEnquiry?.followup_at
                                ? linkedEnquiry.followup_at.slice(0, 10)
                                : new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)
                                    .toISOString()
                                    .slice(0, 10)
                            );
                            setLogMessage("");
                          }}
                          title="Log call / follow-up outcome"
                          className="inline-flex h-8 items-center gap-1 rounded-full bg-[#104D45] px-2.5 text-xs font-semibold text-white hover:bg-[#0D4039]"
                        >
                          <MessageSquarePlus className="h-3.5 w-3.5" />
                          <span>Log Call</span>
                        </button>
                        <a
                          href={`https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                            `Hi ${policy.customer_name}, your ${policy.policy_type} insurance for ${policy.rc_number} (${policy.insurer}) expires on ${formatDate(policy.expiry_date)}. Please contact ${policy.centre_name} for renewal.`
                          )}`}
                          target="_blank"
                          rel="noreferrer"
                          onClick={() => {
                            if (linkedEnquiry) {
                              addActivityMutation.mutate({
                                enquiryId: linkedEnquiry.id,
                                payload: {
                                  kind: "whatsapp",
                                  message: `Sent insurance renewal reminder on WhatsApp for ${policy.rc_number}`,
                                  actor: user?.name,
                                },
                              });
                            }
                          }}
                          title="WhatsApp customer"
                          className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E5F9D4] hover:bg-[#D5F5BA]"
                        >
                          <WhatsAppIcon className="h-4 w-4" />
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

      {/* Auto-Split Unassigned Renewals Modal */}
      <Dialog open={autoSplitOpen} onOpenChange={setAutoSplitOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Auto-Split Unassigned Renewals</DialogTitle>
            <DialogDescription>
              Evenly distribute all unassigned renewals in this view across the selected staff
              members.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const unassignedIds = filteredRows
                .filter((r) => !r.assignedStaff)
                .map((r) => r.policy.id);
              if (unassignedIds.length === 0 || splitStaffSelection.length === 0) return;
              await bulkAssignMutation.mutateAsync({
                policy_ids: unassignedIds,
                staff_names: splitStaffSelection,
              });
              setAutoSplitOpen(false);
            }}
            className="space-y-4"
          >
            <div className="rounded-xl bg-[#F9FAFB] p-3 text-xs text-[#374151]">
              Unassigned renewals in current bucket:{" "}
              <strong>{filteredRows.filter((r) => !r.assignedStaff).length}</strong>
            </div>
            <div className="space-y-2">
              <div className="text-xs font-medium text-[#374151]">Select Staff Members</div>
              {staffNames.map((name) => (
                <label key={name} className="flex cursor-pointer items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={splitStaffSelection.includes(name)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSplitStaffSelection((prev) => [...prev, name]);
                      } else {
                        setSplitStaffSelection((prev) => prev.filter((n) => n !== name));
                      }
                    }}
                    className="h-4 w-4 rounded"
                  />
                  <span>{name}</span>
                </label>
              ))}
            </div>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setAutoSplitOpen(false)}
                className="h-10 rounded-lg border px-4 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  bulkAssignMutation.isPending ||
                  splitStaffSelection.length === 0 ||
                  filteredRows.filter((r) => !r.assignedStaff).length === 0
                }
                className="h-10 rounded-lg bg-[#104D45] px-4 text-sm font-semibold text-white disabled:opacity-50"
              >
                {bulkAssignMutation.isPending ? "Distributing..." : "Distribute Evenly"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Log Call / Follow-up Outcome Modal */}
      <Dialog open={Boolean(logRow)} onOpenChange={(open) => !open && setLogRow(null)}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Log Call &amp; Follow-up Outcome</DialogTitle>
            <DialogDescription>
              {logRow?.policy.customer_name} · {logRow?.policy.rc_number} ({logRow?.policy.insurer})
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!logRow || !logMessage.trim()) return;
              if (logRow.linkedEnquiry) {
                await addActivityMutation.mutateAsync({
                  enquiryId: logRow.linkedEnquiry.id,
                  payload: {
                    kind: logKind,
                    message: logMessage.trim(),
                    actor: user?.name,
                  },
                });
                await updateEnquiryStatusMutation.mutateAsync({
                  enquiryId: logRow.linkedEnquiry.id,
                  status: logOutcome,
                  followup_at: logFollowupDate ? `${logFollowupDate}T10:00:00Z` : undefined,
                  lost_reason: logOutcome === "Lost" ? logLostReason : undefined,
                  remark: logMessage.trim(),
                });
              } else {
                const created = await createEnquiryMutation.mutateAsync({
                  centre_id: logRow.policy.centre_id,
                  customer_name: logRow.policy.customer_name,
                  customer_phone: logRow.policy.customer_phone,
                  rc_number: logRow.policy.rc_number,
                  enquiry_type: "Renewal",
                  source: "Policy Renewal",
                  assigned_to: user?.name,
                  followup_at: logFollowupDate ? `${logFollowupDate}T10:00:00Z` : undefined,
                  notes: logMessage.trim(),
                });
                await addActivityMutation.mutateAsync({
                  enquiryId: created.id,
                  payload: {
                    kind: logKind,
                    message: logMessage.trim(),
                    actor: user?.name,
                  },
                });
                if (logOutcome !== "New") {
                  await updateEnquiryStatusMutation.mutateAsync({
                    enquiryId: created.id,
                    status: logOutcome,
                    lost_reason: logOutcome === "Lost" ? logLostReason : undefined,
                  });
                }
              }
              setLogRow(null);
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">
                  Activity Type
                </label>
                <select
                  value={logKind}
                  onChange={(e) => setLogKind(e.target.value as "call" | "whatsapp" | "note")}
                  className="border-input h-10 w-full rounded-lg border bg-white px-3 text-sm"
                >
                  <option value="call">Phone Call</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="note">Note</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">Outcome</label>
                <select
                  value={logOutcome}
                  onChange={(e) => setLogOutcome(e.target.value as InsuranceEnquiryStatus)}
                  className="border-input h-10 w-full rounded-lg border bg-white px-3 text-sm"
                >
                  <option value="Contacted">Contacted</option>
                  <option value="Quote Shared">Quote Shared</option>
                  <option value="Follow-up">Follow-up Scheduled</option>
                  <option value="Lost">Not Interested / Lost</option>
                </select>
              </div>
            </div>
            {logOutcome === "Lost" ? (
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">
                  Lost Reason <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={logLostReason}
                  onChange={(e) => setLogLostReason(e.target.value)}
                  className="border-input h-10 w-full rounded-lg border bg-white px-3 text-sm"
                >
                  <option value="Price too high">Price too high</option>
                  <option value="Renewed outside">Renewed outside</option>
                  <option value="Vehicle sold">Vehicle sold</option>
                  <option value="Not reachable">Not reachable</option>
                  <option value="Not interested">Not interested</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            ) : null}
            <div>
              <label className="mb-1 block text-xs font-medium text-[#374151]">
                Next Follow-up Date
              </label>
              <input
                type="date"
                value={logFollowupDate}
                onChange={(e) => setLogFollowupDate(e.target.value)}
                className="border-input h-10 w-full rounded-lg border px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#374151]">
                Call Summary / Remarks
              </label>
              <textarea
                rows={3}
                required
                value={logMessage}
                onChange={(e) => setLogMessage(e.target.value)}
                placeholder="e.g. Customer asked for Bajaj quote, call back tomorrow at 11 AM"
                className="border-input w-full rounded-lg border p-3 text-sm"
              />
            </div>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setLogRow(null)}
                className="h-10 rounded-lg border px-4 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  addActivityMutation.isPending ||
                  updateEnquiryStatusMutation.isPending ||
                  createEnquiryMutation.isPending
                }
                className="h-10 rounded-lg bg-[#104D45] px-4 text-sm font-semibold text-white"
              >
                Save Activity
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
