"use client";

import {
  Ban,
  Building2,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Coins,
  Download,
  Eye,
  Filter,
  Hourglass,
  MoreHorizontal,
  Plus,
  Printer,
  Receipt,
  Search,
  Share2,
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
  useCollectBill,
  useCreateBill,
  useOwnerBills,
  useVoidBill,
} from "@/features/owner/hooks/use-owner";
import type { BillItem, BillStatus } from "@/features/owner/types/owner.types";
import { formatDate } from "@/lib/utils";

type BillStatusTab = "ALL" | BillStatus;

const DATE_RANGE_OPTIONS = [
  { id: "all", label: "Date range" },
  { id: "today", label: "Today" },
  { id: "last_7_days", label: "Last 7 days" },
  { id: "last_30_days", label: "Last 30 days" },
  { id: "this_month", label: "This month" },
] as const;

function BillStatusBadge({ status }: { status: BillStatus }) {
  if (status === "Paid") {
    return (
      <span className="inline-flex items-center rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
        Paid
      </span>
    );
  }
  if (status === "Partial") {
    return (
      <span className="inline-flex items-center rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#92400E]">
        Partial
      </span>
    );
  }
  if (status === "Unpaid") {
    return (
      <span className="inline-flex items-center rounded-full bg-[#FEE2E2] px-3 py-1 text-xs font-semibold text-[#991B1B]">
        Unpaid
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-[#F3F4F6] px-3 py-1 text-xs font-semibold text-[#4B5563]">
      Voided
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

export function OwnerBillingView() {
  const router = useRouter();
  const { data: user, isLoading: isSessionLoading } = useSession();

  const [statusTab, setStatusTab] = React.useState<BillStatusTab>("ALL");
  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [selectedCentreId, setSelectedCentreId] = React.useState<string>("all");
  const [paymentMode, setPaymentMode] = React.useState<string>("ALL");
  const [dateRange, setDateRange] = React.useState<string>("all");
  const [page, setPage] = React.useState<number>(1);
  const pageSize = 10;

  // Modals
  const [isCreateOpen, setIsCreateOpen] = React.useState(false);
  const [collectingBill, setCollectingBill] = React.useState<BillItem | null>(null);
  const [receiptBill, setReceiptBill] = React.useState<BillItem | null>(null);
  const [voidingBill, setVoidingBill] = React.useState<BillItem | null>(null);

  // Create bill form
  const [centreId, setCentreId] = React.useState("");
  const [rcNumber, setRcNumber] = React.useState("");
  const [customerName, setCustomerName] = React.useState("");
  const [customerPhone, setCustomerPhone] = React.useState("");
  const [billPaymentMode, setBillPaymentMode] = React.useState<"Cash" | "UPI" | "Card">("Cash");
  const [billedAmount, setBilledAmount] = React.useState("");
  const [paidAmount, setPaidAmount] = React.useState("");
  const [notes, setNotes] = React.useState("");

  // Collect payment form
  const [collectAmount, setCollectAmount] = React.useState("");
  const [collectMode, setCollectMode] = React.useState<"Cash" | "UPI" | "Card">("Cash");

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

  const { data, isLoading, isError, refetch } = useOwnerBills({
    search: debouncedSearch,
    centre_id: selectedCentreId,
    status: statusTab,
    payment_mode: paymentMode,
    date_range: dateRange,
    page,
    page_size: pageSize,
  });

  const createBillMutation = useCreateBill();
  const collectBillMutation = useCollectBill();
  const voidBillMutation = useVoidBill();

  const centres = React.useMemo(() => data?.centres ?? [], [data?.centres]);
  const activeCentre = centres.find((c) => c.id === selectedCentreId);
  const bills = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.total_pages ?? 1;

  React.useEffect(() => {
    const firstCentre = centres[0];
    if (!centreId && firstCentre) {
      setCentreId(firstCentre.id);
    }
  }, [centres, centreId]);

  const handleExportCsv = () => {
    if (bills.length === 0) {
      toast.info("No bills available to export.");
      return;
    }
    const headers = [
      "Bill No",
      "RC Number",
      "Customer",
      "Centre",
      "Payment Mode",
      "Billed",
      "Paid",
      "Balance",
      "Status",
      "Date",
    ];
    const csvLines = [
      headers.join(","),
      ...bills.map((b) =>
        [
          `"${b.bill_number}"`,
          `"${b.rc_number}"`,
          `"${b.customer_name.replace(/"/g, '""')}"`,
          `"${b.centre_name.replace(/"/g, '""')}"`,
          `"${b.payment_mode}"`,
          b.billed_amount,
          b.paid_amount,
          b.balance_amount,
          `"${b.status}"`,
          `"${b.billed_at}"`,
        ].join(",")
      ),
    ];
    const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `pucdesk-bills-page-${page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Exported bills CSV.");
  };

  const handleCreateBill = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!centreId || !rcNumber.trim() || !customerName.trim()) {
      toast.error("Please fill centre, RC number, and customer name.");
      return;
    }
    const billed = Number(billedAmount);
    const paid = Number(paidAmount || "0");
    if (Number.isNaN(billed) || billed <= 0) {
      toast.error("Please enter a valid billed amount.");
      return;
    }
    if (Number.isNaN(paid) || paid < 0) {
      toast.error("Please enter a valid paid amount.");
      return;
    }

    await createBillMutation.mutateAsync({
      centre_id: centreId,
      rc_number: rcNumber.trim().toUpperCase(),
      customer_name: customerName.trim(),
      customer_phone: customerPhone.trim() || null,
      payment_mode: billPaymentMode,
      billed_amount: billed,
      paid_amount: paid,
      notes: notes.trim() || null,
    });
    setRcNumber("");
    setCustomerName("");
    setCustomerPhone("");
    setBilledAmount("");
    setPaidAmount("");
    setNotes("");
    setIsCreateOpen(false);
  };

  const handleCollectSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectingBill) return;
    const amt = Number(collectAmount);
    if (Number.isNaN(amt) || amt <= 0) {
      toast.error("Please enter a valid collection amount.");
      return;
    }
    await collectBillMutation.mutateAsync({
      billId: collectingBill.id,
      payload: {
        amount: amt,
        payment_mode: collectMode,
      },
    });
    setCollectingBill(null);
  };

  const handleConfirmVoid = async () => {
    if (!voidingBill) return;
    await voidBillMutation.mutateAsync(voidingBill.id);
    setVoidingBill(null);
  };

  if (isSessionLoading || !user || user.is_superadmin) {
    return (
      <div className="min-h-screen w-full bg-[#F5F7F9] px-4 py-6 sm:px-6 lg:px-8">
        <div className="w-full space-y-6">
          <Skeleton className="h-12 w-full rounded-full" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Skeleton className="h-28 rounded-3xl" />
            <Skeleton className="h-28 rounded-3xl" />
            <Skeleton className="h-28 rounded-3xl" />
          </div>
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
        <OwnerHeader activeTab="billing" />

        {/* Page Title & Top Actions */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          <h1 className="text-[28px] font-bold tracking-tight text-[#111827]">Billing</h1>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#111827] shadow-2xs transition-colors hover:bg-[#F9FAFB]"
            >
              <Download className="h-4 w-4 text-[#4B5563]" />
              <span>Export</span>
            </button>

            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white shadow-2xs transition-colors hover:bg-[#0D4039]"
            >
              <Plus className="h-4 w-4" />
              <span>Create Bill</span>
            </button>
          </div>
        </div>

        {/* 3 KPI Cards */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {/* Total Billed (Soft Lime Gradient) */}
          <div className="flex items-center gap-4 rounded-3xl border border-[#C6EFA4] bg-gradient-to-br from-[#EAF9D6] to-[#DCF6BC] p-5 shadow-xs">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[#B3E57E] bg-white/70 text-[#104D45]">
              <Receipt className="h-6 w-6" />
            </div>
            <div>
              <div className="text-xs font-medium text-[#374151]">Total Billed</div>
              <div className="text-2xl font-bold text-[#111827]">
                {isLoading ? "—" : `₹${(data?.total_billed ?? 0).toLocaleString("en-IN")}`}
              </div>
            </div>
          </div>

          {/* Collected */}
          <div className="flex items-center gap-4 rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E5F9D4] text-[#104D45]">
              <Coins className="h-6 w-6" />
            </div>
            <div>
              <div className="text-xs font-medium text-[#4B5563]">Collected</div>
              <div className="text-2xl font-bold text-[#111827]">
                {isLoading ? "—" : `₹${(data?.total_collected ?? 0).toLocaleString("en-IN")}`}
              </div>
            </div>
          </div>

          {/* Outstanding */}
          <div className="flex items-center gap-4 rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FEF3C7] text-[#92400E]">
              <Hourglass className="h-6 w-6" />
            </div>
            <div>
              <div className="text-xs font-medium text-[#4B5563]">Outstanding</div>
              <div className="text-2xl font-bold text-[#111827]">
                {isLoading ? "—" : `₹${(data?.total_outstanding ?? 0).toLocaleString("en-IN")}`}
              </div>
            </div>
          </div>
        </div>

        {/* 5 Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-2.5">
          {(
            [
              { id: "ALL", label: "All Bills", count: data?.all_count ?? 0 },
              { id: "Paid", label: "Paid", count: data?.paid_count ?? 0 },
              { id: "Partial", label: "Partial", count: data?.partial_count ?? 0 },
              { id: "Unpaid", label: "Unpaid", count: data?.unpaid_count ?? 0 },
              { id: "Voided", label: "Voided", count: data?.voided_count ?? 0 },
            ] as const
          ).map((tab) => {
            const isActive = statusTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setStatusTab(tab.id);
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
              placeholder="Search bill no., RC number or customer"
              className="h-10 w-full rounded-full border border-[#E5E7EB] bg-white pr-4 pl-10 text-sm text-[#111827] shadow-2xs outline-none focus:border-[#104D45]"
            />
          </div>

          {/* All Centres */}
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

          {/* Payment Mode */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#111827] shadow-2xs hover:bg-[#F9FAFB]"
              >
                <span>{paymentMode === "ALL" ? "Payment Mode" : paymentMode}</span>
                <ChevronDown className="h-4 w-4 text-[#6B7280]" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => {
                  setPaymentMode("ALL");
                  setPage(1);
                }}
              >
                All Modes
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setPaymentMode("Cash");
                  setPage(1);
                }}
              >
                Cash
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setPaymentMode("UPI");
                  setPage(1);
                }}
              >
                UPI
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setPaymentMode("Card");
                  setPage(1);
                }}
              >
                Card
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Date range */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#111827] shadow-2xs hover:bg-[#F9FAFB]"
              >
                <Calendar className="h-4 w-4 text-[#4B5563]" />
                <span>{dateRangeLabel}</span>
                <ChevronDown className="h-4 w-4 text-[#6B7280]" />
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

          <button
            type="button"
            onClick={() => {
              if (
                searchInput ||
                selectedCentreId !== "all" ||
                paymentMode !== "ALL" ||
                dateRange !== "all" ||
                statusTab !== "ALL"
              ) {
                setSearchInput("");
                setDebouncedSearch("");
                setSelectedCentreId("all");
                setPaymentMode("ALL");
                setDateRange("all");
                setStatusTab("ALL");
                setPage(1);
                toast.info("Cleared billing filters.");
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
              paymentMode !== "ALL" ||
              dateRange !== "all" ||
              statusTab !== "ALL"
                ? "Clear Filter"
                : "Filter"}
            </span>
          </button>
        </div>

        {/* Bills Table Card */}
        <div className="rounded-3xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs">
          {isError ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-[#991B1B]">Unable to load bills.</p>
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
                <table className="w-full min-w-[920px] text-left text-sm">
                  <thead>
                    <tr className="rounded-xl bg-[#F3F4F6]/80 text-xs font-semibold text-[#374151]">
                      <th className="rounded-l-xl px-4 py-3">Bill No.</th>
                      <th className="px-4 py-3">RC Number</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Centre</th>
                      <th className="px-4 py-3 text-right">Billed</th>
                      <th className="px-4 py-3 text-right">Paid</th>
                      <th className="px-4 py-3 text-right">Balance</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="rounded-r-xl px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F4F6]">
                    {isLoading ? (
                      <tr>
                        <td colSpan={9} className="py-8">
                          <Skeleton className="h-12 w-full rounded-xl" />
                        </td>
                      </tr>
                    ) : bills.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-12 text-center text-sm text-[#6B7280]">
                          No bills found. Click &ldquo;+ Create Bill&rdquo; to create your first
                          bill.
                        </td>
                      </tr>
                    ) : (
                      bills.map((bill) => {
                        const canCollect = bill.status === "Partial" || bill.status === "Unpaid";
                        return (
                          <tr key={bill.id} className="transition-colors hover:bg-[#F9FAFB]">
                            <td className="px-4 py-3.5 font-semibold text-[#111827]">
                              {bill.bill_number}
                            </td>
                            <td className="px-4 py-3.5 text-[#374151]">{bill.rc_number}</td>
                            <td className="px-4 py-3.5 text-[#111827]">{bill.customer_name}</td>
                            <td className="px-4 py-3.5 text-[#4B5563]">{bill.centre_name}</td>
                            <td className="px-4 py-3.5 text-right font-medium text-[#111827]">
                              ₹{bill.billed_amount.toLocaleString("en-IN")}
                            </td>
                            <td className="px-4 py-3.5 text-right font-semibold text-[#166534]">
                              ₹{bill.paid_amount.toLocaleString("en-IN")}
                            </td>
                            <td className="px-4 py-3.5 text-right font-medium text-[#111827]">
                              ₹{bill.balance_amount.toLocaleString("en-IN")}
                            </td>
                            <td className="px-4 py-3.5">
                              <BillStatusBadge status={bill.status} />
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center justify-end gap-2">
                                {canCollect ? (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setCollectingBill(bill);
                                      setCollectAmount(String(bill.balance_amount));
                                      setCollectMode(bill.payment_mode);
                                    }}
                                    className="inline-flex h-8 items-center rounded-full border border-[#104D45] bg-white px-3.5 text-xs font-semibold text-[#104D45] transition-colors hover:bg-[#ECFDF5]"
                                  >
                                    Collect
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    aria-label={`View receipt for ${bill.bill_number}`}
                                    onClick={() => setReceiptBill(bill)}
                                    className="flex h-8 w-8 items-center justify-center rounded-full text-[#104D45] hover:bg-[#E5F9D4]/60"
                                  >
                                    <Receipt className="h-4 w-4" />
                                  </button>
                                )}

                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <button
                                      type="button"
                                      aria-label={`Actions for ${bill.bill_number}`}
                                      className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#4B5563] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827]"
                                    >
                                      <MoreHorizontal className="h-4 w-4" />
                                    </button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="w-48">
                                    <DropdownMenuItem onClick={() => setReceiptBill(bill)}>
                                      <Eye className="mr-2 h-4 w-4" />
                                      <span>View receipt</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => {
                                        setReceiptBill(bill);
                                        setTimeout(() => window.print(), 150);
                                      }}
                                    >
                                      <Printer className="mr-2 h-4 w-4" />
                                      <span>Print receipt</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => {
                                        toast.success(`Prepared receipt for ${bill.bill_number}.`);
                                        setReceiptBill(bill);
                                      }}
                                    >
                                      <Download className="mr-2 h-4 w-4" />
                                      <span>Download receipt</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => {
                                        void navigator.clipboard?.writeText(
                                          `Bill ${bill.bill_number} | ${bill.rc_number} | Paid ₹${bill.paid_amount} | Balance ₹${bill.balance_amount}`
                                        );
                                        toast.success("Receipt summary copied to clipboard.");
                                      }}
                                    >
                                      <Share2 className="mr-2 h-4 w-4" />
                                      <span>Share receipt</span>
                                    </DropdownMenuItem>
                                    {bill.status !== "Voided" ? (
                                      <DropdownMenuItem
                                        onClick={() => setVoidingBill(bill)}
                                        className="text-red-600 focus:text-red-600"
                                      >
                                        <Ban className="mr-2 h-4 w-4" />
                                        <span>Void bill</span>
                                      </DropdownMenuItem>
                                    ) : null}
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#F3F4F6] pt-4">
                <p className="text-xs font-medium text-[#6B7280]">
                  Showing {startItem}–{endItem} of {total.toLocaleString("en-IN")} bills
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

      {/* Create Bill Modal */}
      <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Create Bill</DialogTitle>
            <DialogDescription>
              Generate a customer bill and record initial payment if received.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateBill} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="bill-centre"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Centre
                </label>
                <select
                  id="bill-centre"
                  value={centreId}
                  onChange={(e) => setCentreId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                >
                  {centres.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="bill-rc" className="mb-1 block text-xs font-medium text-[#374151]">
                  RC Number
                </label>
                <input
                  id="bill-rc"
                  type="text"
                  value={rcNumber}
                  onChange={(e) => setRcNumber(e.target.value.toUpperCase())}
                  placeholder="KL 07 AB 1234"
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] uppercase outline-none focus:border-[#104D45] focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="bill-customer"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Customer Name
                </label>
                <input
                  id="bill-customer"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="e.g. Ajay Menon"
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                />
              </div>
              <div>
                <label
                  htmlFor="bill-mode"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Payment Mode
                </label>
                <select
                  id="bill-mode"
                  value={billPaymentMode}
                  onChange={(e) => setBillPaymentMode(e.target.value as "Cash" | "UPI" | "Card")}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="bill-amount"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Billed Amount (₹)
                </label>
                <input
                  id="bill-amount"
                  type="number"
                  min="1"
                  step="1"
                  value={billedAmount}
                  onChange={(e) => setBilledAmount(e.target.value)}
                  placeholder="3600"
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                />
              </div>
              <div>
                <label
                  htmlFor="bill-paid"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Paid Amount (₹)
                </label>
                <input
                  id="bill-paid"
                  type="number"
                  min="0"
                  step="1"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  placeholder="0"
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="bill-notes" className="mb-1 block text-xs font-medium text-[#374151]">
                Notes (optional)
              </label>
              <input
                id="bill-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional remarks"
                className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
              />
            </div>

            <DialogFooter>
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="h-10 rounded-full border border-[#E5E7EB] px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createBillMutation.isPending}
                className="h-10 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white hover:bg-[#0D4039] disabled:opacity-60"
              >
                {createBillMutation.isPending ? "Saving..." : "Create Bill"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Collect Payment Modal */}
      <Dialog
        open={Boolean(collectingBill)}
        onOpenChange={(open) => !open && setCollectingBill(null)}
      >
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Collect Payment ({collectingBill?.bill_number})</DialogTitle>
            <DialogDescription>
              Remaining balance: ₹{(collectingBill?.balance_amount ?? 0).toLocaleString("en-IN")}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCollectSubmit} className="space-y-3.5">
            <div>
              <label
                htmlFor="collect-amount"
                className="mb-1 block text-xs font-medium text-[#374151]"
              >
                Amount to Collect (₹)
              </label>
              <input
                id="collect-amount"
                type="number"
                min="1"
                step="1"
                value={collectAmount}
                onChange={(e) => setCollectAmount(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="collect-mode"
                className="mb-1 block text-xs font-medium text-[#374151]"
              >
                Payment Mode
              </label>
              <select
                id="collect-mode"
                value={collectMode}
                onChange={(e) => setCollectMode(e.target.value as "Cash" | "UPI" | "Card")}
                className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
              >
                <option value="Cash">Cash</option>
                <option value="UPI">UPI</option>
                <option value="Card">Card</option>
              </select>
            </div>

            <DialogFooter>
              <button
                type="button"
                onClick={() => setCollectingBill(null)}
                className="h-10 rounded-full border border-[#E5E7EB] px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={collectBillMutation.isPending}
                className="h-10 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white hover:bg-[#0D4039] disabled:opacity-60"
              >
                {collectBillMutation.isPending ? "Recording..." : "Confirm Collection"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Receipt Preview Modal */}
      <Dialog open={Boolean(receiptBill)} onOpenChange={(open) => !open && setReceiptBill(null)}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Receipt — {receiptBill?.bill_number}</DialogTitle>
            <DialogDescription>
              {receiptBill ? formatDate(receiptBill.billed_at) : ""}
            </DialogDescription>
          </DialogHeader>
          {receiptBill ? (
            <div className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 text-sm">
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Customer</span>
                <span className="font-semibold text-[#111827]">{receiptBill.customer_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">RC Number</span>
                <span className="font-semibold text-[#111827]">{receiptBill.rc_number}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Centre</span>
                <span className="font-medium text-[#111827]">{receiptBill.centre_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Payment Mode</span>
                <span className="font-medium text-[#111827]">{receiptBill.payment_mode}</span>
              </div>
              <div className="flex justify-between border-t border-[#E5E7EB] pt-2.5">
                <span className="text-[#6B7280]">Billed Amount</span>
                <span className="font-semibold text-[#111827]">
                  ₹{receiptBill.billed_amount.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Paid Amount</span>
                <span className="font-semibold text-[#166534]">
                  ₹{receiptBill.paid_amount.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6B7280]">Balance</span>
                <span className="font-bold text-[#111827]">
                  ₹{receiptBill.balance_amount.toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          ) : null}
          <DialogFooter>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white hover:bg-[#0D4039]"
            >
              <Printer className="h-4 w-4" />
              <span>Print</span>
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Void Bill Confirmation */}
      <AlertDialog
        open={Boolean(voidingBill)}
        onOpenChange={(open) => !open && setVoidingBill(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Void Bill {voidingBill?.bill_number}</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to void this bill for{" "}
              <span className="font-semibold text-[#111827]">{voidingBill?.customer_name}</span>?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void handleConfirmVoid()}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              Void Bill
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
