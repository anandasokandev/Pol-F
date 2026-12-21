"use client";

import {
  Building2,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Filter,
  MessageCircle,
  Phone,
  Search,
} from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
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
import { useOwnerRenewals, useUpdateRenewalFollowup } from "@/features/owner/hooks/use-owner";
import type { RenewalBucket, RenewalFollowupStatus } from "@/features/owner/types/owner.types";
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
        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <h1 className="text-[28px] font-bold tracking-tight text-[#111827]">PUC Renewals</h1>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#111827] shadow-2xs transition-colors hover:bg-[#F9FAFB]"
            >
              <Download className="h-4 w-4 text-[#4B5563]" />
              <span>Export</span>
            </button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-[#C6EFA4] bg-[#E5F9D4]/80 px-4 text-sm font-medium text-[#111827] hover:bg-[#DCF7C5]"
                >
                  <Building2 className="h-4 w-4 text-[#104D45]" />
                  <span>{activeCentre ? activeCentre.name : "All Centres"}</span>
                  <ChevronDown className="h-4 w-4 text-[#4B5563]" />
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
        <div className="flex flex-wrap items-center gap-2.5">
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
                    ? "inline-flex items-center gap-2 rounded-full bg-[#104D45] px-4 py-2 text-sm font-semibold text-white shadow-2xs"
                    : "inline-flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 py-2 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
                }
              >
                <span>{tab.label}</span>
                <span
                  className={
                    isActive
                      ? "rounded-full bg-[#9EE647] px-2 py-0.5 text-xs font-bold text-[#111827]"
                      : "rounded-full bg-[#F3F4F6] px-2 py-0.5 text-xs font-bold text-[#374151]"
                  }
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search & Filter Row */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[240px] flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search RC number, name or phone"
              className="h-10 w-full rounded-full border border-[#E5E7EB] bg-white pr-4 pl-10 text-sm text-[#111827] shadow-2xs outline-none focus:border-[#104D45]"
            />
          </div>

          {/* Vehicle Type */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#111827] shadow-2xs hover:bg-[#F9FAFB]"
              >
                <span>{vehicleType === "ALL" ? "Vehicle Type" : vehicleType}</span>
                <ChevronDown className="h-4 w-4 text-[#6B7280]" />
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
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#111827] shadow-2xs hover:bg-[#F9FAFB]"
              >
                <span>{followupFilter === "ALL" ? "Follow-up Status" : followupFilter}</span>
                <ChevronDown className="h-4 w-4 text-[#6B7280]" />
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
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#111827] shadow-2xs hover:bg-[#F9FAFB]"
              >
                <Calendar className="h-4 w-4 text-[#4B5563]" />
                <span>Date range</span>
                <ChevronDown className="h-4 w-4 text-[#6B7280]" />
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
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#104D45] px-4 text-sm font-medium text-white shadow-2xs transition-colors hover:bg-[#0D4039]"
          >
            <Filter className="h-4 w-4 text-[#9EE647]" />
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
        <div className="rounded-3xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs">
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
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center justify-end gap-2">
                              <a
                                href={`https://wa.me/${rec.customer_phone.replace(/\D/g, "")}`}
                                target="_blank"
                                rel="noreferrer"
                                aria-label={`WhatsApp ${rec.customer_name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E5F9D4] text-[#166534] transition-colors hover:bg-[#DCF7C5]"
                              >
                                <MessageCircle className="h-4 w-4" />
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
    </div>
  );
}
