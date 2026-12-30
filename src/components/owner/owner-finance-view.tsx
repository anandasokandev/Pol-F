"use client";

import {
  AlertCircle,
  ArrowRight,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  Coins,
  Download,
  Info,
  Layers,
  Plus,
  Receipt,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { OwnerHeader } from "@/components/owner/owner-header";
import { AccessDeniedCard } from "@/components/shared/access-denied-card";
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
  useConfirmDailyClosing,
  useCreateFinanceTransaction,
  useDeleteFinanceTransaction,
  useOwnerFinance,
  useOwnerSettings,
} from "@/features/owner/hooks/use-owner";
import { formatDate } from "@/lib/utils";

type FinanceTab = "all" | "income" | "expenses" | "daily_closing";

const DEFAULT_EXPENSE_CATEGORIES = [
  "Rent",
  "Utilities",
  "Equipment Maintenance",
  "Salaries",
  "Office Supplies",
  "Miscellaneous",
];

const INCOME_CATEGORIES = ["PUC Test Fee", "Other Income"] as const;

export function OwnerFinanceView() {
  const router = useRouter();
  const { data: user, isLoading: isSessionLoading } = useSession();

  const [activeTab, setActiveTab] = React.useState<FinanceTab>("daily_closing");
  const [selectedCentreId, setSelectedCentreId] = React.useState<string>("all");
  const [closingDate, setClosingDate] = React.useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );

  // Daily closing form state
  const [openingBalance, setOpeningBalance] = React.useState<string>("0");
  const [actualClosing, setActualClosing] = React.useState<string>("");
  const [remarks, setRemarks] = React.useState<string>("");

  // Add transaction modal state
  const [isTxModalOpen, setIsTxModalOpen] = React.useState(false);
  const [txType, setTxType] = React.useState<"Expense" | "Income">("Expense");
  const [txCentreId, setTxCentreId] = React.useState<string>("");
  const [txCategory, setTxCategory] = React.useState<string>("Rent");
  const [txDescription, setTxDescription] = React.useState<string>("");
  const [txPaymentMode, setTxPaymentMode] = React.useState<"Cash" | "UPI" | "Card">("Cash");
  const [txAmount, setTxAmount] = React.useState<string>("");
  const [txNotes, setTxNotes] = React.useState<string>("");

  React.useEffect(() => {
    if (!isSessionLoading && user?.is_superadmin) {
      router.replace("/superadmin");
    } else if (!isSessionLoading && !user) {
      router.replace("/login");
    }
  }, [isSessionLoading, user, router]);

  const {
    data: finance,
    isLoading,
    isError,
    refetch,
  } = useOwnerFinance({
    centre_id: selectedCentreId,
    closing_date: closingDate,
  });
  const settingsQuery = useOwnerSettings();
  const expenseCategories = React.useMemo(() => {
    const section = settingsQuery.data?.sections.find(
      (s) => s.section_key === "expense-categories"
    );
    const raw = (
      section?.data as { categories?: Array<{ name: string; status: string }> } | undefined
    )?.categories;
    if (!Array.isArray(raw) || raw.length === 0) {
      return DEFAULT_EXPENSE_CATEGORIES;
    }
    const active = raw.filter((c) => c.status === "Active").map((c) => c.name);
    return active.length > 0 ? active : DEFAULT_EXPENSE_CATEGORIES;
  }, [settingsQuery.data]);

  const createTxMutation = useCreateFinanceTransaction();
  const deleteTxMutation = useDeleteFinanceTransaction();
  const confirmClosingMutation = useConfirmDailyClosing();

  const centres = React.useMemo(() => finance?.centres ?? [], [finance?.centres]);
  const activeClosingCentre = centres.find((c) => c.id === selectedCentreId) ?? centres[0] ?? null;

  React.useEffect(() => {
    const summary = finance?.daily_closing;
    if (summary) {
      setOpeningBalance(String(summary.opening_balance));
      setActualClosing(
        summary.actual_closing !== null
          ? String(summary.actual_closing)
          : String(summary.expected_closing)
      );
      setRemarks(summary.remarks ?? "");
    }
  }, [finance?.daily_closing]);

  React.useEffect(() => {
    const firstCentre = centres[0];
    if (!txCentreId && firstCentre) {
      setTxCentreId(firstCentre.id);
    } else if (selectedCentreId !== "all") {
      setTxCentreId(selectedCentreId);
    }
  }, [centres, txCentreId, selectedCentreId]);

  const filteredTransactions = React.useMemo(() => {
    const rows = finance?.transactions ?? [];
    if (activeTab === "income") return rows.filter((t) => t.tx_type === "Income");
    if (activeTab === "expenses") return rows.filter((t) => t.tx_type === "Expense");
    return rows;
  }, [finance?.transactions, activeTab]);

  const parsedOpening = Number(openingBalance) || 0;
  const cashCollections = finance?.daily_closing?.cash_collections ?? 0;
  const cashExpenses = finance?.daily_closing?.cash_expenses ?? 0;
  const computedExpected = Math.round((parsedOpening + cashCollections - cashExpenses) * 100) / 100;
  const parsedActual = Number(actualClosing);
  const hasActual = actualClosing.trim() !== "" && !Number.isNaN(parsedActual);
  const cashDifference = hasActual ? Math.round((parsedActual - computedExpected) * 100) / 100 : 0;

  const handleExportCsv = () => {
    const rows = filteredTransactions;
    if (rows.length === 0) {
      toast.info("No transactions available to export.");
      return;
    }
    const headers = [
      "Date",
      "Type",
      "Category",
      "Description",
      "Centre",
      "Payment Mode",
      "Amount (INR)",
    ];
    const csvLines = [
      headers.join(","),
      ...rows.map((t) =>
        [
          `"${t.occurred_at}"`,
          `"${t.tx_type}"`,
          `"${t.category}"`,
          `"${t.description.replace(/"/g, '""')}"`,
          `"${t.centre_name.replace(/"/g, '""')}"`,
          `"${t.payment_mode}"`,
          t.amount,
        ].join(",")
      ),
    ];
    const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `pucdesk-finance-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Exported transactions CSV.");
  };

  const handleConfirmDailyClosing = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClosingCentre) {
      toast.error("No centre selected for daily closing.");
      return;
    }
    if (!hasActual || parsedActual < 0) {
      toast.error("Please enter a valid actual closing cash amount.");
      return;
    }

    await confirmClosingMutation.mutateAsync({
      centre_id: activeClosingCentre.id,
      closing_date: closingDate,
      opening_balance: Math.max(0, parsedOpening),
      actual_closing: parsedActual,
      remarks: remarks.trim() || null,
    });
  };

  const openTxModal = (type: "Expense" | "Income") => {
    setTxType(type);
    setTxCategory(type === "Expense" ? (expenseCategories[0] ?? "Rent") : "Other Income");
    setTxDescription("");
    setTxPaymentMode("Cash");
    setTxAmount("");
    setTxNotes("");
    setIsTxModalOpen(true);
  };

  const handleCreateTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txCentreId) {
      toast.error("Please select a centre.");
      return;
    }
    if (!txDescription.trim()) {
      toast.error("Please enter a description.");
      return;
    }
    const parsedAmount = Number(txAmount);
    if (Number.isNaN(parsedAmount) || parsedAmount <= 0) {
      toast.error("Please enter a valid amount greater than 0.");
      return;
    }

    await createTxMutation.mutateAsync({
      centre_id: txCentreId,
      tx_type: txType,
      category: txCategory,
      description: txDescription.trim(),
      payment_mode: txPaymentMode,
      amount: parsedAmount,
      notes: txNotes.trim() || null,
    });
    setIsTxModalOpen(false);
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

  if (user.desk_role === "Operator") {
    return (
      <div className="min-h-screen w-full bg-[#F5F7F9] px-4 py-5 sm:px-6 lg:px-8">
        <div className="mx-auto w-full space-y-5">
          <OwnerHeader activeTab="finance" />
          <div className="flex justify-center pt-10">
            <AccessDeniedCard />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#F5F7F9] px-4 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto w-full space-y-5">
        <OwnerHeader activeTab="finance" />

        {/* Page Title & Export */}
        <div className="flex items-center justify-between gap-2 pt-1 sm:gap-4">
          <h1 className="min-w-0 truncate text-base font-bold tracking-tight text-[#111827] sm:text-2xl lg:text-[28px]">
            Income &amp; Expense
          </h1>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {activeTab !== "daily_closing" ? (
              <button
                type="button"
                onClick={() => openTxModal(activeTab === "income" ? "Income" : "Expense")}
                className="inline-flex h-8 items-center gap-1 rounded-full bg-[#104D45] px-2.5 text-[11px] font-semibold whitespace-nowrap text-white shadow-2xs transition-colors hover:bg-[#0D4039] sm:h-10 sm:gap-2 sm:px-4 sm:text-sm"
              >
                <Plus className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                <span>{activeTab === "income" ? "Add Income" : "Add Expense"}</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex h-8 items-center gap-1 rounded-full border border-[#E5E7EB] bg-white px-2.5 text-[11px] font-medium whitespace-nowrap text-[#111827] shadow-2xs transition-colors hover:bg-[#F9FAFB] sm:h-10 sm:gap-2 sm:px-4 sm:text-sm"
            >
              <Download className="h-3.5 w-3.5 shrink-0 text-[#4B5563] sm:h-4 sm:w-4" />
              <span>Export</span>
            </button>
          </div>
        </div>

        {/* 3 KPI Cards */}
        <div className="space-y-1.5">
          <div className="relative">
            <div className="grid snap-x snap-mandatory auto-cols-[minmax(175px,72%)] grid-flow-col gap-3 overflow-x-auto pr-6 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:grid-flow-row sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:pr-0 sm:pb-0 [&::-webkit-scrollbar]:hidden">
              {/* Total Income */}
              <div className="flex min-w-0 snap-start items-center gap-3 rounded-2xl border border-[#E5E7EB]/80 bg-white p-3.5 shadow-xs sm:gap-4 sm:rounded-3xl sm:p-5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E5F9D4] text-[#104D45] sm:h-12 sm:w-12 sm:rounded-2xl">
                  <Coins className="h-4 w-4 sm:h-6 sm:w-6" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-[#4B5563] sm:text-xs">
                    Total Income
                  </div>
                  <div className="truncate text-lg font-bold text-[#111827] sm:text-2xl">
                    {isLoading ? "—" : `₹${(finance?.total_income ?? 0).toLocaleString("en-IN")}`}
                  </div>
                </div>
              </div>

              {/* Total Expenses */}
              <div className="flex min-w-0 snap-start items-center gap-3 rounded-2xl border border-[#E5E7EB]/80 bg-white p-3.5 shadow-xs sm:gap-4 sm:rounded-3xl sm:p-5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FEF3C7] text-[#92400E] sm:h-12 sm:w-12 sm:rounded-2xl">
                  <Receipt className="h-4 w-4 sm:h-6 sm:w-6" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-[#4B5563] sm:text-xs">
                    Total Expenses
                  </div>
                  <div className="truncate text-lg font-bold text-[#111827] sm:text-2xl">
                    {isLoading ? "—" : `₹${(finance?.total_expenses ?? 0).toLocaleString("en-IN")}`}
                  </div>
                </div>
              </div>

              {/* Net Cash Surplus */}
              <div className="flex min-w-0 snap-start items-center gap-3 rounded-2xl border border-[#C6EFA4] bg-gradient-to-br from-[#EAF9D6] to-[#DCF6BC] p-3.5 shadow-xs sm:gap-4 sm:rounded-3xl sm:p-5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#B3E57E] bg-white/70 text-[#104D45] sm:h-12 sm:w-12 sm:rounded-2xl">
                  <TrendingUp className="h-4 w-4 sm:h-6 sm:w-6" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-[#374151] sm:text-xs">
                    Net Cash Surplus
                  </div>
                  <div className="truncate text-lg font-bold text-[#111827] sm:text-2xl">
                    {isLoading
                      ? "—"
                      : `₹${(finance?.net_cash_surplus ?? 0).toLocaleString("en-IN")}`}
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

        {/* Full-Width 4-Tab Pill Bar (always same row) */}
        <div className="flex w-full max-w-full items-center gap-1 overflow-x-auto rounded-full border border-[#E5E7EB] bg-[#F3F4F6] p-1 whitespace-nowrap [-ms-overflow-style:none] [scrollbar-width:none] sm:grid sm:grid-cols-4 [&::-webkit-scrollbar]:hidden">
          {(
            [
              { id: "all", label: "All Transactions" },
              { id: "income", label: "Income" },
              { id: "expenses", label: "Expenses" },
              { id: "daily_closing", label: "Daily Closing" },
            ] as const
          ).map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={
                  isActive
                    ? "shrink-0 rounded-full bg-[#104D45] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition-colors sm:px-4 sm:py-2 sm:text-sm"
                    : "shrink-0 rounded-full px-3 py-1.5 text-xs font-medium text-[#4B5563] transition-colors hover:text-[#111827] sm:px-4 sm:py-2 sm:text-sm"
                }
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Filter Bar (same row) */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:flex-none sm:gap-2.5">
            {/* Centre Selector */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-8 min-w-0 items-center gap-1.5 rounded-full border border-[#C6EFA4] bg-[#E5F9D4]/80 px-2.5 text-xs font-medium text-[#111827] hover:bg-[#DCF7C5] sm:h-10 sm:gap-2 sm:px-4 sm:text-sm"
                >
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-[#104D45] sm:h-4 sm:w-4" />
                  <span className="truncate">
                    {activeTab === "daily_closing"
                      ? (activeClosingCentre?.name ?? "Select Centre")
                      : selectedCentreId === "all"
                        ? "All Centres"
                        : (activeClosingCentre?.name ?? "Centre")}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#4B5563] sm:h-4 sm:w-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-56">
                {activeTab !== "daily_closing" ? (
                  <DropdownMenuItem onClick={() => setSelectedCentreId("all")}>
                    All Centres ({centres.length})
                  </DropdownMenuItem>
                ) : null}
                {centres.map((c) => (
                  <DropdownMenuItem key={c.id} onClick={() => setSelectedCentreId(c.id)}>
                    {c.name}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Date Picker */}
            {activeTab === "daily_closing" ? (
              <div className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#111827] shadow-2xs sm:h-10 sm:gap-2 sm:px-4 sm:text-sm">
                <Calendar className="h-3.5 w-3.5 shrink-0 text-[#4B5563] sm:h-4 sm:w-4" />
                <input
                  type="date"
                  value={closingDate}
                  onChange={(e) => setClosingDate(e.target.value)}
                  className="w-[105px] bg-transparent text-xs font-medium text-[#111827] outline-none sm:w-auto sm:text-sm"
                />
              </div>
            ) : null}
          </div>

          {activeTab === "daily_closing" ? (
            finance?.daily_closing?.is_closed ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#E5F9D4] px-2.5 py-1 text-[11px] font-semibold text-[#166534] sm:gap-1.5 sm:px-3.5 sm:py-1.5 sm:text-xs">
                <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                Closed
              </span>
            ) : (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-1 text-[11px] font-semibold text-[#92400E] sm:gap-1.5 sm:px-3.5 sm:py-1.5 sm:text-xs">
                <AlertCircle className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                Not closed
              </span>
            )
          ) : null}
        </div>

        {isError ? (
          <div className="rounded-3xl border border-[#FEE2E2] bg-white p-8 text-center">
            <p className="text-sm font-medium text-[#991B1B]">Unable to load finance data.</p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-3 rounded-full bg-[#104D45] px-4 py-2 text-xs font-semibold text-white"
            >
              Retry
            </button>
          </div>
        ) : activeTab === "daily_closing" ? (
          <>
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Daily Cash Summary */}
              <div className="rounded-3xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs lg:col-span-6">
                <h2 className="mb-5 text-lg font-bold text-[#111827]">Daily Cash Summary</h2>

                {isLoading ? (
                  <Skeleton className="h-56 w-full rounded-2xl" />
                ) : (
                  <div className="space-y-3.5 text-sm">
                    <div className="flex items-center justify-between">
                      <label htmlFor="opening-balance" className="text-[#4B5563]">
                        Opening cash balance
                      </label>
                      <div className="flex items-center gap-1 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 py-1">
                        <span className="text-xs font-semibold text-[#6B7280]">₹</span>
                        <input
                          id="opening-balance"
                          type="number"
                          min="0"
                          step="1"
                          value={openingBalance}
                          onChange={(e) => setOpeningBalance(e.target.value)}
                          className="w-24 bg-transparent text-right font-semibold text-[#111827] outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-[#4B5563]">Cash collections</span>
                      <span className="font-semibold text-[#166534]">
                        + ₹{cashCollections.toLocaleString("en-IN")}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-[#4B5563]">Cash expenses</span>
                      <span className="font-semibold text-[#DC2626]">
                        - ₹{cashExpenses.toLocaleString("en-IN")}
                      </span>
                    </div>

                    <div className="flex items-center justify-between rounded-2xl bg-[#E5F9D4]/75 px-4 py-3 font-bold text-[#111827]">
                      <span>Expected closing cash</span>
                      <span className="text-base">₹{computedExpected.toLocaleString("en-IN")}</span>
                    </div>

                    <div className="pt-2">
                      <div className="mb-2.5 flex items-center gap-2 text-xs font-semibold text-[#374151]">
                        <Layers className="h-4 w-4 text-[#104D45]" />
                        <span>Digital collections</span>
                      </div>
                      <div className="space-y-2 rounded-2xl bg-[#F9FAFB] p-3.5 text-sm">
                        <div className="flex items-center justify-between">
                          <span className="text-[#4B5563]">UPI collections</span>
                          <span className="font-semibold text-[#111827]">
                            ₹
                            {(finance?.daily_closing?.upi_collections ?? 0).toLocaleString("en-IN")}
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[#4B5563]">Card collections</span>
                          <span className="font-semibold text-[#111827]">
                            ₹
                            {(finance?.daily_closing?.card_collections ?? 0).toLocaleString(
                              "en-IN"
                            )}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Confirm Daily Closing */}
              <form
                onSubmit={handleConfirmDailyClosing}
                className="flex flex-col justify-between rounded-3xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs lg:col-span-6"
              >
                <div className="space-y-4">
                  <h2 className="text-lg font-bold text-[#111827]">Confirm Daily Closing</h2>

                  <div className="flex items-center justify-between gap-4">
                    <label
                      htmlFor="actual-closing-cash"
                      className="text-sm font-medium text-[#374151]"
                    >
                      Actual closing cash
                    </label>
                    <div className="flex h-10 w-48 items-center rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 focus-within:border-[#104D45] focus-within:bg-white">
                      <span className="mr-2 text-sm font-semibold text-[#6B7280]">₹</span>
                      <input
                        id="actual-closing-cash"
                        type="number"
                        min="0"
                        step="1"
                        value={actualClosing}
                        onChange={(e) => setActualClosing(e.target.value)}
                        placeholder="0"
                        className="w-full bg-transparent text-sm font-semibold text-[#111827] outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[#4B5563]">Expected closing cash</span>
                    <span className="font-semibold text-[#111827]">
                      ₹{computedExpected.toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-[#4B5563]">Cash difference</span>
                    <div className="flex items-center gap-2">
                      <span
                        className={
                          cashDifference < 0
                            ? "font-semibold text-[#DC2626]"
                            : "font-semibold text-[#166534]"
                        }
                      >
                        {cashDifference < 0
                          ? `- ₹${Math.abs(cashDifference).toLocaleString("en-IN")}`
                          : cashDifference > 0
                            ? `+ ₹${cashDifference.toLocaleString("en-IN")}`
                            : "₹0"}
                      </span>
                      {cashDifference < 0 ? (
                        <span className="rounded-full bg-[#FEE2E2] px-2.5 py-0.5 text-xs font-semibold text-[#991B1B]">
                          Shortage
                        </span>
                      ) : cashDifference > 0 ? (
                        <span className="rounded-full bg-[#E5F9D4] px-2.5 py-0.5 text-xs font-semibold text-[#166534]">
                          Surplus
                        </span>
                      ) : (
                        <span className="rounded-full bg-[#E5F9D4] px-2.5 py-0.5 text-xs font-semibold text-[#166534]">
                          Matched
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="closing-remarks"
                      className="mb-1.5 block text-sm font-medium text-[#374151]"
                    >
                      Remarks
                    </label>
                    <textarea
                      id="closing-remarks"
                      rows={3}
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="Add cash count remarks if any..."
                      className="w-full rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={confirmClosingMutation.isPending || !activeClosingCentre}
                  className="mt-5 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#104D45] text-sm font-semibold text-white transition-colors hover:bg-[#0D4039] disabled:opacity-60"
                >
                  <Check className="h-4 w-4" />
                  <span>
                    {confirmClosingMutation.isPending ? "Confirming..." : "Confirm Daily Closing"}
                  </span>
                </button>
              </form>
            </div>

            <div className="flex items-center gap-2 text-xs text-[#6B7280]">
              <Info className="h-4 w-4" />
              <span>Review the cash count before confirming.</span>
            </div>
          </>
        ) : (
          /* All Transactions / Income / Expenses Table */
          <div className="rounded-3xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead>
                  <tr className="rounded-xl bg-[#F3F4F6]/80 text-xs font-semibold text-[#374151]">
                    <th className="rounded-l-xl px-4 py-3">Date</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Description</th>
                    <th className="px-4 py-3">Centre</th>
                    <th className="px-4 py-3">Mode</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="rounded-r-xl px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F4F6]">
                  {isLoading ? (
                    <tr>
                      <td colSpan={7} className="py-8">
                        <Skeleton className="h-12 w-full rounded-xl" />
                      </td>
                    </tr>
                  ) : filteredTransactions.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-sm text-[#6B7280]">
                        No transactions found. Click &ldquo;+ Add Expense&rdquo; to record an
                        expense.
                      </td>
                    </tr>
                  ) : (
                    filteredTransactions.map((tx) => (
                      <tr key={tx.id} className="hover:bg-[#F9FAFB]">
                        <td className="px-4 py-3.5 text-[#4B5563]">{formatDate(tx.occurred_at)}</td>
                        <td className="px-4 py-3.5 font-medium text-[#111827]">{tx.category}</td>
                        <td className="px-4 py-3.5 text-[#374151]">{tx.description}</td>
                        <td className="px-4 py-3.5 text-[#4B5563]">{tx.centre_name}</td>
                        <td className="px-4 py-3.5 text-[#4B5563]">{tx.payment_mode}</td>
                        <td
                          className={
                            tx.tx_type === "Income"
                              ? "px-4 py-3.5 text-right font-semibold text-[#166534]"
                              : "px-4 py-3.5 text-right font-semibold text-[#DC2626]"
                          }
                        >
                          {tx.tx_type === "Income" ? "+ " : "- "}₹
                          {tx.amount.toLocaleString("en-IN")}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          {tx.is_auto_puc ? (
                            <span className="text-xs text-[#9CA3AF]">PUC Auto</span>
                          ) : (
                            <button
                              type="button"
                              aria-label={`Delete ${tx.description}`}
                              onClick={() => void deleteTxMutation.mutateAsync(tx.id)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#6B7280] hover:bg-[#FEE2E2] hover:text-[#DC2626]"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Add Income / Expense Modal */}
      <Dialog open={isTxModalOpen} onOpenChange={setIsTxModalOpen}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>{txType === "Expense" ? "Add Expense" : "Add Income"}</DialogTitle>
            <DialogDescription>
              Record a manual {txType.toLowerCase()} entry for a testing centre.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateTransaction} className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="tx-centre"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Centre
                </label>
                <select
                  id="tx-centre"
                  value={txCentreId}
                  onChange={(e) => setTxCentreId(e.target.value)}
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
                <label htmlFor="tx-mode" className="mb-1 block text-xs font-medium text-[#374151]">
                  Payment Mode
                </label>
                <select
                  id="tx-mode"
                  value={txPaymentMode}
                  onChange={(e) => setTxPaymentMode(e.target.value as "Cash" | "UPI" | "Card")}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                >
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Card">Card</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="tx-category"
                className="mb-1 block text-xs font-medium text-[#374151]"
              >
                Category
              </label>
              <select
                id="tx-category"
                value={txCategory}
                onChange={(e) => setTxCategory(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
              >
                {(txType === "Expense" ? expenseCategories : INCOME_CATEGORIES).map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="tx-description"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Description
                </label>
                <input
                  id="tx-description"
                  type="text"
                  value={txDescription}
                  onChange={(e) => setTxDescription(e.target.value)}
                  placeholder="e.g. Sensor calibration"
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="tx-amount"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Amount (₹)
                </label>
                <input
                  id="tx-amount"
                  type="number"
                  min="1"
                  step="1"
                  value={txAmount}
                  onChange={(e) => setTxAmount(e.target.value)}
                  placeholder="450"
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="tx-notes" className="mb-1 block text-xs font-medium text-[#374151]">
                Notes (optional)
              </label>
              <input
                id="tx-notes"
                type="text"
                value={txNotes}
                onChange={(e) => setTxNotes(e.target.value)}
                placeholder="Optional remarks"
                className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
              />
            </div>

            <DialogFooter>
              <button
                type="button"
                onClick={() => setIsTxModalOpen(false)}
                className="h-10 rounded-full border border-[#E5E7EB] px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createTxMutation.isPending}
                className="h-10 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white hover:bg-[#0D4039] disabled:opacity-60"
              >
                {createTxMutation.isPending ? "Saving..." : "Save Entry"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
