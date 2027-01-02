"use client";

import {
  Building2,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  Filter,
  MoreHorizontal,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { OwnerHeader } from "@/components/owner/owner-header";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
  useDeletePucRecord,
  useExtractPucOcr,
  useOwnerSettings,
  usePucPhoneLookup,
  usePucRecords,
} from "@/features/owner/hooks/use-owner";
import { resolveServiceRateFee } from "@/features/owner/utils/service-rates";
import type {
  PucLinkedVehicleOption,
  PucRecordResponse,
  PucRecordStatus,
} from "@/features/owner/types/owner.types";
import { formatDate, normalizeRcNumber } from "@/lib/utils";

const DATE_RANGE_OPTIONS = [
  { id: "all", label: "Date range" },
  { id: "today", label: "Today" },
  { id: "last_7_days", label: "Last 7 days" },
  { id: "last_30_days", label: "Last 30 days" },
  { id: "this_month", label: "This month" },
] as const;

const BS_OPTIONS = ["BS VI", "BS IV", "BS III", "BS II"] as const;
const VEHICLE_TYPE_OPTIONS = [
  "Car / LMV",
  "Two Wheeler",
  "Three Wheeler",
  "Light Commercial Vehicle",
  "Heavy Vehicle",
] as const;
const FUEL_TYPE_OPTIONS = ["Petrol", "Diesel", "CNG", "LPG"] as const;

function PucStatusBadge({ status }: { status: PucRecordStatus }) {
  if (status === "Passed") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
        Passed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEE2E2] px-3 py-1 text-xs font-semibold text-[#991B1B]">
      <X className="h-3.5 w-3.5" aria-hidden="true" />
      Failed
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

export function PucRecordsView() {
  const router = useRouter();
  const { data: user, isLoading: isSessionLoading } = useSession();

  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [selectedCentreId, setSelectedCentreId] = React.useState<string>("all");
  const [statusFilter, setStatusFilter] = React.useState<"ALL" | PucRecordStatus>("ALL");
  const [dateRange, setDateRange] = React.useState<string>("all");
  const [page, setPage] = React.useState<number>(1);
  const pageSize = 10;

  // Modals
  const [isNewModalOpen, setIsNewModalOpen] = React.useState(false);
  const [viewingRecord, setViewingRecord] = React.useState<PucRecordResponse | null>(null);
  const [deletingRecord, setDeletingRecord] = React.useState<PucRecordResponse | null>(null);

  // New PUC Entry Form State
  const [customerName, setCustomerName] = React.useState("");
  const [customerPhone, setCustomerPhone] = React.useState("");
  const [rcNumber, setRcNumber] = React.useState("");
  const [bsNorm, setBsNorm] = React.useState<string>("BS VI");
  const [vehicleType, setVehicleType] = React.useState<string>("Car / LMV");
  const [centreId, setCentreId] = React.useState<string>("");
  const [fuelType, setFuelType] = React.useState<string>("Petrol");
  const [testFee, setTestFee] = React.useState<string>("100");
  const [isFeeManuallyEdited, setIsFeeManuallyEdited] = React.useState(false);
  const [status, setStatus] = React.useState<PucRecordStatus>("Passed");
  const [validUntil, setValidUntil] = React.useState<string>("");
  const [certificateNumber, setCertificateNumber] = React.useState<string>("");
  const [notes, setNotes] = React.useState<string>("");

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

  const { data, isLoading, isError, refetch } = usePucRecords({
    search: debouncedSearch,
    centre_id: selectedCentreId,
    status: statusFilter,
    date_range: dateRange,
    page,
    page_size: pageSize,
  });

  const createPucMutation = useCreatePucRecord();
  const deletePucMutation = useDeletePucRecord();
  const extractOcrMutation = useExtractPucOcr();
  const phoneLookup = usePucPhoneLookup(customerPhone);
  const settingsQuery = useOwnerSettings();

  React.useEffect(() => {
    if (isFeeManuallyEdited) return;
    const fee = resolveServiceRateFee({
      settingsData: settingsQuery.data,
      centreId,
      vehicleCategory: vehicleType,
      fuelType,
      bsNorm,
    });
    if (fee !== null) {
      setTestFee(String(fee));
    }
  }, [settingsQuery.data, centreId, vehicleType, fuelType, bsNorm, isFeeManuallyEdited]);
  const [modalEntryMode, setModalEntryMode] = React.useState<"manual" | "upload">("manual");
  const [selectedFileName, setSelectedFileName] = React.useState<string | null>(null);
  const [isDraggingOcr, setIsDraggingOcr] = React.useState(false);

  React.useEffect(() => {
    if (phoneLookup.data?.found && phoneLookup.data.customer_name && !customerName.trim()) {
      setCustomerName(phoneLookup.data.customer_name);
    }
  }, [phoneLookup.data, customerName]);

  const applyVehicleSuggestion = (vehicle: PucLinkedVehicleOption) => {
    if (phoneLookup.data?.customer_name) {
      setCustomerName(phoneLookup.data.customer_name);
    }
    setRcNumber(vehicle.rc_number);
    setBsNorm(vehicle.bs_norm);
    setVehicleType(vehicle.vehicle_type);
    if (vehicle.fuel_type) setFuelType(vehicle.fuel_type);
    if (vehicle.centre_id) setCentreId(vehicle.centre_id);
    if (vehicle.test_fee !== null && vehicle.test_fee !== undefined) {
      setIsFeeManuallyEdited(true);
      setTestFee(String(vehicle.test_fee));
    } else {
      setIsFeeManuallyEdited(false);
    }
    toast.success(`Filled details for ${vehicle.rc_number}`);
  };

  const centres = React.useMemo(() => data?.centres ?? [], [data?.centres]);
  const activeCentre = centres.find((c) => c.id === selectedCentreId);
  const records = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.total_pages ?? 1;

  React.useEffect(() => {
    const firstCentre = centres[0];
    if (!centreId && centres.length === 1 && firstCentre) {
      setCentreId(firstCentre.id);
    } else if (selectedCentreId !== "all") {
      setCentreId(selectedCentreId);
    }
  }, [centres, centreId, selectedCentreId]);

  const handleExportCsv = () => {
    if (records.length === 0) {
      toast.info("No PUC records available to export.");
      return;
    }
    const headers = [
      "RC Number",
      "Name",
      "Phone",
      "Vehicle Type",
      "BS",
      "Fuel Type",
      "Centre",
      "Test Fee",
      "Date",
      "Status",
    ];
    const csvLines = [
      headers.join(","),
      ...records.map((r) =>
        [
          `"${r.rc_number}"`,
          `"${r.customer_name.replace(/"/g, '""')}"`,
          `"${r.customer_phone}"`,
          `"${r.vehicle_type}"`,
          `"${r.bs_norm}"`,
          `"${r.fuel_type ?? ""}"`,
          `"${r.centre_name.replace(/"/g, '""')}"`,
          r.test_fee,
          `"${r.tested_at}"`,
          `"${r.status}"`,
        ].join(",")
      ),
    ];
    const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `puc-records-page-${page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Exported PUC records CSV.");
  };

  const handleCreateRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) {
      toast.error("Please enter customer name.");
      return;
    }
    const cleanPhone = customerPhone.replace(/\D/g, "");
    if (cleanPhone.length < 10) {
      toast.error("Please enter a valid 10-digit phone number.");
      return;
    }
    if (!rcNumber.trim()) {
      toast.error("Please enter RC number.");
      return;
    }
    if (!centreId) {
      toast.error("Please select a centre.");
      return;
    }
    const parsedFee = Number(testFee);
    if (Number.isNaN(parsedFee) || parsedFee < 0) {
      toast.error("Please enter a valid test fee.");
      return;
    }

    await createPucMutation.mutateAsync({
      customer_name: customerName.trim(),
      customer_phone: cleanPhone.startsWith("91") ? `+${cleanPhone}` : `+91${cleanPhone}`,
      rc_number: rcNumber.trim().toUpperCase(),
      bs_norm: bsNorm,
      vehicle_type: vehicleType,
      centre_id: centreId,
      fuel_type: fuelType,
      certificate_number: certificateNumber.trim() || null,
      test_fee: parsedFee,
      status,
      valid_until: validUntil ? new Date(validUntil).toISOString() : null,
      notes: notes.trim() || null,
    });

    setCustomerName("");
    setCustomerPhone("");
    setRcNumber("");
    setCertificateNumber("");
    setNotes("");
    setValidUntil("");
    setIsNewModalOpen(false);
  };

  const handleConfirmDelete = async () => {
    if (!deletingRecord) return;
    await deletePucMutation.mutateAsync(deletingRecord.id);
    setDeletingRecord(null);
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
  const dateRangeLabel = DATE_RANGE_OPTIONS.find((d) => d.id === dateRange)?.label ?? "Date range";

  return (
    <div className="min-h-screen w-full bg-[#F5F7F9] px-4 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto w-full space-y-5">
        <OwnerHeader activeTab="tests" />

        {/* Title & Top Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 sm:gap-4">
          <h1 className="text-xl font-bold tracking-tight text-[#111827] sm:text-2xl lg:text-[28px]">
            PUC Records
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

            <button
              type="button"
              onClick={() => setIsNewModalOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#104D45] px-3.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#0D4039] sm:h-10 sm:gap-2 sm:px-5 sm:text-sm"
            >
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>New PUC Entry</span>
            </button>
          </div>
        </div>

        {/* Search & Filter Toolbar */}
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

          {/* All Centres */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#C6EFA4] bg-[#E5F9D4]/80 px-2.5 text-xs font-medium text-[#111827] transition-colors hover:bg-[#DCF7C5] sm:h-10 sm:flex-none sm:gap-2 sm:px-4 sm:text-sm"
              >
                <Building2 className="h-3.5 w-3.5 shrink-0 text-[#104D45] sm:h-4 sm:w-4" />
                <span className="truncate">{activeCentre ? activeCentre.name : "All Centres"}</span>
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
                  {c.name} ({c.code})
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* All Status */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#111827] transition-colors hover:bg-[#F9FAFB] sm:h-10 sm:flex-none sm:gap-2 sm:px-4 sm:text-sm"
              >
                <span className="truncate">
                  {statusFilter === "ALL" ? "All Status" : statusFilter}
                </span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B7280] sm:h-4 sm:w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => {
                  setStatusFilter("ALL");
                  setPage(1);
                }}
              >
                All Status
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setStatusFilter("Passed");
                  setPage(1);
                }}
              >
                Passed
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setStatusFilter("Failed");
                  setPage(1);
                }}
              >
                Failed
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Date Range */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#111827] transition-colors hover:bg-[#F9FAFB] sm:h-10 sm:flex-none sm:gap-2 sm:px-4 sm:text-sm"
              >
                <Calendar className="h-3.5 w-3.5 shrink-0 text-[#4B5563] sm:h-4 sm:w-4" />
                <span className="truncate">{dateRangeLabel}</span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B7280] sm:h-4 sm:w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {DATE_RANGE_OPTIONS.map((opt) => (
                <DropdownMenuItem
                  key={opt.id}
                  onClick={() => {
                    setDateRange(opt.id);
                    setPage(1);
                  }}
                >
                  {opt.id === "all" ? "All dates" : opt.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Reset / Filter Pill */}
          <button
            type="button"
            onClick={() => {
              if (
                searchInput ||
                selectedCentreId !== "all" ||
                statusFilter !== "ALL" ||
                dateRange !== "all"
              ) {
                setSearchInput("");
                setDebouncedSearch("");
                setSelectedCentreId("all");
                setStatusFilter("ALL");
                setDateRange("all");
                setPage(1);
                toast.info("Cleared all filters.");
              } else {
                void refetch();
              }
            }}
            className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#104D45] px-3 text-xs font-medium text-white transition-colors hover:bg-[#0D4039] sm:h-10 sm:flex-none sm:gap-2 sm:px-4 sm:text-sm"
          >
            <Filter className="h-3.5 w-3.5 shrink-0 text-[#9EE647] sm:h-4 sm:w-4" />
            <span>
              {searchInput ||
              selectedCentreId !== "all" ||
              statusFilter !== "ALL" ||
              dateRange !== "all"
                ? "Clear Filter"
                : "Filter"}
            </span>
          </button>
        </div>

        {/* Records Table Card */}
        <div className="rounded-2xl border border-[#E5E7EB]/80 bg-white p-3.5 shadow-xs sm:rounded-3xl sm:p-6">
          {isError ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-[#991B1B]">Unable to load PUC test records.</p>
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
                <table className="w-full min-w-[720px] text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="rounded-xl bg-[#F3F4F6]/80 text-xs font-semibold text-[#374151]">
                      <th className="rounded-l-xl px-4 py-3">RC Number</th>
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">Vehicle Type</th>
                      <th className="px-4 py-3">BS</th>
                      <th className="px-4 py-3">Centre</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="rounded-r-xl px-4 py-3 text-right">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F4F6]">
                    {isLoading ? (
                      <tr>
                        <td colSpan={8} className="py-8">
                          <Skeleton className="h-12 w-full rounded-xl" />
                        </td>
                      </tr>
                    ) : records.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-sm text-[#6B7280]">
                          No PUC records found. Click &ldquo;+ New PUC Entry&rdquo; to add a test
                          record.
                        </td>
                      </tr>
                    ) : (
                      records.map((rec) => (
                        <tr key={rec.id} className="transition-colors hover:bg-[#F9FAFB]">
                          <td className="px-4 py-3.5 font-semibold text-[#111827]">
                            {rec.rc_number}
                          </td>
                          <td className="px-4 py-3.5 text-[#111827]">{rec.customer_name}</td>
                          <td className="px-4 py-3.5 text-[#4B5563]">{rec.vehicle_type}</td>
                          <td className="px-4 py-3.5 text-[#4B5563]">{rec.bs_norm}</td>
                          <td className="px-4 py-3.5 text-[#4B5563]">{rec.centre_name}</td>
                          <td className="px-4 py-3.5 text-[#4B5563]">
                            {formatDate(rec.tested_at)}
                          </td>
                          <td className="px-4 py-3.5">
                            <PucStatusBadge status={rec.status} />
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <button
                                  type="button"
                                  aria-label={`Actions for ${rec.rc_number}`}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#4B5563] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827]"
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => setViewingRecord(rec)}>
                                  <Eye className="mr-2 h-4 w-4" />
                                  <span>View details</span>
                                </DropdownMenuItem>
                                {user.desk_role === "Owner" || !user.desk_role ? (
                                  <DropdownMenuItem
                                    onClick={() => setDeletingRecord(rec)}
                                    className="text-red-600 focus:text-red-600"
                                  >
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    <span>Delete record</span>
                                  </DropdownMenuItem>
                                ) : null}
                              </DropdownMenuContent>
                            </DropdownMenu>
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

      {/* New PUC Entry Modal */}
      <Dialog open={isNewModalOpen} onOpenChange={setIsNewModalOpen}>
        <DialogContent className="sm:max-w-[540px]">
          <DialogHeader>
            <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
              <div>
                <DialogTitle>New PUC Entry</DialogTitle>
                <DialogDescription>
                  Record a pollution under control test for one of your centres.
                </DialogDescription>
              </div>
              <div className="inline-flex items-center gap-1 rounded-full bg-[#F3F4F6] p-1">
                <button
                  type="button"
                  onClick={() => setModalEntryMode("manual")}
                  className={
                    modalEntryMode === "manual"
                      ? "rounded-full bg-[#104D45] px-3 py-1 text-xs font-semibold text-white"
                      : "rounded-full px-3 py-1 text-xs font-medium text-[#4B5563]"
                  }
                >
                  Manual Entry
                </button>
                <button
                  type="button"
                  onClick={() => setModalEntryMode("upload")}
                  className={
                    modalEntryMode === "upload"
                      ? "inline-flex items-center gap-1 rounded-full bg-[#104D45] px-3 py-1 text-xs font-semibold text-white"
                      : "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-[#4B5563]"
                  }
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload Certificate</span>
                </button>
              </div>
            </div>
          </DialogHeader>

          {modalEntryMode === "upload" ? (
            <div className="space-y-4">
              {(() => {
                const handleOcrFile = async (file: File) => {
                  setSelectedFileName(file.name);
                  try {
                    const extracted = await extractOcrMutation.mutateAsync(file);
                    if (extracted.customer_name) setCustomerName(extracted.customer_name);
                    if (extracted.customer_phone) setCustomerPhone(extracted.customer_phone);
                    if (extracted.rc_number) setRcNumber(extracted.rc_number);
                    if (extracted.bs_norm) setBsNorm(extracted.bs_norm);
                    if (extracted.vehicle_type) setVehicleType(extracted.vehicle_type);
                    if (extracted.fuel_type) setFuelType(extracted.fuel_type);
                    if (extracted.certificate_number) {
                      setCertificateNumber(extracted.certificate_number);
                    }
                    if (extracted.test_fee !== null && extracted.test_fee !== undefined) {
                      setIsFeeManuallyEdited(true);
                      setTestFee(String(extracted.test_fee));
                    } else {
                      setIsFeeManuallyEdited(false);
                    }
                    if (extracted.valid_until) setValidUntil(extracted.valid_until);
                    if (extracted.status) setStatus(extracted.status);
                    setModalEntryMode("manual");
                    toast.success("Certificate scanned! Review fields and save.");
                  } catch {
                    // Error toast handled by useExtractPucOcr
                  }
                };

                return (
                  <label
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (!extractOcrMutation.isPending) setIsDraggingOcr(true);
                    }}
                    onDragLeave={() => setIsDraggingOcr(false)}
                    onDrop={(e) => {
                      e.preventDefault();
                      setIsDraggingOcr(false);
                      if (extractOcrMutation.isPending) return;
                      const file = e.dataTransfer.files?.[0];
                      if (file) void handleOcrFile(file);
                    }}
                    className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-8 text-center transition-colors ${
                      isDraggingOcr
                        ? "border-[#104D45] bg-[#EAF9D6]/40"
                        : "border-[#D1D5DB] bg-[#F9FAFB] hover:border-[#104D45]"
                    }`}
                  >
                    <Upload className="mb-2 h-7 w-7 text-[#104D45]" />
                    <span className="text-sm font-semibold text-[#111827]">
                      {extractOcrMutation.isPending
                        ? "Scanning certificate with local OCR..."
                        : selectedFileName
                          ? selectedFileName
                          : "Drag & drop or choose PUC certificate image or PDF"}
                    </span>
                    <span className="mt-1 text-xs text-[#6B7280]">
                      {extractOcrMutation.isPending
                        ? "Extracting RC number, BS norm, vehicle type and validity"
                        : "Local OCR will automatically populate the entry fields"}
                    </span>
                    <input
                      type="file"
                      accept="image/*,.pdf"
                      disabled={extractOcrMutation.isPending}
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleOcrFile(file);
                      }}
                    />
                  </label>
                );
              })()}
              <DialogFooter>
                <button
                  type="button"
                  onClick={() => setModalEntryMode("manual")}
                  className="h-10 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white hover:bg-[#0D4039]"
                >
                  Continue to Manual Entry
                </button>
              </DialogFooter>
            </div>
          ) : (
            <form onSubmit={handleCreateRecord} className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="modal-puc-name"
                    className="mb-1 block text-xs font-medium text-[#374151]"
                  >
                    Name
                  </label>
                  <input
                    id="modal-puc-name"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter name"
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="modal-puc-phone"
                    className="mb-1 block text-xs font-medium text-[#374151]"
                  >
                    Phone
                  </label>
                  <div className="flex h-10 items-center rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 focus-within:border-[#104D45] focus-within:bg-white">
                    <span className="mr-2 text-sm font-medium text-[#6B7280]">+91</span>
                    <input
                      id="modal-puc-phone"
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="Enter phone"
                      className="w-full bg-transparent text-sm text-[#111827] outline-none"
                    />
                  </div>
                </div>

                {phoneLookup.data?.found && phoneLookup.data.vehicles.length > 0 ? (
                  <div className="rounded-2xl border border-[#C6EFA4] bg-[#E5F9D4]/65 px-3 py-2.5 sm:col-span-2">
                    <div className="mb-1.5 text-[11px] font-semibold text-[#166534]">
                      Linked vehicles for {phoneLookup.data.customer_name ?? "customer"} (click to
                      fill):
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {phoneLookup.data.vehicles.map((v) => (
                        <button
                          key={v.rc_number}
                          type="button"
                          onClick={() => applyVehicleSuggestion(v)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#104D45]/25 bg-white px-3 py-1 text-xs font-semibold text-[#104D45] shadow-2xs transition-colors hover:bg-[#104D45] hover:text-white"
                        >
                          <span>{v.rc_number}</span>
                          <span className="opacity-75">• {v.vehicle_type}</span>
                          <span className="opacity-75">• {v.bs_norm}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div>
                  <label
                    htmlFor="modal-puc-rc"
                    className="mb-1 block text-xs font-medium text-[#374151]"
                  >
                    RC Number
                  </label>
                  <input
                    id="modal-puc-rc"
                    type="text"
                    value={rcNumber}
                    onChange={(e) => setRcNumber(normalizeRcNumber(e.target.value))}
                    placeholder="KL07AB1234"
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] uppercase outline-none focus:border-[#104D45] focus:bg-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="modal-puc-bs"
                    className="mb-1 block text-xs font-medium text-[#374151]"
                  >
                    BS
                  </label>
                  <select
                    id="modal-puc-bs"
                    value={bsNorm}
                    onChange={(e) => setBsNorm(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                  >
                    {BS_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="modal-puc-vehicle"
                    className="mb-1 block text-xs font-medium text-[#374151]"
                  >
                    Vehicle Type
                  </label>
                  <select
                    id="modal-puc-vehicle"
                    value={vehicleType}
                    onChange={(e) => {
                      setIsFeeManuallyEdited(false);
                      setVehicleType(e.target.value);
                    }}
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                  >
                    {VEHICLE_TYPE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="modal-puc-centre"
                    className="mb-1 block text-xs font-medium text-[#374151]"
                  >
                    Centre
                  </label>
                  <select
                    id="modal-puc-centre"
                    value={centreId}
                    onChange={(e) => setCentreId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                  >
                    <option value="">Select centre</option>
                    {centres.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="modal-puc-fuel"
                    className="mb-1 block text-xs font-medium text-[#374151]"
                  >
                    Fuel Type
                  </label>
                  <select
                    id="modal-puc-fuel"
                    value={fuelType}
                    onChange={(e) => {
                      setIsFeeManuallyEdited(false);
                      setFuelType(e.target.value);
                    }}
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                  >
                    {FUEL_TYPE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="modal-puc-fee"
                    className="mb-1 block text-xs font-medium text-[#374151]"
                  >
                    Test Fee (₹)
                  </label>
                  <input
                    id="modal-puc-fee"
                    type="number"
                    min="0"
                    step="1"
                    value={testFee}
                    onChange={(e) => {
                      setIsFeeManuallyEdited(true);
                      setTestFee(e.target.value);
                    }}
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="modal-puc-status"
                    className="mb-1 block text-xs font-medium text-[#374151]"
                  >
                    Status
                  </label>
                  <select
                    id="modal-puc-status"
                    value={status}
                    onChange={(e) => setStatus(e.target.value as PucRecordStatus)}
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                  >
                    <option value="Passed">Passed</option>
                    <option value="Failed">Failed</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="modal-puc-valid"
                    className="mb-1 block text-xs font-medium text-[#374151]"
                  >
                    Valid Until
                  </label>
                  <input
                    id="modal-puc-valid"
                    type="date"
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="modal-puc-cert"
                    className="mb-1 block text-xs font-medium text-[#374151]"
                  >
                    Certificate No.
                  </label>
                  <input
                    id="modal-puc-cert"
                    type="text"
                    value={certificateNumber}
                    onChange={(e) => setCertificateNumber(e.target.value)}
                    placeholder="Optional"
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="modal-puc-notes"
                    className="mb-1 block text-xs font-medium text-[#374151]"
                  >
                    Notes
                  </label>
                  <input
                    id="modal-puc-notes"
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Optional remarks"
                    className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                  />
                </div>
              </div>

              <DialogFooter>
                <button
                  type="button"
                  onClick={() => setIsNewModalOpen(false)}
                  className="h-10 rounded-full border border-[#E5E7EB] px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createPucMutation.isPending}
                  className="h-10 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white hover:bg-[#0D4039] disabled:opacity-60"
                >
                  {createPucMutation.isPending ? "Saving..." : "Save PUC Record"}
                </button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* View Details Dialog */}
      <Dialog
        open={Boolean(viewingRecord)}
        onOpenChange={(open) => !open && setViewingRecord(null)}
      >
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>{viewingRecord?.rc_number}</DialogTitle>
            <DialogDescription>PUC Test Record Details</DialogDescription>
          </DialogHeader>
          {viewingRecord ? (
            <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <div className="text-xs text-[#6B7280]">Customer Name</div>
                <div className="font-medium text-[#111827]">{viewingRecord.customer_name}</div>
              </div>
              <div>
                <div className="text-xs text-[#6B7280]">Phone</div>
                <div className="font-medium text-[#111827]">{viewingRecord.customer_phone}</div>
              </div>
              <div>
                <div className="text-xs text-[#6B7280]">Vehicle Type</div>
                <div className="font-medium text-[#111827]">{viewingRecord.vehicle_type}</div>
              </div>
              <div>
                <div className="text-xs text-[#6B7280]">BS Norm</div>
                <div className="font-medium text-[#111827]">{viewingRecord.bs_norm}</div>
              </div>
              <div>
                <div className="text-xs text-[#6B7280]">Fuel Type</div>
                <div className="font-medium text-[#111827]">{viewingRecord.fuel_type ?? "—"}</div>
              </div>
              <div>
                <div className="text-xs text-[#6B7280]">Test Fee</div>
                <div className="font-medium text-[#111827]">
                  ₹{viewingRecord.test_fee.toLocaleString("en-IN")}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#6B7280]">Payment Mode</div>
                <div className="font-medium text-[#111827]">
                  {viewingRecord.payment_mode ?? "Cash"}
                  {viewingRecord.payment_mode === "Split" ? (
                    <span className="mt-0.5 block text-xs font-normal text-[#4B5563]">
                      Cash: ₹{(viewingRecord.cash_amount ?? 0).toLocaleString("en-IN")} &bull; Online: ₹
                      {(viewingRecord.online_amount ?? 0).toLocaleString("en-IN")}
                    </span>
                  ) : null}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#6B7280]">Status</div>
                <div className="mt-0.5">
                  <PucStatusBadge status={viewingRecord.status} />
                </div>
              </div>
              <div>
                <div className="text-xs text-[#6B7280]">Tested Date</div>
                <div className="font-medium text-[#111827]">
                  {formatDate(viewingRecord.tested_at)}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#6B7280]">Valid Until</div>
                <div className="font-medium text-[#111827]">
                  {viewingRecord.valid_until ? formatDate(viewingRecord.valid_until) : "—"}
                </div>
              </div>
              <div className="col-span-2">
                <div className="text-xs text-[#6B7280]">Certificate Number</div>
                <div className="font-medium text-[#111827]">
                  {viewingRecord.certificate_number ?? "—"}
                </div>
              </div>
              <div className={user?.desk_role === "Owner" ? "" : "col-span-2"}>
                <div className="text-xs text-[#6B7280]">Centre</div>
                <div className="font-medium text-[#111827]">{viewingRecord.centre_name}</div>
              </div>
              {user?.desk_role === "Owner" ? (
                <div>
                  <div className="text-xs text-[#6B7280]">Entered By</div>
                  <div className="font-medium text-[#111827]">
                    {viewingRecord.created_by_name ?? "—"}
                  </div>
                </div>
              ) : null}
              {viewingRecord.notes ? (
                <div className="col-span-2">
                  <div className="text-xs text-[#6B7280]">Notes</div>
                  <div className="font-medium text-[#111827]">{viewingRecord.notes}</div>
                </div>
              ) : null}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        open={Boolean(deletingRecord)}
        onOpenChange={(open) => !open && setDeletingRecord(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete PUC Record</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete the PUC record for{" "}
              <span className="font-semibold text-[#111827]">{deletingRecord?.rc_number}</span>?
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void handleConfirmDelete()}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
