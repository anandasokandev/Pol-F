"use client";

import {
  Building2,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  MessageSquarePlus,
  Phone,
  RefreshCw,
  Search,
} from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { OwnerHeader } from "@/components/owner/owner-header";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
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
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/features/auth/hooks/use-auth";
import {
  useCreatePucRecord,
  useOwnerRenewals,
  useUpdateRenewalFollowup,
} from "@/features/owner/hooks/use-owner";
import type {
  RenewalBucket,
  RenewalFollowupStatus,
  RenewalItem,
} from "@/features/owner/types/owner.types";
import { formatDate } from "@/lib/utils";

const VEHICLE_TYPES = [
  "ALL",
  "Car / LMV",
  "Two Wheeler",
  "Three Wheeler",
  "Light Commercial Vehicle",
  "Heavy Vehicle",
] as const;

const FOLLOWUP_STATUSES: ("ALL" | RenewalFollowupStatus)[] = [
  "ALL",
  "Pending",
  "Contacted",
  "No response",
  "Renewed",
];

function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length >= 10) {
    const last10 = digits.slice(-10);
    return `${last10.slice(0, 2)}••• ${last10.slice(5)}`;
  }
  return phone;
}

function FollowupBadge({ status }: { status: RenewalFollowupStatus }) {
  if (status === "Contacted" || status === "Renewed") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
        {status}
        <ChevronDown className="h-3 w-3 opacity-70" />
      </span>
    );
  }
  if (status === "Pending") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#92400E]">
        Pending
        <ChevronDown className="h-3 w-3 opacity-70" />
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[#F3F4F6] px-3 py-1 text-xs font-semibold text-[#4B5563]">
      {status}
      <ChevronDown className="h-3 w-3 opacity-70" />
    </span>
  );
}

function buildPageNumbers(currentPage: number, totalPages: number): (number | "ellipsis")[] {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  if (currentPage <= 3) {
    return [1, 2, 3, "ellipsis", totalPages];
  }
  if (currentPage >= totalPages - 2) {
    return [1, "ellipsis", totalPages - 2, totalPages - 1, totalPages];
  }
  return [1, "ellipsis", currentPage - 1, currentPage, currentPage + 1, "ellipsis", totalPages];
}

export function OwnerRenewalsView() {
  const router = useRouter();
  const { data: user, isLoading: isSessionLoading } = useSession();

  const [bucket, setBucket] = React.useState<RenewalBucket>("due_today");
  const [selectedCentreId, setSelectedCentreId] = React.useState<string>("all");
  const [vehicleType, setVehicleType] = React.useState<string>("ALL");
  const [followupFilter, setFollowupFilter] = React.useState<"ALL" | RenewalFollowupStatus>("ALL");
  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [page, setPage] = React.useState<number>(1);
  const pageSize = 10;

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  React.useEffect(() => {
    if (!isSessionLoading && user?.is_superadmin) {
      router.replace("/superadmin");
    } else if (!isSessionLoading && !user) {
      router.replace("/login");
    }
  }, [isSessionLoading, user, router]);

  const { data, isLoading, isError, refetch } = useOwnerRenewals({
    bucket,
    search: debouncedSearch,
    centre_id: selectedCentreId,
    vehicle_type: vehicleType,
    followup_status: followupFilter,
    page,
    page_size: pageSize,
  });

  const updateFollowupMutation = useUpdateRenewalFollowup();
  const createPucMutation = useCreatePucRecord();

  const [noteTarget, setNoteTarget] = React.useState<RenewalItem | null>(null);
  const [noteStatus, setNoteStatus] = React.useState<RenewalFollowupStatus>("Contacted");
  const [noteText, setNoteText] = React.useState("");
  const [nextFollowupDate, setNextFollowupDate] = React.useState("");

  const [renewTarget, setRenewTarget] = React.useState<RenewalItem | null>(null);
  const [renewBsNorm, setRenewBsNorm] = React.useState("BS VI");
  const [renewFee, setRenewFee] = React.useState("100");
  const [renewValidUntil, setRenewValidUntil] = React.useState("");

  const centres = React.useMemo(() => data?.centres ?? [], [data?.centres]);
  const activeCentre = centres.find((c) => c.id === selectedCentreId);
  const renewals = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.total_pages ?? 1;

  const handleExportCsv = () => {
    if (renewals.length === 0) {
      toast.info("No renewal records available to export.");
      return;
    }
    const headers = [
      "RC Number",
      "Name",
      "Phone",
      "Vehicle Type",
      "Centre",
      "Expiry Date",
      "Follow-up Status",
    ];
    const csvLines = [
      headers.join(","),
      ...renewals.map((r) =>
        [
          `"${r.rc_number}"`,
          `"${r.customer_name.replace(/"/g, '""')}"`,
          `"${r.customer_phone}"`,
          `"${r.vehicle_type}"`,
          `"${r.centre_name.replace(/"/g, '""')}"`,
          `"${r.expiry_date ?? ""}"`,
          `"${r.followup_status}"`,
        ].join(",")
      ),
    ];
    const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `pucdesk-renewals-${bucket}-page-${page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Exported renewals CSV.");
  };

  if (isSessionLoading || !user || user.is_superadmin) {
    return (
      <div className="min-h-screen w-full bg-[#F5F7F9] px-4 py-6 sm:px-6 lg:px-8">
        <div className="w-full space-y-6">
          <Skeleton className="h-12 w-full rounded-full" />
          <Skeleton className="h-96 w-full rounded-3xl" />
        </div>
      </div>
    );
  }

  const startItem = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, total);
  const pageNumbers = buildPageNumbers(page, totalPages);

  return (
    <div className="min-h-screen w-full bg-[#F5F7F9] px-4 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto w-full space-y-5">
        <OwnerHeader activeTab="renewals" />

        {/* Page Title & Export / All Centres */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 sm:gap-4">
          <h1 className="text-xl font-bold tracking-tight text-[#111827] sm:text-2xl lg:text-[28px]">
            PUC Renewals
          </h1>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-[#111827] shadow-2xs transition-colors hover:bg-[#F9FAFB] sm:h-10 sm:gap-2 sm:px-4 sm:text-sm"
            >
              <Download className="h-3.5 w-3.5 text-[#4B5563] sm:h-4 sm:w-4" />
              <span>Export</span>
            </button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#C6EFA4] bg-[#E5F9D4]/80 px-3 text-xs font-medium text-[#111827] hover:bg-[#DCF7C5] sm:h-10 sm:gap-2 sm:px-4 sm:text-sm"
                >
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-[#104D45] sm:h-4 sm:w-4" />
                  <span className="truncate">
                    {activeCentre ? activeCentre.name : "All Centres"}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#4B5563] sm:h-4 sm:w-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem
                  onClick={() => {
                    setSelectedCentreId("all");
                    setPage(1);
                  }}
                >
                  All Centres ({centres.length})
                </DropdownMenuItem>
                {centres.map((c) => (
                  <DropdownMenuItem
                    key={c.id}
                    onClick={() => {
                      setSelectedCentreId(c.id);
                      setPage(1);
                    }}
                  >
                    {c.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* 5 Renewal Bucket Tabs */}
        <div className="flex w-full max-w-full [scrollbar-width:none] items-center gap-1.5 overflow-x-auto pb-0.5 whitespace-nowrap [-ms-overflow-style:none] sm:flex-wrap sm:gap-2.5 sm:overflow-visible sm:pb-0 [&::-webkit-scrollbar]:hidden">
          {(
            [
              { id: "due_today", label: "Due Today", count: data?.due_today_count ?? 0 },
              { id: "next_7_days", label: "Next 7 Days", count: data?.next_7_days_count ?? 0 },
              { id: "next_30_days", label: "Next 30 Days", count: data?.next_30_days_count ?? 0 },
              { id: "expired", label: "Expired", count: data?.expired_count ?? 0 },
              { id: "renewed", label: "Renewed", count: data?.renewed_count ?? 0 },
            ] as const
          ).map((tab) => {
            const isActive = bucket === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setBucket(tab.id);
                  setPage(1);
                }}
                className={
                  isActive
                    ? "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#104D45] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
                    : "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#374151] hover:bg-[#F9FAFB] sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
                }
              >
                <span>{tab.label}</span>
                <span
                  className={
                    isActive
                      ? "rounded-full bg-[#9EE647] px-1.5 py-0.5 text-[11px] font-bold text-[#111827] sm:px-2 sm:text-xs"
                      : "rounded-full bg-[#F3F4F6] px-1.5 py-0.5 text-[11px] font-bold text-[#374151] sm:px-2 sm:text-xs"
                  }
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search & Filter Row */}
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#E5E7EB]/80 bg-white p-2.5 shadow-xs sm:gap-3 sm:rounded-3xl sm:p-3.5">
          <div className="relative min-w-0 basis-full lg:min-w-[240px] lg:flex-1 lg:basis-auto">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280] sm:left-3.5 sm:h-4 sm:w-4" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search RC number, name or phone"
              className="h-9 w-full rounded-full border border-[#E5E7EB] bg-[#F9FAFB] pr-3 pl-8 text-xs text-[#111827] outline-none focus:border-[#104D45] focus:bg-white sm:h-10 sm:pr-4 sm:pl-10 sm:text-sm"
            />
          </div>

          {/* Vehicle Type */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#111827] shadow-2xs hover:bg-[#F9FAFB] sm:h-10 sm:flex-none sm:gap-2 sm:px-4 sm:text-sm"
              >
                <span className="truncate">
                  {vehicleType === "ALL" ? "Vehicle Type" : vehicleType}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B7280] sm:h-4 sm:w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {VEHICLE_TYPES.map((vt) => (
                <DropdownMenuItem
                  key={vt}
                  onClick={() => {
                    setVehicleType(vt);
                    setPage(1);
                  }}
                >
                  {vt === "ALL" ? "All Vehicles" : vt}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Follow-up Status */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#111827] shadow-2xs hover:bg-[#F9FAFB] sm:h-10 sm:flex-none sm:gap-2 sm:px-4 sm:text-sm"
              >
                <span className="truncate">
                  {followupFilter === "ALL" ? "Follow-up Status" : followupFilter}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B7280] sm:h-4 sm:w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {FOLLOWUP_STATUSES.map((st) => (
                <DropdownMenuItem
                  key={st}
                  onClick={() => {
                    setFollowupFilter(st);
                    setPage(1);
                  }}
                >
                  {st === "ALL" ? "All Status" : st}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Date Range Shortcut (syncs with bucket) */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#111827] shadow-2xs hover:bg-[#F9FAFB] sm:h-10 sm:flex-none sm:gap-2 sm:px-4 sm:text-sm"
              >
                <Calendar className="h-3.5 w-3.5 shrink-0 text-[#4B5563] sm:h-4 sm:w-4" />
                <span>Date range</span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B7280] sm:h-4 sm:w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => {
                  setBucket("due_today");
                  setPage(1);
                }}
              >
                Today
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setBucket("next_7_days");
                  setPage(1);
                }}
              >
                Next 7 Days
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setBucket("next_30_days");
                  setPage(1);
                }}
              >
                Next 30 Days
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setBucket("expired");
                  setPage(1);
                }}
              >
                Expired
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <button
            type="button"
            onClick={() => {
              if (
                searchInput ||
                selectedCentreId !== "all" ||
                vehicleType !== "ALL" ||
                followupFilter !== "ALL"
              ) {
                setSearchInput("");
                setDebouncedSearch("");
                setSelectedCentreId("all");
                setVehicleType("ALL");
                setFollowupFilter("ALL");
                setPage(1);
                toast.info("Cleared renewal filters.");
              } else {
                void refetch();
              }
            }}
            className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#104D45] px-3 text-xs font-medium text-white shadow-2xs transition-colors hover:bg-[#0D4039] sm:h-10 sm:flex-none sm:gap-2 sm:px-4 sm:text-sm"
          >
            <Filter className="h-3.5 w-3.5 shrink-0 text-[#9EE647] sm:h-4 sm:w-4" />
            <span>
              {searchInput ||
              selectedCentreId !== "all" ||
              vehicleType !== "ALL" ||
              followupFilter !== "ALL"
                ? "Clear Filter"
                : "Filter"}
            </span>
          </button>
        </div>

        {/* Renewals Table Card */}
        <div className="rounded-2xl border border-[#E5E7EB]/80 bg-white p-3.5 shadow-xs sm:rounded-3xl sm:p-6">
          {isError ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-[#991B1B]">Unable to load PUC renewals.</p>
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
              <div className="overflow-x-auto">
                <table className="w-full min-w-[880px] text-left text-sm">
                  <thead>
                    <tr className="rounded-xl bg-[#F3F4F6]/80 text-xs font-semibold text-[#374151]">
                      <th className="rounded-l-xl px-4 py-3">RC Number</th>
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">Phone</th>
                      <th className="px-4 py-3">Vehicle Type</th>
                      <th className="px-4 py-3">Centre</th>
                      <th className="px-4 py-3">Expiry Date</th>
                      <th className="px-4 py-3">Follow-up Status</th>
                      <th className="rounded-r-xl px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F4F6]">
                    {isLoading ? (
                      <tr>
                        <td colSpan={8} className="py-8">
                          <Skeleton className="h-12 w-full rounded-xl" />
                        </td>
                      </tr>
                    ) : renewals.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-sm text-[#6B7280]">
                          No PUC renewal records in this bucket.
                        </td>
                      </tr>
                    ) : (
                      renewals.map((rec) => (
                        <tr key={rec.id} className="transition-colors hover:bg-[#F9FAFB]">
                          <td className="px-4 py-3.5 font-semibold text-[#111827]">
                            {rec.rc_number}
                          </td>
                          <td className="px-4 py-3.5 text-[#111827]">{rec.customer_name}</td>
                          <td className="px-4 py-3.5 text-[#374151]">
                            {maskPhone(rec.customer_phone)}
                          </td>
                          <td className="px-4 py-3.5 text-[#4B5563]">{rec.vehicle_type}</td>
                          <td className="px-4 py-3.5 text-[#4B5563]">{rec.centre_name}</td>
                          <td className="px-4 py-3.5 text-[#4B5563]">
                            {rec.expiry_date ? formatDate(rec.expiry_date) : "—"}
                          </td>
                          <td className="px-4 py-3.5">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <button
                                  type="button"
                                  disabled={updateFollowupMutation.isPending}
                                  className="cursor-pointer outline-none"
                                >
                                  <FollowupBadge status={rec.followup_status} />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="start">
                                {(["Pending", "Contacted", "No response", "Renewed"] as const).map(
                                  (st) => (
                                    <DropdownMenuItem
                                      key={st}
                                      onClick={() =>
                                        void updateFollowupMutation.mutateAsync({
                                          recordId: rec.id,
                                          followupStatus: st,
                                        })
                                      }
                                    >
                                      {st}
                                    </DropdownMenuItem>
                                  )
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                            {rec.notes || rec.next_followup_at ? (
                              <div className="mt-1 space-y-0.5 text-[11px] text-[#6B7280]">
                                {rec.notes ? (
                                  <div className="max-w-[180px] truncate">{rec.notes}</div>
                                ) : null}
                                {rec.next_followup_at ? (
                                  <div className="font-medium text-[#104D45]">
                                    Callback: {formatDate(rec.next_followup_at)}
                                  </div>
                                ) : null}
                              </div>
                            ) : null}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center justify-end gap-2">
                              {rec.followup_status !== "Renewed" ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setRenewTarget(rec);
                                    setRenewBsNorm("BS VI");
                                    setRenewFee("100");
                                    const in6Months = new Date(
                                      Date.now() + 180 * 24 * 60 * 60 * 1000
                                    )
                                      .toISOString()
                                      .slice(0, 10);
                                    setRenewValidUntil(in6Months);
                                  }}
                                  title="Quick Renew PUC"
                                  aria-label={`Quick renew ${rec.rc_number}`}
                                  className="inline-flex h-8 items-center gap-1 rounded-full bg-[#104D45] px-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0D4039]"
                                >
                                  <RefreshCw className="h-3.5 w-3.5" />
                                  <span>Renew</span>
                                </button>
                              ) : null}

                              <button
                                type="button"
                                onClick={() => {
                                  setNoteTarget(rec);
                                  setNoteStatus(rec.followup_status);
                                  setNoteText(rec.notes ?? "");
                                  setNextFollowupDate(
                                    rec.next_followup_at ? rec.next_followup_at.slice(0, 10) : ""
                                  );
                                }}
                                title="Remarks & Callback Date"
                                aria-label={`Remarks for ${rec.customer_name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F4F6] text-[#374151] transition-colors hover:bg-[#E5E7EB]"
                              >
                                <MessageSquarePlus className="h-4 w-4" />
                              </button>

                              <a
                                href={`https://wa.me/${rec.customer_phone.replace(/\D/g, "")}?text=${encodeURIComponent(
                                  `Hi ${rec.customer_name}, your PUC certificate for ${rec.rc_number}${
                                    rec.expiry_date
                                      ? ` expires on ${formatDate(rec.expiry_date)}`
                                      : " is due for renewal"
                                  }. Please visit ${rec.centre_name} to renew it.`
                                )}`}
                                target="_blank"
                                rel="noreferrer"
                                onClick={() => {
                                  if (rec.followup_status === "Pending") {
                                    updateFollowupMutation.mutate({
                                      recordId: rec.id,
                                      followupStatus: "Contacted",
                                    });
                                  }
                                }}
                                aria-label={`WhatsApp ${rec.customer_name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E5F9D4] transition-colors hover:bg-[#DCF7C5]"
                              >
                                <WhatsAppIcon className="h-4 w-4" />
                              </a>

                              <a
                                href={`tel:${rec.customer_phone}`}
                                aria-label={`Call ${rec.customer_name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F4F6] text-[#374151] transition-colors hover:bg-[#E5E7EB]"
                              >
                                <Phone className="h-4 w-4" />
                              </a>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#F3F4F6] pt-4">
                <p className="text-xs font-medium text-[#6B7280]">
                  Showing {startItem}–{endItem} of {total.toLocaleString("en-IN")} records
                </p>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Previous page"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#4B5563] transition-colors hover:bg-[#F9FAFB] disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  {pageNumbers.map((num, index) =>
                    num === "ellipsis" ? (
                      <span
                        key={`ellipsis-${index}`}
                        className="px-2 text-xs font-medium text-[#6B7280]"
                      >
                        ...
                      </span>
                    ) : (
                      <button
                        key={num}
                        type="button"
                        onClick={() => setPage(num)}
                        className={
                          num === page
                            ? "flex h-8 min-w-8 items-center justify-center rounded-lg bg-[#104D45] px-2.5 text-xs font-semibold text-white"
                            : "flex h-8 min-w-8 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#374151] hover:bg-[#F9FAFB]"
                        }
                      >
                        {num}
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    aria-label="Next page"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5E7EB] bg-white text-[#4B5563] transition-colors hover:bg-[#F9FAFB] disabled:opacity-40"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Remarks & Next Callback Modal */}
      <Dialog open={Boolean(noteTarget)} onOpenChange={(open) => !open && setNoteTarget(null)}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Follow-up Remarks &amp; Callback</DialogTitle>
            <DialogDescription>
              {noteTarget?.customer_name} · {noteTarget?.rc_number}
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!noteTarget) return;
              await updateFollowupMutation.mutateAsync({
                recordId: noteTarget.id,
                followupStatus: noteStatus,
                notes: noteText.trim() || null,
                next_followup_at: nextFollowupDate ? `${nextFollowupDate}T10:00:00Z` : null,
              });
              setNoteTarget(null);
            }}
            className="space-y-4"
          >
            <div>
              <label className="mb-1 block text-xs font-medium text-[#374151]">
                Follow-up Status
              </label>
              <select
                value={noteStatus}
                onChange={(e) => setNoteStatus(e.target.value as RenewalFollowupStatus)}
                className="border-input h-10 w-full rounded-lg border bg-white px-3 text-sm"
              >
                {(["Pending", "Contacted", "No response", "Renewed"] as const).map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#374151]">
                Call Remarks / Notes
              </label>
              <textarea
                rows={3}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="e.g. Customer will visit tomorrow morning"
                className="border-input w-full rounded-lg border p-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#374151]">
                Next Callback Date (optional)
              </label>
              <input
                type="date"
                value={nextFollowupDate}
                onChange={(e) => setNextFollowupDate(e.target.value)}
                className="border-input h-10 w-full rounded-lg border px-3 text-sm"
              />
            </div>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setNoteTarget(null)}
                className="h-10 rounded-lg border px-4 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={updateFollowupMutation.isPending}
                className="h-10 rounded-lg bg-[#104D45] px-4 text-sm font-semibold text-white"
              >
                {updateFollowupMutation.isPending ? "Saving..." : "Save Note"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Quick Renew PUC Modal */}
      <Dialog open={Boolean(renewTarget)} onOpenChange={(open) => !open && setRenewTarget(null)}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Quick Renew PUC</DialogTitle>
            <DialogDescription>
              Create a new PUC record for {renewTarget?.customer_name} ({renewTarget?.rc_number})
              and mark this renewal as Renewed.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!renewTarget) return;
              await createPucMutation.mutateAsync({
                centre_id: renewTarget.centre_id,
                customer_name: renewTarget.customer_name,
                customer_phone: renewTarget.customer_phone,
                rc_number: renewTarget.rc_number,
                vehicle_type: renewTarget.vehicle_type,
                bs_norm: renewBsNorm,
                test_fee: Number(renewFee) || 0,
                valid_until: renewValidUntil ? `${renewValidUntil}T23:59:59Z` : undefined,
                status: "Passed",
              });
              await updateFollowupMutation.mutateAsync({
                recordId: renewTarget.id,
                followupStatus: "Renewed",
              });
              setRenewTarget(null);
            }}
            className="space-y-4"
          >
            <div className="rounded-xl bg-[#F9FAFB] p-3 text-xs text-[#374151]">
              <div>
                <strong>Customer:</strong> {renewTarget?.customer_name} (
                {renewTarget?.customer_phone})
              </div>
              <div className="mt-1">
                <strong>Vehicle:</strong> {renewTarget?.rc_number} · {renewTarget?.vehicle_type} (
                {renewTarget?.centre_name})
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">BS Norm</label>
                <select
                  value={renewBsNorm}
                  onChange={(e) => setRenewBsNorm(e.target.value)}
                  className="border-input h-10 w-full rounded-lg border bg-white px-3 text-sm"
                >
                  <option value="BS VI">BS VI</option>
                  <option value="BS IV">BS IV</option>
                  <option value="BS III">BS III</option>
                  <option value="BS II">BS II</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">
                  Test Fee (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  required
                  value={renewFee}
                  onChange={(e) => setRenewFee(e.target.value)}
                  className="border-input h-10 w-full rounded-lg border px-3 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#374151]">Valid Until</label>
              <input
                type="date"
                value={renewValidUntil}
                onChange={(e) => setRenewValidUntil(e.target.value)}
                className="border-input h-10 w-full rounded-lg border px-3 text-sm"
              />
            </div>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setRenewTarget(null)}
                className="h-10 rounded-lg border px-4 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createPucMutation.isPending || updateFollowupMutation.isPending}
                className="h-10 rounded-lg bg-[#104D45] px-4 text-sm font-semibold text-white"
              >
                {createPucMutation.isPending ? "Renewing..." : "Save & Mark Renewed"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
