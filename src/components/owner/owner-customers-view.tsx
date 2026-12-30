"use client";

import {
  Bell,
  Building2,
  Car,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Filter,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  Search,
} from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { OwnerHeader } from "@/components/owner/owner-header";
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
  useCreateCustomer,
  useOwnerCustomers,
  usePucRecords,
  useUpdateCustomer,
} from "@/features/owner/hooks/use-owner";
import type {
  CustomerItem,
  CustomerType,
  ReminderConsent,
} from "@/features/owner/types/owner.types";
import { formatDate, normalizeRcNumber } from "@/lib/utils";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";

type CustomerTypeTab = "ALL" | CustomerType;
type ConsentFilter = "ALL" | ReminderConsent;

function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length >= 10) {
    const last10 = digits.slice(-10);
    return `${last10.slice(0, 2)}••• ${last10.slice(5)}`;
  }
  return phone;
}

function ConsentBadge({ consent }: { consent: ReminderConsent }) {
  if (consent === "Opted in") {
    return (
      <span className="inline-flex items-center rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
        Opted in
      </span>
    );
  }
  if (consent === "Not set") {
    return (
      <span className="inline-flex items-center rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#92400E]">
        Not set
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-[#F3F4F6] px-3 py-1 text-xs font-semibold text-[#4B5563]">
      Opted out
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

export function OwnerCustomersView() {
  const router = useRouter();
  const { data: user, isLoading: isSessionLoading } = useSession();

  const [typeTab, setTypeTab] = React.useState<CustomerTypeTab>("ALL");
  const [consentFilter, setConsentFilter] = React.useState<ConsentFilter>("ALL");
  const [selectedCentreId, setSelectedCentreId] = React.useState<string>("all");
  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");
  const [page, setPage] = React.useState<number>(1);
  const pageSize = 10;

  // Modals
  const [isAddOpen, setIsAddOpen] = React.useState(false);
  const [editingCustomer, setEditingCustomer] = React.useState<CustomerItem | null>(null);
  const [vehiclesCustomer, setVehiclesCustomer] = React.useState<CustomerItem | null>(null);
  const [historyCustomer, setHistoryCustomer] = React.useState<CustomerItem | null>(null);
  const historyQuery = usePucRecords(
    {
      search: historyCustomer?.phone ?? "",
      page: 1,
      page_size: 50,
    },
    Boolean(historyCustomer)
  );

  // Form state
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [location, setLocation] = React.useState("");
  const [customerType, setCustomerType] = React.useState<CustomerType>("Individual");
  const [centreId, setCentreId] = React.useState("");
  const [consent, setConsent] = React.useState<ReminderConsent>("Opted in");
  const [linkedRcs, setLinkedRcs] = React.useState("");
  const [notes, setNotes] = React.useState("");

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

  const { data, isLoading, isError, refetch } = useOwnerCustomers({
    search: debouncedSearch,
    customer_type: typeTab,
    centre_id: selectedCentreId,
    consent: consentFilter,
    page,
    page_size: pageSize,
  });

  const createCustomerMutation = useCreateCustomer();
  const updateCustomerMutation = useUpdateCustomer();

  const centres = React.useMemo(() => data?.centres ?? [], [data?.centres]);
  const activeCentre = centres.find((c) => c.id === selectedCentreId);
  const customers = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = data?.total_pages ?? 1;

  const openAddModal = () => {
    setName("");
    setPhone("");
    setLocation("");
    setCustomerType("Individual");
    setCentreId(centres[0]?.id ?? "");
    setConsent("Opted in");
    setLinkedRcs("");
    setNotes("");
    setIsAddOpen(true);
  };

  const openEditModal = (c: CustomerItem) => {
    setEditingCustomer(c);
    setName(c.name);
    setPhone(c.phone);
    setLocation(c.location ?? "");
    setCustomerType(c.customer_type);
    setCentreId(c.centre_id ?? "");
    setConsent(c.reminder_consent);
    setLinkedRcs(c.linked_rc_numbers ?? "");
    setNotes(c.notes ?? "");
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      toast.error("Please enter customer name and mobile number.");
      return;
    }
    await createCustomerMutation.mutateAsync({
      centre_id: centreId || null,
      name: name.trim(),
      phone: phone.trim(),
      location: location.trim() || null,
      customer_type: customerType,
      reminder_consent: consent,
      linked_rc_numbers: linkedRcs.trim() || null,
      notes: notes.trim() || null,
    });
    setIsAddOpen(false);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCustomer) return;
    if (!name.trim() || !phone.trim()) {
      toast.error("Please enter customer name and mobile number.");
      return;
    }
    await updateCustomerMutation.mutateAsync({
      customerId: editingCustomer.id,
      payload: {
        centre_id: centreId || null,
        name: name.trim(),
        phone: phone.trim(),
        location: location.trim() || null,
        customer_type: customerType,
        reminder_consent: consent,
        linked_rc_numbers: linkedRcs.trim() || null,
        notes: notes.trim() || null,
      },
    });
    setEditingCustomer(null);
  };

  const handleExportCsv = () => {
    if (customers.length === 0) {
      toast.info("No customers available to export.");
      return;
    }
    const headers = [
      "Name",
      "Phone",
      "Location",
      "Type",
      "Linked Vehicles",
      "RC Numbers",
      "Last PUC Test",
      "Reminder Consent",
    ];
    const csvLines = [
      headers.join(","),
      ...customers.map((c) =>
        [
          `"${c.name.replace(/"/g, '""')}"`,
          `"${c.phone}"`,
          `"${(c.location ?? "").replace(/"/g, '""')}"`,
          `"${c.customer_type}"`,
          c.linked_vehicles_count,
          `"${c.linked_rc_numbers ?? ""}"`,
          `"${c.last_puc_test_at ?? ""}"`,
          `"${c.reminder_consent}"`,
        ].join(",")
      ),
    ];
    const blob = new Blob([csvLines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `pucdesk-customers-page-${page}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Exported customers CSV.");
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
        <OwnerHeader activeTab="customers" />

        {/* Page Title & Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1 sm:gap-4">
          <h1 className="text-xl font-bold tracking-tight text-[#111827] sm:text-2xl lg:text-[28px]">
            Customers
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
              onClick={openAddModal}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#104D45] px-3.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#0D4039] sm:h-10 sm:gap-2 sm:px-5 sm:text-sm"
            >
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>Add Customer</span>
            </button>
          </div>
        </div>

        {/* 3 Type Filter Pills */}
        <div className="flex w-full max-w-full items-center gap-1.5 overflow-x-auto pb-0.5 whitespace-nowrap [-ms-overflow-style:none] [scrollbar-width:none] sm:flex-wrap sm:gap-2.5 sm:overflow-visible sm:pb-0 [&::-webkit-scrollbar]:hidden">
          {(
            [
              { id: "ALL", label: "All Customers", count: data?.all_count ?? 0 },
              { id: "Individual", label: "Individual", count: data?.individual_count ?? 0 },
              { id: "Business", label: "Business", count: data?.business_count ?? 0 },
            ] as const
          ).map((tab) => {
            const isActive = typeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setTypeTab(tab.id);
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

        {/* Search & Filter Toolbar */}
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#E5E7EB]/80 bg-white p-2.5 shadow-xs sm:gap-3 sm:rounded-3xl sm:p-3.5">
          <div className="relative min-w-0 basis-full lg:min-w-[240px] lg:flex-1 lg:basis-auto">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280] sm:left-3.5 sm:h-4 sm:w-4" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, mobile number or RC number"
              className="h-9 w-full rounded-full border border-[#E5E7EB] bg-[#F9FAFB] pr-3 pl-8 text-xs text-[#111827] outline-none focus:border-[#104D45] focus:bg-white sm:h-10 sm:pr-4 sm:pl-10 sm:text-sm"
            />
          </div>

          {/* All Centres */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#C6EFA4] bg-[#E5F9D4]/80 px-2.5 text-xs font-medium text-[#111827] hover:bg-[#DCF7C5] sm:h-10 sm:flex-none sm:gap-2 sm:px-4 sm:text-sm"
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
                  {c.name}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Reminder Consent */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#111827] shadow-2xs hover:bg-[#F9FAFB] sm:h-10 sm:flex-none sm:gap-2 sm:px-4 sm:text-sm"
              >
                <span className="truncate">{consentFilter === "ALL" ? "Reminder Consent" : consentFilter}</span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B7280] sm:h-4 sm:w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => {
                  setConsentFilter("ALL");
                  setPage(1);
                }}
              >
                All Consent
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setConsentFilter("Opted in");
                  setPage(1);
                }}
              >
                Opted in
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setConsentFilter("Not set");
                  setPage(1);
                }}
              >
                Not set
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => {
                  setConsentFilter("Opted out");
                  setPage(1);
                }}
              >
                Opted out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <button
            type="button"
            onClick={() => {
              if (
                searchInput ||
                selectedCentreId !== "all" ||
                consentFilter !== "ALL" ||
                typeTab !== "ALL"
              ) {
                setSearchInput("");
                setDebouncedSearch("");
                setSelectedCentreId("all");
                setConsentFilter("ALL");
                setTypeTab("ALL");
                setPage(1);
                toast.info("Cleared customer filters.");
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
              consentFilter !== "ALL" ||
              typeTab !== "ALL"
                ? "Clear Filter"
                : "Filter"}
            </span>
          </button>
        </div>

        {/* Customers Table Card */}
        <div className="rounded-2xl border border-[#E5E7EB]/80 bg-white p-3.5 shadow-xs sm:rounded-3xl sm:p-6">
          {isError ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-[#991B1B]">Unable to load customers.</p>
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
                <table className="w-full min-w-[900px] text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="rounded-xl bg-[#F3F4F6]/80 text-xs font-semibold text-[#374151]">
                      <th className="rounded-l-xl px-4 py-3">Customer Name</th>
                      <th className="px-4 py-3">Mobile Number</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Linked Vehicles</th>
                      <th className="px-4 py-3">Last PUC Test</th>
                      <th className="px-4 py-3">Reminder Consent</th>
                      <th className="rounded-r-xl px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F4F6]">
                    {isLoading ? (
                      <tr>
                        <td colSpan={7} className="py-8">
                          <Skeleton className="h-12 w-full rounded-xl" />
                        </td>
                      </tr>
                    ) : customers.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-sm text-[#6B7280]">
                          No customers found. Click &ldquo;+ Add Customer&rdquo; to add a customer
                          profile.
                        </td>
                      </tr>
                    ) : (
                      customers.map((c) => (
                        <tr key={c.id} className="transition-colors hover:bg-[#F9FAFB]">
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-[#111827]">{c.name}</div>
                            {c.location ? (
                              <div className="mt-0.5 text-xs text-[#6B7280]">{c.location}</div>
                            ) : null}
                          </td>
                          <td className="px-4 py-3.5 font-medium text-[#374151]">
                            {maskPhone(c.phone)}
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="inline-flex items-center rounded-full border border-[#D1D5DB] bg-[#F9FAFB] px-3 py-1 text-xs font-medium text-[#374151]">
                              {c.customer_type}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <button
                              type="button"
                              onClick={() => setVehiclesCustomer(c)}
                              className="text-sm font-semibold text-[#104D45] underline underline-offset-2 hover:text-[#0D4039]"
                            >
                              {c.linked_vehicles_count}{" "}
                              {c.linked_vehicles_count === 1 ? "vehicle" : "vehicles"}
                            </button>
                            {c.primary_rc ? (
                              <div className="mt-0.5 text-xs text-[#6B7280]">{c.primary_rc}</div>
                            ) : null}
                          </td>
                          <td className="px-4 py-3.5 text-[#374151]">
                            {c.last_puc_test_at ? formatDate(c.last_puc_test_at) : "—"}
                          </td>
                          <td className="px-4 py-3.5">
                            <ConsentBadge consent={c.reminder_consent} />
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center justify-end gap-2">
                              <a
                                href={`https://wa.me/${c.phone.replace(/\D/g, "")}`}
                                target="_blank"
                                rel="noreferrer"
                                aria-label={`WhatsApp ${c.name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E5F9D4] transition-colors hover:bg-[#DCF7C5]"
                              >
                                <WhatsAppIcon className="h-4 w-4" />
                              </a>

                              <a
                                href={`tel:${c.phone}`}
                                aria-label={`Call ${c.name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F4F6] text-[#374151] transition-colors hover:bg-[#E5E7EB]"
                              >
                                <Phone className="h-4 w-4" />
                              </a>

                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <button
                                    type="button"
                                    aria-label={`Actions for ${c.name}`}
                                    className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#4B5563] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827]"
                                  >
                                    <MoreHorizontal className="h-4 w-4" />
                                  </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-48">
                                  <DropdownMenuItem onClick={() => openEditModal(c)}>
                                    <Pencil className="mr-2 h-4 w-4" />
                                    <span>Edit profile</span>
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => openEditModal(c)}>
                                    <Car className="mr-2 h-4 w-4" />
                                    <span>Manage vehicles</span>
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => setHistoryCustomer(c)}>
                                    <FileText className="mr-2 h-4 w-4" />
                                    <span>PUC test history</span>
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => openEditModal(c)}>
                                    <Bell className="mr-2 h-4 w-4" />
                                    <span>Reminder preferences</span>
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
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
                  Showing {startItem}–{endItem} of {total.toLocaleString("en-IN")} customers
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

      {/* Add Customer Modal */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Add Customer</DialogTitle>
            <DialogDescription>
              Create a customer profile with linked vehicles and reminder preferences.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateSubmit} className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="cust-name"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Customer Name
                </label>
                <input
                  id="cust-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ajay Menon"
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                />
              </div>
              <div>
                <label
                  htmlFor="cust-phone"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Mobile Number
                </label>
                <input
                  id="cust-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+919876512345"
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="cust-type"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Type
                </label>
                <select
                  id="cust-type"
                  value={customerType}
                  onChange={(e) => setCustomerType(e.target.value as CustomerType)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                >
                  <option value="Individual">Individual</option>
                  <option value="Business">Business</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="cust-consent"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Reminder Consent
                </label>
                <select
                  id="cust-consent"
                  value={consent}
                  onChange={(e) => setConsent(e.target.value as ReminderConsent)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                >
                  <option value="Opted in">Opted in</option>
                  <option value="Not set">Not set</option>
                  <option value="Opted out">Opted out</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="cust-centre"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Primary Centre
                </label>
                <select
                  id="cust-centre"
                  value={centreId}
                  onChange={(e) => setCentreId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                >
                  <option value="">None</option>
                  {centres.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="cust-location"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Location
                </label>
                <input
                  id="cust-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g. Thodupuzha, Idukki"
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="cust-rcs" className="mb-1 block text-xs font-medium text-[#374151]">
                Linked RC Numbers (comma separated)
              </label>
              <input
                id="cust-rcs"
                type="text"
                value={linkedRcs}
                onChange={(e) =>
                  setLinkedRcs(
                    e.target.value
                      .split(",")
                      .map((part) => normalizeRcNumber(part))
                      .join(", ")
                  )
                }
                placeholder="KL07AB1234, KL07CD5678"
                className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] uppercase outline-none focus:border-[#104D45] focus:bg-white"
              />
            </div>

            <DialogFooter>
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="h-10 rounded-full border border-[#E5E7EB] px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createCustomerMutation.isPending}
                className="h-10 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white hover:bg-[#0D4039] disabled:opacity-60"
              >
                {createCustomerMutation.isPending ? "Saving..." : "Save Customer"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Customer Modal */}
      <Dialog
        open={Boolean(editingCustomer)}
        onOpenChange={(open) => !open && setEditingCustomer(null)}
      >
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Edit Customer Profile</DialogTitle>
            <DialogDescription>
              Update profile, linked vehicles, or reminder preferences.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditSubmit} className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="edit-cust-name"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Customer Name
                </label>
                <input
                  id="edit-cust-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                />
              </div>
              <div>
                <label
                  htmlFor="edit-cust-phone"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Mobile Number
                </label>
                <input
                  id="edit-cust-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="edit-cust-type"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Type
                </label>
                <select
                  id="edit-cust-type"
                  value={customerType}
                  onChange={(e) => setCustomerType(e.target.value as CustomerType)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                >
                  <option value="Individual">Individual</option>
                  <option value="Business">Business</option>
                </select>
              </div>
              <div>
                <label
                  htmlFor="edit-cust-consent"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Reminder Consent
                </label>
                <select
                  id="edit-cust-consent"
                  value={consent}
                  onChange={(e) => setConsent(e.target.value as ReminderConsent)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                >
                  <option value="Opted in">Opted in</option>
                  <option value="Not set">Not set</option>
                  <option value="Opted out">Opted out</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="edit-cust-centre"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Primary Centre
                </label>
                <select
                  id="edit-cust-centre"
                  value={centreId}
                  onChange={(e) => setCentreId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                >
                  <option value="">None</option>
                  {centres.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="edit-cust-location"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Location
                </label>
                <input
                  id="edit-cust-location"
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="edit-cust-rcs"
                className="mb-1 block text-xs font-medium text-[#374151]"
              >
                Linked RC Numbers (comma separated)
              </label>
              <input
                id="edit-cust-rcs"
                type="text"
                value={linkedRcs}
                onChange={(e) => setLinkedRcs(e.target.value.toUpperCase())}
                className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] uppercase outline-none focus:border-[#104D45] focus:bg-white"
              />
            </div>

            <DialogFooter>
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                className="h-10 rounded-full border border-[#E5E7EB] px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={updateCustomerMutation.isPending}
                className="h-10 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white hover:bg-[#0D4039] disabled:opacity-60"
              >
                {updateCustomerMutation.isPending ? "Saving..." : "Save Changes"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Linked Vehicles Modal */}
      <Dialog
        open={Boolean(vehiclesCustomer)}
        onOpenChange={(open) => !open && setVehiclesCustomer(null)}
      >
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>{vehiclesCustomer?.name} — Vehicles</DialogTitle>
            <DialogDescription>
              Linked vehicle registration numbers for this customer.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {vehiclesCustomer?.linked_rc_numbers ? (
              vehiclesCustomer.linked_rc_numbers.split(",").map((rc) => (
                <div
                  key={rc.trim()}
                  className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-2.5 text-sm font-semibold text-[#111827]"
                >
                  <span>{rc.trim()}</span>
                  <Car className="h-4 w-4 text-[#104D45]" />
                </div>
              ))
            ) : (
              <p className="text-sm text-[#6B7280]">No vehicles linked yet.</p>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* PUC Test History Modal */}
      <Dialog
        open={Boolean(historyCustomer)}
        onOpenChange={(open) => !open && setHistoryCustomer(null)}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-[680px]">
          <DialogHeader>
            <DialogTitle>{historyCustomer?.name} — PUC Test History</DialogTitle>
            <DialogDescription>
              All PUC tests opted by {historyCustomer?.name} ({historyCustomer?.phone}).
            </DialogDescription>
          </DialogHeader>
          {historyQuery.isLoading ? (
            <div className="space-y-2 py-4">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-12 w-full rounded-xl" />
              ))}
            </div>
          ) : (historyQuery.data?.items ?? []).length === 0 ? (
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-6 text-center text-sm text-[#6B7280]">
              No PUC test records found for this customer.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[#E5E7EB]">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-[#F9FAFB] font-semibold text-[#374151]">
                    <th className="px-3 py-2.5">Tested On</th>
                    <th className="px-3 py-2.5">RC Number</th>
                    <th className="px-3 py-2.5">Vehicle / BS</th>
                    <th className="px-3 py-2.5">Centre</th>
                    <th className="px-3 py-2.5">Valid Until</th>
                    <th className="px-3 py-2.5">Fee</th>
                    <th className="px-3 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F4F6]">
                  {(historyQuery.data?.items ?? []).map((rec) => (
                    <tr key={rec.id} className="hover:bg-[#F9FAFB]">
                      <td className="px-3 py-2.5 font-medium text-[#111827]">
                        {formatDate(rec.tested_at)}
                      </td>
                      <td className="px-3 py-2.5 font-semibold text-[#104D45]">
                        {rec.rc_number}
                      </td>
                      <td className="px-3 py-2.5 text-[#374151]">
                        {rec.vehicle_type} · {rec.bs_norm}
                      </td>
                      <td className="px-3 py-2.5 text-[#374151]">{rec.centre_name}</td>
                      <td className="px-3 py-2.5 text-[#374151]">
                        {rec.valid_until ? formatDate(rec.valid_until) : "—"}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-[#111827]">
                        ₹{Number(rec.test_fee).toLocaleString("en-IN")}
                      </td>
                      <td className="px-3 py-2.5">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 font-semibold ${
                            rec.status === "Passed"
                              ? "bg-[#E5F9D4] text-[#166534]"
                              : rec.status === "Failed"
                                ? "bg-[#FEE2E2] text-[#991B1B]"
                                : "bg-[#FEF3C7] text-[#92400E]"
                          }`}
                        >
                          {rec.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <DialogFooter>
            <button
              type="button"
              onClick={() => setHistoryCustomer(null)}
              className="h-9 rounded-lg border px-4 text-sm font-medium"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                setHistoryCustomer(null);
                router.push("/desk/tests");
              }}
              className="h-9 rounded-lg bg-[#104D45] px-4 text-sm font-semibold text-white"
            >
              Open Tests Page
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
