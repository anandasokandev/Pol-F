"use client";

import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  Filter,
  TrendingUp,
  Upload,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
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

import { OwnerHeader } from "@/components/owner/owner-header";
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
  useExtractPucOcr,
  useOwnerOverview,
  useOwnerSettings,
  usePucPhoneLookup,
} from "@/features/owner/hooks/use-owner";
import { resolveServiceRateFee } from "@/features/owner/utils/service-rates";
import type { PucLinkedVehicleOption, PucRecordStatus } from "@/features/owner/types/owner.types";
import { formatDate, normalizeRcNumber } from "@/lib/utils";

const PERIOD_OPTIONS = [
  { id: "today", label: "Today" },
  { id: "this_week", label: "This week" },
  { id: "this_month", label: "This month" },
  { id: "previous_month", label: "Previous month" },
  { id: "this_year", label: "This year" },
  { id: "all_time", label: "All time" },
  { id: "custom", label: "Custom date" },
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

export function OwnerOverview() {
  const router = useRouter();
  const { data: user, isLoading: isSessionLoading } = useSession();
  const isStaff = user?.desk_role === "Operator";

  const [selectedCentreId, setSelectedCentreId] = React.useState<string>("all");
  const [period, setPeriod] = React.useState<string>("this_month");
  const todayIso = React.useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [dateFrom, setDateFrom] = React.useState<string>(todayIso);
  const [dateTo, setDateTo] = React.useState<string>(todayIso);
  const [entryMode, setEntryMode] = React.useState<"manual" | "upload">("manual");
  const [showExtraFields, setShowExtraFields] = React.useState<boolean>(false);
  const [showAllRecords, setShowAllRecords] = React.useState<boolean>(false);
  const [statusFilter, setStatusFilter] = React.useState<"ALL" | PucRecordStatus>("ALL");

  // PUC Entry Form State
  const [customerName, setCustomerName] = React.useState("");
  const [customerPhone, setCustomerPhone] = React.useState("");
  const [rcNumber, setRcNumber] = React.useState("");
  const [bsNorm, setBsNorm] = React.useState<string>("BS VI");
  const [vehicleType, setVehicleType] = React.useState<string>("Car / LMV");
  const [centreId, setCentreId] = React.useState<string>("");
  const [fuelType, setFuelType] = React.useState<string>("Petrol");
  const [testFee, setTestFee] = React.useState<string>("100");
  const [isFeeManuallyEdited, setIsFeeManuallyEdited] = React.useState(false);
  const [paymentMode, setPaymentMode] = React.useState<"Cash" | "UPI" | "Card" | "Split">("Cash");
  const [cashAmount, setCashAmount] = React.useState<string>("");
  const [onlineAmount, setOnlineAmount] = React.useState<string>("");
  const [status, setStatus] = React.useState<PucRecordStatus>("Passed");
  const [validUntil, setValidUntil] = React.useState<string>("");
  const [certificateNumber, setCertificateNumber] = React.useState<string>("");
  const [notes, setNotes] = React.useState<string>("");
  const [selectedFileName, setSelectedFileName] = React.useState<string | null>(null);
  const [isDraggingOcr, setIsDraggingOcr] = React.useState(false);

  React.useEffect(() => {
    if (!isSessionLoading && user?.is_superadmin) {
      router.replace("/superadmin");
    } else if (!isSessionLoading && !user) {
      router.replace("/login");
    }
  }, [isSessionLoading, user, router]);

  const {
    data: overview,
    isLoading,
    isError,
    refetch,
  } = useOwnerOverview(
    selectedCentreId,
    period,
    period === "custom" ? dateFrom : undefined,
    period === "custom" ? dateTo : undefined
  );
  const createPucMutation = useCreatePucRecord();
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

  const centres = React.useMemo(() => overview?.centres ?? [], [overview?.centres]);
  const activeCentre = centres.find((c) => c.id === selectedCentreId);

  React.useEffect(() => {
    const firstCentre = centres[0];
    if (!centreId && centres.length === 1 && firstCentre) {
      setCentreId(firstCentre.id);
    } else if (selectedCentreId !== "all") {
      setCentreId(selectedCentreId);
    }
  }, [centres, centreId, selectedCentreId]);

  const filteredRecords = React.useMemo(() => {
    const rows = overview?.recent_records ?? [];
    const byStatus = statusFilter === "ALL" ? rows : rows.filter((r) => r.status === statusFilter);
    return showAllRecords ? byStatus : byStatus.slice(0, 6);
  }, [overview?.recent_records, statusFilter, showAllRecords]);

  const handleExportCsv = () => {
    const rows = overview?.recent_records ?? [];
    if (rows.length === 0) {
      toast.info("No PUC records available to export.");
      return;
    }
    const headers = [
      "RC Number",
      "Customer Name",
      "Phone",
      "Vehicle Type",
      "BS Norm",
      "Fuel Type",
      "Centre",
      "Test Fee",
      "Status",
      "Tested At",
    ];
    const csvLines = [
      headers.join(","),
      ...rows.map((r) =>
        [
          `"${r.rc_number}"`,
          `"${r.customer_name.replace(/"/g, '""')}"`,
          `"${r.customer_phone}"`,
          `"${r.vehicle_type}"`,
          `"${r.bs_norm}"`,
          `"${r.fuel_type ?? ""}"`,
          `"${r.centre_name.replace(/"/g, '""')}"`,
          r.test_fee,
          `"${r.status}"`,
          `"${r.tested_at}"`,
        ].join(",")
      ),
    ];
    const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `puc-records-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Exported PUC records CSV.");
  };

  const handleSubmitPuc = async (e: React.FormEvent) => {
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

    let resolvedCash = parsedFee;
    let resolvedOnline = 0;
    if (paymentMode === "UPI" || paymentMode === "Card") {
      resolvedCash = 0;
      resolvedOnline = parsedFee;
    } else if (paymentMode === "Split") {
      resolvedCash = Number(cashAmount || 0);
      resolvedOnline = Number(onlineAmount || 0);
      if (
        Number.isNaN(resolvedCash) ||
        Number.isNaN(resolvedOnline) ||
        resolvedCash < 0 ||
        resolvedOnline < 0
      ) {
        toast.error("Please enter valid Cash and Online amounts.");
        return;
      }
      if (Math.abs(resolvedCash + resolvedOnline - parsedFee) > 0.01) {
        toast.error(`Cash (₹${resolvedCash}) + Online (₹${resolvedOnline}) must equal Test Fee (₹${parsedFee}).`);
        return;
      }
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
      payment_mode: paymentMode,
      cash_amount: resolvedCash,
      online_amount: resolvedOnline,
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
    setPaymentMode("Cash");
    setCashAmount("");
    setOnlineAmount("");
  };

  if (isSessionLoading || !user || user.is_superadmin) {
    return (
      <div className="min-h-screen w-full bg-[#F5F7F9] px-4 py-6 sm:px-6 lg:px-8">
        <div className="w-full space-y-6">
          <Skeleton className="h-12 w-full rounded-full" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Skeleton className="h-36 rounded-3xl" />
            <Skeleton className="h-36 rounded-3xl" />
            <Skeleton className="h-36 rounded-3xl" />
            <Skeleton className="h-36 rounded-3xl" />
          </div>
        </div>
      </div>
    );
  }

  const periodLabel = PERIOD_OPTIONS.find((p) => p.id === period)?.label ?? "This month";

  return (
    <div className="min-h-screen w-full bg-[#F5F7F9] px-4 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto w-full space-y-6">
        <OwnerHeader activeTab="dashboard" />

        {/* Page Title & Action Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <h1 className="text-[28px] font-bold tracking-tight text-[#111827]">Centre Overview</h1>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Centre Selector Pill */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex items-center gap-3 rounded-2xl border border-[#C6EFA4] bg-[#E5F9D4]/80 px-4 py-2 text-left transition-colors hover:bg-[#DCF7C5]"
                >
                  <Building2 className="h-4 w-4 text-[#104D45]" aria-hidden="true" />
                  <div className="leading-tight">
                    <div className="text-xs font-semibold text-[#111827]">
                      {activeCentre ? activeCentre.name : "All Centres"}
                    </div>
                    <div className="text-[11px] font-medium text-[#374151]">
                      {centres.length} {centres.length === 1 ? "centre" : "centres"}
                    </div>
                  </div>
                  <ChevronDown className="h-4 w-4 text-[#374151]" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem onClick={() => setSelectedCentreId("all")}>
                  All Centres ({centres.length})
                </DropdownMenuItem>
                {centres.map((c) => (
                  <DropdownMenuItem key={c.id} onClick={() => setSelectedCentreId(c.id)}>
                    {c.name} ({c.code})
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Period Selector */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#111827] shadow-2xs transition-colors hover:bg-[#F9FAFB]"
                >
                  <span>{periodLabel}</span>
                  <ChevronDown className="h-4 w-4 text-[#6B7280]" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {PERIOD_OPTIONS.map((opt) => (
                  <DropdownMenuItem key={opt.id} onClick={() => setPeriod(opt.id)}>
                    {opt.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {period === "custom" ? (
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  aria-label="From date"
                  value={dateFrom}
                  max={dateTo || undefined}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="h-10 rounded-full border border-[#E5E7EB] bg-white px-3.5 text-xs font-medium text-[#111827] shadow-2xs"
                />
                <span className="text-xs text-[#6B7280]">to</span>
                <input
                  type="date"
                  aria-label="To date"
                  value={dateTo}
                  min={dateFrom || undefined}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="h-10 rounded-full border border-[#E5E7EB] bg-white px-3.5 text-xs font-medium text-[#111827] shadow-2xs"
                />
              </div>
            ) : null}

            {/* Export (hidden for Operator/staff) */}
            {!isStaff ? (
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#111827] shadow-2xs transition-colors hover:bg-[#F9FAFB]"
              >
                <Download className="h-4 w-4 text-[#4B5563]" />
                <span>Export</span>
              </button>
            ) : null}

            {/* Status Filter */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-[#104D45] px-4 text-sm font-medium text-white shadow-2xs transition-colors hover:bg-[#0D4039]"
                >
                  <Filter className="h-4 w-4 text-[#9EE647]" />
                  <span>{statusFilter === "ALL" ? "Filter" : statusFilter}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setStatusFilter("ALL")}>
                  All Statuses
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setStatusFilter("Passed")}>
                  Passed
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => setStatusFilter("Failed")}>
                  Failed
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {isError ? (
          <div className="rounded-3xl border border-[#FEE2E2] bg-white p-6 text-center">
            <p className="text-sm font-medium text-[#991B1B]">
              Unable to load centre overview right now.
            </p>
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
            {/* 4 KPI Cards (hidden for Operator/staff) */}
            {!isStaff ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {/* Tests Card (Lime Gradient) */}
              <div className="relative flex flex-col justify-between rounded-3xl bg-gradient-to-br from-[#B8F46A] via-[#A1E84A] to-[#87D62D] p-5 text-[#111827] shadow-xs">
                <div className="flex items-start justify-between">
                  <span className="text-sm font-medium text-[#111827]">Tests</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/85 text-[#111827]">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
                <div className="my-3 text-[34px] font-bold tracking-tight">
                  {isLoading ? "—" : (overview?.tests_count ?? 0).toLocaleString("en-IN")}
                </div>
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-xs font-semibold text-[#166534]">
                    <Check className="h-3.5 w-3.5" />
                    {isLoading ? "0%" : `${overview?.pass_rate_pct ?? 0}%`} passed
                  </span>
                </div>
              </div>

              {/* Collections Card */}
              <div className="flex flex-col justify-between rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs">
                <div className="flex items-start justify-between">
                  <span className="text-sm font-medium text-[#374151]">Collections</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F4F6] text-[#111827]">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
                <div className="my-3 text-[34px] font-bold tracking-tight text-[#111827]">
                  {isLoading
                    ? "—"
                    : `₹${(overview?.collections_total ?? 0).toLocaleString("en-IN")}`}
                </div>
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
                    <TrendingUp className="h-3.5 w-3.5" />
                    Total collected
                  </span>
                </div>
              </div>

              {/* Renewals Card */}
              <div className="flex flex-col justify-between rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs">
                <div className="flex items-start justify-between">
                  <span className="text-sm font-medium text-[#374151]">Renewals</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F4F6] text-[#111827]">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
                <div className="my-3 text-[34px] font-bold tracking-tight text-[#111827]">
                  {isLoading ? "—" : (overview?.renewals_due_count ?? 0).toLocaleString("en-IN")}
                </div>
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
                    <Calendar className="h-3.5 w-3.5" />
                    Due in 30 days
                  </span>
                </div>
              </div>

              {/* Surplus Card */}
              <div className="flex flex-col justify-between rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs">
                <div className="flex items-start justify-between">
                  <span className="text-sm font-medium text-[#374151]">Surplus</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F4F6] text-[#111827]">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>
                <div className="my-3 text-[34px] font-bold tracking-tight text-[#111827]">
                  {isLoading ? "—" : `₹${(overview?.surplus_total ?? 0).toLocaleString("en-IN")}`}
                </div>
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
                    After expenses
                  </span>
                </div>
              </div>
            </div>
            ) : null}

            {/* Middle Row: Chart + PUC Entry */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Test Activity & Revenue Chart (hidden for Operator/staff) */}
              {!isStaff ? (
                <div className="flex flex-col justify-between rounded-3xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs lg:col-span-7">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-bold text-[#111827]">Test Activity &amp; Revenue</h2>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] px-3.5 py-1.5 text-xs font-medium text-[#374151]">
                    Monthly
                    <ChevronDown className="h-3.5 w-3.5 text-[#6B7280]" />
                  </span>
                </div>

                <div className="h-[260px] w-full">
                  {isLoading ? (
                    <Skeleton className="h-full w-full rounded-2xl" />
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart
                        data={overview?.activity_series ?? []}
                        margin={{ top: 10, right: 10, left: -12, bottom: 0 }}
                      >
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                        <XAxis
                          dataKey="month"
                          axisLine={false}
                          tickLine={false}
                          tick={{ fill: "#6B7280", fontSize: 12 }}
                        />
                        <YAxis
                          yAxisId="left"
                          axisLine={false}
                          tickLine={false}
                          allowDecimals={false}
                          tick={{ fill: "#6B7280", fontSize: 12 }}
                        />
                        <YAxis
                          yAxisId="right"
                          orientation="right"
                          axisLine={false}
                          tickLine={false}
                          tickFormatter={(val: number) =>
                            val >= 1000 ? `₹${Math.round(val / 1000)}k` : `₹${val}`
                          }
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
                          yAxisId="left"
                          dataKey="tests"
                          name="Tests"
                          fill="#9EE647"
                          radius={[8, 8, 0, 0]}
                          maxBarSize={44}
                        />
                        <Line
                          yAxisId="right"
                          type="monotone"
                          dataKey="revenue"
                          name="Revenue (₹)"
                          stroke="#104D45"
                          strokeWidth={2.5}
                          dot={{ r: 4, fill: "#FFFFFF", stroke: "#104D45", strokeWidth: 2 }}
                          activeDot={{ r: 6 }}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  )}
                </div>

                <div className="mt-4 flex items-center justify-center gap-6 text-xs font-medium text-[#4B5563]">
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-5 rounded-sm bg-[#9EE647]" />
                    Tests
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full border-2 border-[#104D45] bg-white" />
                    Revenue
                  </span>
                </div>
              </div>
              ) : null}

              {/* PUC Entry Card */}
              <div
                className={
                  isStaff
                    ? "rounded-3xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs lg:col-span-12"
                    : "rounded-3xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs lg:col-span-5"
                }
              >
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-bold text-[#111827]">PUC Entry</h2>

                  <div className="inline-flex items-center gap-1 rounded-full bg-[#F3F4F6] p-1">
                    <button
                      type="button"
                      onClick={() => setEntryMode("manual")}
                      className={
                        entryMode === "manual"
                          ? "rounded-full bg-[#104D45] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors"
                          : "rounded-full px-3.5 py-1.5 text-xs font-medium text-[#4B5563] hover:text-[#111827]"
                      }
                    >
                      Manual Entry
                    </button>
                    <button
                      type="button"
                      onClick={() => setEntryMode("upload")}
                      className={
                        entryMode === "upload"
                          ? "inline-flex items-center gap-1.5 rounded-full bg-[#104D45] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors"
                          : "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#4B5563] hover:text-[#111827]"
                      }
                    >
                      <Upload className="h-3.5 w-3.5" />
                      Upload Certificate
                    </button>
                  </div>
                </div>

                {entryMode === "manual" ? (
                  <form onSubmit={handleSubmitPuc} className="space-y-3.5">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="puc-name"
                          className="mb-1 block text-xs font-medium text-[#374151]"
                        >
                          Name
                        </label>
                        <input
                          id="puc-name"
                          type="text"
                          value={customerName}
                          onChange={(e) => setCustomerName(e.target.value)}
                          placeholder="Enter name"
                          className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="puc-phone"
                          className="mb-1 block text-xs font-medium text-[#374151]"
                        >
                          Phone
                        </label>
                        <div className="flex h-10 items-center rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 focus-within:border-[#104D45] focus-within:bg-white">
                          <span className="mr-2 text-sm font-medium text-[#6B7280]">+91</span>
                          <input
                            id="puc-phone"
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
                            Linked vehicles for {phoneLookup.data.customer_name ?? "customer"}{" "}
                            (click to fill):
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
                          htmlFor="puc-rc"
                          className="mb-1 block text-xs font-medium text-[#374151]"
                        >
                          RC Number
                        </label>
                        <input
                          id="puc-rc"
                          type="text"
                          value={rcNumber}
                          onChange={(e) => setRcNumber(normalizeRcNumber(e.target.value))}
                          placeholder="KL07AB1234"
                          className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] uppercase outline-none focus:border-[#104D45] focus:bg-white"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="puc-bs"
                          className="mb-1 block text-xs font-medium text-[#374151]"
                        >
                          BS
                        </label>
                        <select
                          id="puc-bs"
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
                          htmlFor="puc-vehicle"
                          className="mb-1 block text-xs font-medium text-[#374151]"
                        >
                          Vehicle Type
                        </label>
                        <select
                          id="puc-vehicle"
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
                          htmlFor="puc-centre"
                          className="mb-1 block text-xs font-medium text-[#374151]"
                        >
                          Centre
                        </label>
                        <select
                          id="puc-centre"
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
                    </div>

                    {/* Additional PUC Fields Toggle */}
                    <button
                      type="button"
                      onClick={() => setShowExtraFields((prev) => !prev)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#104D45] hover:underline"
                    >
                      {showExtraFields ? (
                        <ChevronUp className="h-3.5 w-3.5" />
                      ) : (
                        <ChevronDown className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {showExtraFields
                          ? "Hide additional test fields"
                          : "More fields (Fuel, Fee, Status, Validity)"}
                      </span>
                    </button>

                    {showExtraFields ? (
                      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="puc-fuel"
                            className="mb-1 block text-xs font-medium text-[#374151]"
                          >
                            Fuel Type
                          </label>
                          <select
                            id="puc-fuel"
                            value={fuelType}
                            onChange={(e) => {
                              setIsFeeManuallyEdited(false);
                              setFuelType(e.target.value);
                            }}
                            className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs text-[#111827] outline-none focus:border-[#104D45]"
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
                            htmlFor="puc-fee"
                            className="mb-1 block text-xs font-medium text-[#374151]"
                          >
                            Test Fee (₹)
                          </label>
                          <input
                            id="puc-fee"
                            type="number"
                            min="0"
                            step="1"
                            value={testFee}
                            onChange={(e) => {
                              setIsFeeManuallyEdited(true);
                              setTestFee(e.target.value);
                            }}
                            className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs text-[#111827] outline-none focus:border-[#104D45]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="puc-payment-mode"
                            className="mb-1 block text-xs font-medium text-[#374151]"
                          >
                            Payment Mode
                          </label>
                          <select
                            id="puc-payment-mode"
                            value={paymentMode}
                            onChange={(e) => {
                              const mode = e.target.value as "Cash" | "UPI" | "Card" | "Split";
                              setPaymentMode(mode);
                              if (mode === "Split") {
                                const total = Number(testFee) || 0;
                                const half = Math.floor(total / 2);
                                setCashAmount(String(half));
                                setOnlineAmount(String(total - half));
                              }
                            }}
                            className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs text-[#111827] outline-none focus:border-[#104D45]"
                          >
                            <option value="Cash">Cash (In Hand)</option>
                            <option value="UPI">UPI / Online</option>
                            <option value="Card">Card</option>
                            <option value="Split">Split (Cash + Online)</option>
                          </select>
                        </div>

                        {paymentMode === "Split" ? (
                          <>
                            <div>
                              <label
                                htmlFor="puc-cash-amount"
                                className="mb-1 block text-xs font-medium text-[#374151]"
                              >
                                Cash Amount (₹)
                              </label>
                              <input
                                id="puc-cash-amount"
                                type="number"
                                min="0"
                                step="1"
                                value={cashAmount}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setCashAmount(val);
                                  const total = Number(testFee) || 0;
                                  const cash = Number(val);
                                  if (!Number.isNaN(cash) && cash >= 0 && cash <= total) {
                                    setOnlineAmount(String(total - cash));
                                  }
                                }}
                                className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs text-[#111827] outline-none focus:border-[#104D45]"
                              />
                            </div>
                            <div>
                              <label
                                htmlFor="puc-online-amount"
                                className="mb-1 block text-xs font-medium text-[#374151]"
                              >
                                Online / UPI Amount (₹)
                              </label>
                              <input
                                id="puc-online-amount"
                                type="number"
                                min="0"
                                step="1"
                                value={onlineAmount}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  setOnlineAmount(val);
                                  const total = Number(testFee) || 0;
                                  const online = Number(val);
                                  if (!Number.isNaN(online) && online >= 0 && online <= total) {
                                    setCashAmount(String(total - online));
                                  }
                                }}
                                className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs text-[#111827] outline-none focus:border-[#104D45]"
                              />
                            </div>
                          </>
                        ) : null}

                        <div>
                          <label
                            htmlFor="puc-status"
                            className="mb-1 block text-xs font-medium text-[#374151]"
                          >
                            Test Status
                          </label>
                          <select
                            id="puc-status"
                            value={status}
                            onChange={(e) => setStatus(e.target.value as PucRecordStatus)}
                            className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs text-[#111827] outline-none focus:border-[#104D45]"
                          >
                            <option value="Passed">Passed</option>
                            <option value="Failed">Failed</option>
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor="puc-valid"
                            className="mb-1 block text-xs font-medium text-[#374151]"
                          >
                            Valid Until
                          </label>
                          <input
                            id="puc-valid"
                            type="date"
                            value={validUntil}
                            onChange={(e) => setValidUntil(e.target.value)}
                            className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs text-[#111827] outline-none focus:border-[#104D45]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="puc-cert"
                            className="mb-1 block text-xs font-medium text-[#374151]"
                          >
                            Certificate No.
                          </label>
                          <input
                            id="puc-cert"
                            type="text"
                            value={certificateNumber}
                            onChange={(e) => setCertificateNumber(e.target.value)}
                            placeholder="Optional"
                            className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs text-[#111827] outline-none focus:border-[#104D45]"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="puc-notes"
                            className="mb-1 block text-xs font-medium text-[#374151]"
                          >
                            Notes
                          </label>
                          <input
                            id="puc-notes"
                            type="text"
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Optional remarks"
                            className="h-9 w-full rounded-lg border border-[#E5E7EB] bg-white px-2.5 text-xs text-[#111827] outline-none focus:border-[#104D45]"
                          />
                        </div>
                      </div>
                    ) : null}

                    <button
                      type="submit"
                      disabled={createPucMutation.isPending}
                      className="h-11 w-full rounded-full bg-[#104D45] text-sm font-semibold text-white transition-colors hover:bg-[#0D4039] disabled:opacity-60"
                    >
                      {createPucMutation.isPending ? "Saving..." : "Save PUC Record"}
                    </button>
                  </form>
                ) : (
                  <div className="space-y-4">
                    {(() => {
                      const handleOcrFile = async (file: File) => {
                        setSelectedFileName(file.name);
                        try {
                          const extracted = await extractOcrMutation.mutateAsync(file);
                          if (extracted.customer_name) setCustomerName(extracted.customer_name);
                          if (extracted.customer_phone) {
                            setCustomerPhone(extracted.customer_phone);
                          }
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
                          if (
                            extracted.fuel_type ||
                            extracted.certificate_number ||
                            extracted.valid_until ||
                            extracted.test_fee !== null
                          ) {
                            setShowExtraFields(true);
                          }
                          setEntryMode("manual");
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
                    <button
                      type="button"
                      onClick={() => setEntryMode("manual")}
                      className="h-11 w-full rounded-full bg-[#104D45] text-sm font-semibold text-white transition-colors hover:bg-[#0D4039]"
                    >
                      Continue to Manual Entry
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Recent PUC Records Table */}
            <div className="rounded-3xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#111827]">Recent PUC Records</h2>
                {(overview?.recent_records.length ?? 0) > 6 ? (
                  <button
                    type="button"
                    onClick={() => setShowAllRecords((prev) => !prev)}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-[#104D45] hover:underline"
                  >
                    <span>{showAllRecords ? "Show less" : "View all"}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                ) : null}
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-[#E5E7EB] text-xs font-semibold text-[#6B7280]">
                      <th className="py-3 pr-4">RC Number</th>
                      <th className="py-3 pr-4">Name</th>
                      <th className="py-3 pr-4">Vehicle Type</th>
                      <th className="py-3 pr-4">BS</th>
                      <th className="py-3 pr-4">Centre</th>
                      <th className="py-3 pr-4">Date</th>
                      <th className="py-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F4F6]">
                    {isLoading ? (
                      <tr>
                        <td colSpan={7} className="py-8">
                          <Skeleton className="h-10 w-full rounded-xl" />
                        </td>
                      </tr>
                    ) : filteredRecords.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-sm text-[#6B7280]">
                          No PUC records yet. Add your first record using the PUC Entry form above.
                        </td>
                      </tr>
                    ) : (
                      filteredRecords.map((rec) => (
                        <tr key={rec.id} className="transition-colors hover:bg-[#F9FAFB]">
                          <td className="py-3.5 pr-4 font-semibold text-[#111827]">
                            {rec.rc_number}
                          </td>
                          <td className="py-3.5 pr-4 text-[#111827]">{rec.customer_name}</td>
                          <td className="py-3.5 pr-4 text-[#4B5563]">{rec.vehicle_type}</td>
                          <td className="py-3.5 pr-4 text-[#4B5563]">{rec.bs_norm}</td>
                          <td className="py-3.5 pr-4 text-[#4B5563]">{rec.centre_name}</td>
                          <td className="py-3.5 pr-4 text-[#4B5563]">
                            {formatDate(rec.tested_at)}
                          </td>
                          <td className="py-3.5 text-right">
                            <PucStatusBadge status={rec.status} />
                          </td>
                        </tr>
                      ))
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
