"use client";

import {
  AlertTriangle,
  Building2,
  Calendar,
  Car,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Filter,
  Fuel,
  History,
  Layers,
  Link2,
  MessageCircle,
  MoreHorizontal,
  Paperclip,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  UserCheck,
  UserPlus,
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
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  useAddEnquiryActivity,
  useUpdateInsuranceEnquiryStatus,
  useUploadEnquiryQuotation,
} from "@/features/owner/hooks/use-owner";
import type {
  InsuranceEnquiry,
  InsuranceEnquiryStatus,
  OwnerCentreOption,
} from "@/features/owner/types/owner.types";
import { cn, formatDate, normalizeRcNumber } from "@/lib/utils";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";

const STATUS_TABS: Array<{ id: "All" | InsuranceEnquiryStatus; label: string }> = [
  { id: "All", label: "All" },
  { id: "New", label: "New" },
  { id: "Contacted", label: "Contacted" },
  { id: "Quote Shared", label: "Quote Shared" },
  { id: "Follow-up", label: "Follow-up" },
  { id: "Converted", label: "Converted" },
  { id: "Closed", label: "Closed" },
];

function EnquiryStatusPill({ status }: { status: string }) {
  if (status === "New" || status === "Open") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
        <Sparkles className="h-3 w-3" />
        {status === "Open" ? "New" : status}
      </span>
    );
  }
  if (status === "Contacted") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DBEAFE] px-3 py-1 text-xs font-semibold text-[#1E40AF]">
        <MessageCircle className="h-3 w-3" />
        Contacted
      </span>
    );
  }
  if (status === "Quote Shared") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EDE9FE] px-3 py-1 text-xs font-semibold text-[#5B21B6]">
        <FileText className="h-3 w-3" />
        Quote Shared
      </span>
    );
  }
  if (status === "Follow-up") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#92400E]">
        <RefreshCw className="h-3 w-3" />
        Follow-up
      </span>
    );
  }
  if (status === "Converted") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] px-3 py-1 text-xs font-semibold text-[#166534]">
        <Check className="h-3 w-3" />
        Converted
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F4F6] px-3 py-1 text-xs font-semibold text-[#4B5563]">
      <XCircle className="h-3 w-3" />
      {status}
    </span>
  );
}

interface InsuranceEnquiriesTabProps {
  enquiries: InsuranceEnquiry[];
  centres: OwnerCentreOption[];
  staffNames: string[];
  selectedCentreId: string;
  onSelectCentreId: (id: string) => void;
  onConvertToPolicy: (enquiry: InsuranceEnquiry) => void;
  initialSelectedEnquiryId?: string | null;
  canRenewPolicy?: boolean;
}

export function InsuranceEnquiriesTab({
  enquiries,
  centres,
  staffNames,
  selectedCentreId,
  onSelectCentreId,
  onConvertToPolicy,
  initialSelectedEnquiryId = null,
  canRenewPolicy = true,
}: InsuranceEnquiriesTabProps) {
  const updateEnquiryMutation = useUpdateInsuranceEnquiryStatus();
  const addActivityMutation = useAddEnquiryActivity();
  const uploadQuoteMutation = useUploadEnquiryQuotation();

  const [selectedEnquiryId, setSelectedEnquiryId] = React.useState<string | null>(
    initialSelectedEnquiryId
  );

  React.useEffect(() => {
    if (initialSelectedEnquiryId) {
      setSelectedEnquiryId(initialSelectedEnquiryId);
    }
  }, [initialSelectedEnquiryId]);

  // Filters
  const [statusTab, setStatusTab] = React.useState<"All" | InsuranceEnquiryStatus>("All");
  const [search, setSearch] = React.useState("");
  const [typeFilter, setTypeFilter] = React.useState("Enquiry Type");
  const [staffFilter, setStaffFilter] = React.useState("Assigned Staff");
  const [dateFilter, setDateFilter] = React.useState("Follow-up Date");
  const [overdueOnly, setOverdueOnly] = React.useState(false);
  const [page, setPage] = React.useState(1);
  const pageSize = 7;

  // Action Modals
  const [activityTarget, setActivityTarget] = React.useState<InsuranceEnquiry | null>(null);
  const [activityKind, setActivityKind] = React.useState<"call" | "whatsapp" | "note">("call");
  const [activityMessage, setActivityMessage] = React.useState("");

  const [rescheduleTarget, setRescheduleTarget] = React.useState<InsuranceEnquiry | null>(null);
  const [rescheduleDate, setRescheduleDate] = React.useState("");

  const [assignTarget, setAssignTarget] = React.useState<InsuranceEnquiry | null>(null);
  const [assignStaffName, setAssignStaffName] = React.useState("");
  const [lostTarget, setLostTarget] = React.useState<InsuranceEnquiry | null>(null);
  const [lostReason, setLostReason] = React.useState("Price too high");
  const [lostRemark, setLostRemark] = React.useState("");

  const quoteInputRef = React.useRef<HTMLInputElement | null>(null);
  const [quoteUploadId, setQuoteUploadId] = React.useState<string | null>(null);

  const selectedEnquiry = React.useMemo(
    () => enquiries.find((e) => e.id === selectedEnquiryId) ?? null,
    [enquiries, selectedEnquiryId]
  );

  const statusCounts = React.useMemo(() => {
    const counts: Record<string, number> = {
      All: enquiries.length,
      New: 0,
      Contacted: 0,
      "Quote Shared": 0,
      "Follow-up": 0,
      Converted: 0,
      Closed: 0,
      Overdue: 0,
    };
    for (const e of enquiries) {
      const normalized = e.status === "Open" ? "New" : e.status === "Lost" ? "Closed" : e.status;
      counts[normalized] = (counts[normalized] ?? 0) + 1;
      if (e.is_overdue) counts.Overdue = (counts.Overdue ?? 0) + 1;
    }
    return counts;
  }, [enquiries]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    const todayStr = new Date().toISOString().slice(0, 10);
    return enquiries.filter((e) => {
      const normalizedStatus =
        e.status === "Open" ? "New" : e.status === "Lost" ? "Closed" : e.status;
      if (statusTab !== "All" && normalizedStatus !== statusTab) return false;
      if (selectedCentreId !== "all" && e.centre_id !== selectedCentreId) return false;
      if (typeFilter !== "Enquiry Type" && e.enquiry_type !== typeFilter) return false;
      if (staffFilter !== "Assigned Staff" && (e.assigned_to ?? "") !== staffFilter) return false;
      if (overdueOnly && !e.is_overdue) return false;
      if (dateFilter === "Today" && (!e.followup_at || e.followup_at.slice(0, 10) !== todayStr)) {
        return false;
      }
      if (dateFilter === "Overdue" && !e.is_overdue) return false;
      if (q) {
        const compactQ = normalizeRcNumber(q);
        const hay = `${e.rc_number} ${e.customer_name} ${e.customer_phone} ${e.code}`.toLowerCase();
        const rcHit = compactQ ? normalizeRcNumber(e.rc_number).includes(compactQ) : false;
        if (!hay.includes(q) && !rcHit) return false;
      }
      return true;
    });
  }, [
    enquiries,
    statusTab,
    selectedCentreId,
    typeFilter,
    staffFilter,
    overdueOnly,
    dateFilter,
    search,
  ]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const activeCentre = centres.find((c) => c.id === selectedCentreId);

  const handleQuoteFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !quoteUploadId) return;
    await uploadQuoteMutation.mutateAsync({ enquiryId: quoteUploadId, file });
    setQuoteUploadId(null);
  };

  const triggerQuoteUpload = (enqId: string) => {
    setQuoteUploadId(enqId);
    quoteInputRef.current?.click();
  };

  return (
    <>
      {selectedEnquiry ? (
        <div className="space-y-4">
          <input
            ref={quoteInputRef}
            type="file"
            accept="application/pdf,image/png,image/jpeg,image/webp"
            onChange={(e) => void handleQuoteFileChange(e)}
            className="hidden"
          />

          {/* Top Detail Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => setSelectedEnquiryId(null)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
              >
                <ChevronLeft className="h-4 w-4" />
                <span>Enquiries</span>
              </button>
              <span className="text-xl font-bold text-[#111827]">{selectedEnquiry.code}</span>
              <EnquiryStatusPill status={selectedEnquiry.status} />
            </div>

            <div className="flex flex-col items-end gap-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                {selectedEnquiry.status !== "Closed" && selectedEnquiry.status !== "Converted" ? (
                  <button
                    type="button"
                    onClick={() =>
                      void updateEnquiryMutation.mutateAsync({
                        enquiryId: selectedEnquiry.id,
                        status: "Closed",
                      })
                    }
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
                  >
                    <XCircle className="h-4 w-4" />
                    <span>Close Enquiry</span>
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={() => onConvertToPolicy(selectedEnquiry)}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white hover:bg-[#0B3B35]"
                >
                  <Check className="h-4 w-4" />
                  <span>Convert to Policy</span>
                </button>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-medium text-[#166534]">
                <Link2 className="h-3 w-3" />
                <span>Policy will use the linked customer and vehicle.</span>
              </div>
            </div>
          </div>

          {/* Two-Column Detail Grid */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left Card: Customer & Vehicle + Enquiry Details */}
            <div className="rounded-3xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs lg:col-span-5">
              <div className="mb-4 rounded-xl bg-[#F3F4F6]/80 px-4 py-2 text-sm font-bold text-[#111827]">
                Customer &amp; Vehicle
              </div>

              <div className="divide-y divide-[#F3F4F6] text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div className="flex items-center gap-2.5 text-[#4B5563]">
                    <Car className="h-4 w-4 text-[#6B7280]" />
                    <span>RC Number</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-[#111827]">{selectedEnquiry.rc_number}</span>
                    {selectedEnquiry.has_linked_vehicle ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#E5F9D4] px-2.5 py-0.5 text-[11px] font-semibold text-[#166534]">
                        <Check className="h-3 w-3" />
                        Existing vehicle linked
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div className="flex items-center gap-2.5 text-[#4B5563]">
                    <UserCheck className="h-4 w-4 text-[#6B7280]" />
                    <span>Customer</span>
                  </div>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <div className="text-right">
                      <div className="font-bold text-[#111827]">
                        {selectedEnquiry.customer_name}
                      </div>
                      <div className="text-xs text-[#6B7280]">{selectedEnquiry.customer_phone}</div>
                    </div>
                    {selectedEnquiry.has_linked_customer ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#E5F9D4] px-2.5 py-0.5 text-[11px] font-semibold text-[#166534]">
                        <Check className="h-3 w-3" />
                        Existing customer linked
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-2.5 text-[#4B5563]">
                    <Car className="h-4 w-4 text-[#6B7280]" />
                    <span>Vehicle Type</span>
                  </div>
                  <span className="font-semibold text-[#111827]">
                    {selectedEnquiry.vehicle_type ?? "Car / LMV"}
                  </span>
                </div>

                <div className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-2.5 text-[#4B5563]">
                    <Fuel className="h-4 w-4 text-[#6B7280]" />
                    <span>Fuel</span>
                  </div>
                  <span className="font-semibold text-[#111827]">
                    {selectedEnquiry.fuel_type ?? "Petrol"}
                  </span>
                </div>
              </div>

              <div className="mt-5 mb-4 rounded-xl bg-[#F3F4F6]/80 px-4 py-2 text-sm font-bold text-[#111827]">
                Enquiry Details
              </div>

              <div className="divide-y divide-[#F3F4F6] text-sm">
                <div className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-2.5 text-[#4B5563]">
                    <Building2 className="h-4 w-4 text-[#6B7280]" />
                    <span>Centre</span>
                  </div>
                  <span className="font-semibold text-[#111827]">
                    {selectedEnquiry.centre_name}
                  </span>
                </div>

                <div className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-2.5 text-[#4B5563]">
                    <Layers className="h-4 w-4 text-[#6B7280]" />
                    <span>Enquiry Type</span>
                  </div>
                  <span className="font-semibold text-[#111827]">
                    {selectedEnquiry.enquiry_type}
                  </span>
                </div>

                <div className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-2.5 text-[#4B5563]">
                    <FileText className="h-4 w-4 text-[#6B7280]" />
                    <span>Source</span>
                  </div>
                  <span className="font-semibold text-[#111827]">{selectedEnquiry.source}</span>
                </div>

                <div className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-2.5 text-[#4B5563]">
                    <UserPlus className="h-4 w-4 text-[#6B7280]" />
                    <span>Assigned To</span>
                  </div>
                  <select
                    value={selectedEnquiry.assigned_to ?? ""}
                    onChange={(e) =>
                      void updateEnquiryMutation.mutateAsync({
                        enquiryId: selectedEnquiry.id,
                        assigned_to: e.target.value,
                      })
                    }
                    className="h-9 rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm font-medium text-[#111827]"
                  >
                    <option value="">Unassigned</option>
                    {staffNames.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div className="flex items-center gap-2.5 text-[#4B5563]">
                    <Calendar className="h-4 w-4 text-[#6B7280]" />
                    <span>Next Follow-up</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#111827]">
                      {selectedEnquiry.followup_at
                        ? formatDate(selectedEnquiry.followup_at, "dd MMM yyyy, hh:mm a")
                        : "Not scheduled"}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setRescheduleTarget(selectedEnquiry);
                        setRescheduleDate(
                          selectedEnquiry.followup_at
                            ? selectedEnquiry.followup_at.slice(0, 16)
                            : new Date().toISOString().slice(0, 16)
                        );
                      }}
                      className="inline-flex h-8 items-center gap-1 rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#374151] hover:bg-[#F9FAFB]"
                    >
                      <Calendar className="h-3.5 w-3.5" />
                      <span>Reschedule</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <a
                  href={`tel:${selectedEnquiry.customer_phone}`}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#E5F9D4] text-sm font-semibold text-[#166534] hover:bg-[#D5F5BC]"
                >
                  <Phone className="h-4 w-4" />
                  <span>Call</span>
                </a>
                <a
                  href={`https://wa.me/${selectedEnquiry.customer_phone.replace(/\D/g, "")}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#E5F9D4] text-sm font-semibold text-[#166534] hover:bg-[#D5F5BC]"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>

            {/* Right Column: Activity History & Quotations */}
            <div className="space-y-5 lg:col-span-7">
              <div className="rounded-3xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs">
                <div className="mb-5 flex items-center justify-between gap-3">
                  <h2 className="text-lg font-bold text-[#111827]">Activity History</h2>
                  <button
                    type="button"
                    onClick={() => {
                      setActivityTarget(selectedEnquiry);
                      setActivityKind("call");
                      setActivityMessage("");
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#104D45] px-4 text-xs font-semibold text-white hover:bg-[#0B3B35]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Record Activity</span>
                  </button>
                </div>

                {selectedEnquiry.activities.length === 0 ? (
                  <p className="py-6 text-center text-sm text-[#6B7280]">
                    No activity recorded yet.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {selectedEnquiry.activities.map((act) => (
                      <div key={act.id} className="flex items-start gap-3">
                        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E5F9D4] text-[#104D45]">
                          {act.kind === "whatsapp" ? (
                            <MessageCircle className="h-4 w-4" />
                          ) : act.kind === "call" ? (
                            <Phone className="h-4 w-4" />
                          ) : act.kind === "quote" ? (
                            <Paperclip className="h-4 w-4" />
                          ) : (
                            <FileText className="h-4 w-4" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-[#111827]">
                            {formatDate(act.created_at, "dd MMM yyyy, hh:mm a")} • {act.actor}
                          </div>
                          <div className="mt-1.5 rounded-xl bg-[#F3F4F6] px-3.5 py-2.5 text-sm text-[#374151]">
                            {act.message}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-3xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h2 className="text-lg font-bold text-[#111827]">Quotations</h2>
                  <button
                    type="button"
                    disabled={uploadQuoteMutation.isPending}
                    onClick={() => triggerQuoteUpload(selectedEnquiry.id)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 text-xs font-semibold text-[#111827] hover:bg-[#F9FAFB]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>{uploadQuoteMutation.isPending ? "Uploading..." : "Attach Quote"}</span>
                  </button>
                </div>

                {selectedEnquiry.quotations.length === 0 ? (
                  <p className="py-4 text-center text-sm text-[#6B7280]">
                    No quotation files attached yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {selectedEnquiry.quotations.map((q) => (
                      <div
                        key={q.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] px-4 py-3"
                      >
                        <div className="flex items-center gap-3">
                          <span className="inline-flex rounded-lg bg-red-100 px-2 py-1 text-[10px] font-bold text-red-700">
                            FILE
                          </span>
                          <span className="text-sm font-medium text-[#111827]">{q.filename}</span>
                        </div>
                        <a
                          href={q.file_url}
                          target="_blank"
                          rel="noreferrer"
                          download={q.filename}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F3F4F6]"
                          title="Download quotation"
                        >
                          <Download className="h-4 w-4" />
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <input
            ref={quoteInputRef}
            type="file"
            accept="application/pdf,image/png,image/jpeg,image/webp"
            onChange={(e) => void handleQuoteFileChange(e)}
            className="hidden"
          />

          {/* Status Filter Pills */}
          <div className="flex w-full max-w-full [scrollbar-width:none] items-center gap-1.5 overflow-x-auto pb-0.5 whitespace-nowrap [-ms-overflow-style:none] sm:flex-wrap sm:gap-2 sm:overflow-visible sm:pb-0 [&::-webkit-scrollbar]:hidden">
            {STATUS_TABS.map((tab) => {
              const isActive = statusTab === tab.id;
              const count = statusCounts[tab.id] ?? 0;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setStatusTab(tab.id);
                    setPage(1);
                  }}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors sm:gap-2 sm:px-4 sm:py-2",
                    isActive
                      ? "bg-[#9EE647] text-[#111827] shadow-2xs"
                      : "border border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F9FAFB]"
                  )}
                >
                  <span>{tab.label}</span>
                  <span className="font-bold">{count}</span>
                </button>
              );
            })}
          </div>

          {/* Search & Filters Bar */}
          <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#E5E7EB]/80 bg-white p-2.5 shadow-xs sm:gap-2.5 sm:p-3">
            <div className="relative min-w-0 basis-full lg:min-w-[220px] lg:flex-1 lg:basis-auto">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280] sm:left-3.5 sm:h-4 sm:w-4" />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search RC number, name or mobile"
                className="h-9 w-full rounded-full border border-[#E5E7EB] bg-[#F9FAFB] pr-3 pl-8 text-xs text-[#111827] outline-none focus:border-[#104D45] focus:bg-white sm:h-10 sm:pr-4 sm:pl-10 sm:text-sm"
              />
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#C6EFA4] bg-[#E5F9D4]/80 px-2.5 text-xs font-semibold text-[#111827] sm:h-10 sm:flex-none sm:gap-2 sm:px-4"
                >
                  <Building2 className="h-3.5 w-3.5 shrink-0 text-[#104D45]" />
                  <span className="truncate">
                    {activeCentre ? activeCentre.name : "All Centres"}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => onSelectCentreId("all")}>
                  All Centres
                </DropdownMenuItem>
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
                  className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 text-xs font-medium text-[#111827] sm:h-10 sm:flex-none sm:gap-2 sm:px-4"
                >
                  <span className="truncate">{typeFilter}</span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B7280]" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {["Enquiry Type", "New Policy", "Renewal"].map((t) => (
                  <DropdownMenuItem key={t} onClick={() => setTypeFilter(t)}>
                    {t}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 text-xs font-medium text-[#111827] sm:h-10 sm:flex-none sm:gap-2 sm:px-4"
                >
                  <span className="truncate">{staffFilter}</span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B7280]" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setStaffFilter("Assigned Staff")}>
                  All Staff
                </DropdownMenuItem>
                {staffNames.map((s) => (
                  <DropdownMenuItem key={s} onClick={() => setStaffFilter(s)}>
                    {s}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 text-xs font-medium text-[#111827] sm:h-10 sm:flex-none sm:gap-2 sm:px-4"
                >
                  <span className="truncate">{dateFilter}</span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B7280]" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {["Follow-up Date", "Today", "Overdue"].map((d) => (
                  <DropdownMenuItem key={d} onClick={() => setDateFilter(d)}>
                    {d}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <button
              type="button"
              onClick={() => setPage(1)}
              className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#104D45] px-3 text-xs font-semibold text-white sm:h-10 sm:flex-none sm:gap-2 sm:px-4"
            >
              <Filter className="h-3.5 w-3.5" />
              <span>Filter</span>
            </button>

            <label className="flex cursor-pointer items-center gap-2 px-1 text-xs font-medium text-[#374151]">
              <input
                type="checkbox"
                checked={overdueOnly}
                onChange={(e) => {
                  setOverdueOnly(e.target.checked);
                  setPage(1);
                }}
                className="h-4 w-4 rounded border-[#D1D5DB]"
              />
              <span>Overdue only</span>
            </label>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3 py-1.5 text-xs font-semibold text-[#92400E]">
              <AlertTriangle className="h-3.5 w-3.5" />
              <span>{statusCounts.Overdue} overdue</span>
            </span>
          </div>

          {/* Table Card */}
          <div className="rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead>
                  <tr className="rounded-xl bg-[#F3F4F6]/80 text-xs font-semibold text-[#374151]">
                    <th className="rounded-l-xl px-4 py-3">RC Number / Customer</th>
                    <th className="px-4 py-3">Centre</th>
                    <th className="px-4 py-3">Enquiry Type</th>
                    <th className="px-4 py-3">Assigned To</th>
                    <th className="px-4 py-3">Next Follow-up</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="rounded-r-xl px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F4F6]">
                  {paged.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-sm text-[#6B7280]">
                        No insurance enquiries match your filters.
                      </td>
                    </tr>
                  ) : (
                    paged.map((enq) => (
                      <tr
                        key={enq.id}
                        onClick={() => setSelectedEnquiryId(enq.id)}
                        className="cursor-pointer transition-colors hover:bg-[#F9FAFB]"
                      >
                        <td className="px-4 py-3.5">
                          <div className="font-bold text-[#111827]">{enq.rc_number}</div>
                          <div className="text-xs text-[#6B7280]">
                            {enq.customer_name} / {enq.customer_phone}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-[#374151]">{enq.centre_name}</td>
                        <td className="px-4 py-3.5 text-[#374151]">{enq.enquiry_type}</td>
                        <td className="px-4 py-3.5 text-[#374151]">{enq.assigned_to ?? "—"}</td>
                        <td className="px-4 py-3.5">
                          {enq.followup_at ? (
                            enq.is_overdue ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEE2E2] px-2.5 py-1 text-xs font-semibold text-[#991B1B]">
                                <AlertTriangle className="h-3 w-3" />
                                {formatDate(enq.followup_at, "dd MMM yyyy, hh:mm a")}
                              </span>
                            ) : (
                              <span className="text-xs text-[#374151]">
                                {formatDate(enq.followup_at, "dd MMM yyyy, hh:mm a")}
                              </span>
                            )
                          ) : (
                            <span className="text-xs text-[#9CA3AF]">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <EnquiryStatusPill status={enq.status} />
                        </td>
                        <td className="px-4 py-3.5 text-right" onClick={(e) => e.stopPropagation()}>
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <a
                              href={`https://wa.me/${enq.customer_phone.replace(/\D/g, "")}`}
                              target="_blank"
                              rel="noreferrer"
                              aria-label={`WhatsApp ${enq.customer_name}`}
                              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E5F9D4] hover:bg-[#D5F5BC]"
                            >
                              <WhatsAppIcon className="h-4 w-4" />
                            </a>
                            <a
                              href={`tel:${enq.customer_phone}`}
                              className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F4F6] text-[#374151] hover:bg-[#E5E7EB]"
                            >
                              <Phone className="h-4 w-4" />
                            </a>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <button
                                  type="button"
                                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F4F6] text-[#374151] hover:bg-[#E5E7EB]"
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                </button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-52">
                                <DropdownMenuItem onClick={() => setSelectedEnquiryId(enq.id)}>
                                  <History className="h-4 w-4" /> View activity history
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setActivityTarget(enq);
                                    setActivityKind("call");
                                    setActivityMessage("");
                                  }}
                                >
                                  <MessageCircle className="h-4 w-4" /> Record call / remark
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => triggerQuoteUpload(enq.id)}>
                                  <Paperclip className="h-4 w-4" /> Attach quotation
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setRescheduleTarget(enq);
                                    setRescheduleDate(
                                      enq.followup_at
                                        ? enq.followup_at.slice(0, 16)
                                        : new Date().toISOString().slice(0, 16)
                                    );
                                  }}
                                >
                                  <Calendar className="h-4 w-4" /> Reschedule follow-up
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setAssignTarget(enq);
                                    setAssignStaffName(enq.assigned_to ?? "");
                                  }}
                                >
                                  <UserPlus className="h-4 w-4" /> Assign staff
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                {canRenewPolicy ? (
                                  <DropdownMenuItem onClick={() => onConvertToPolicy(enq)}>
                                    <Check className="h-4 w-4" /> Convert to policy
                                  </DropdownMenuItem>
                                ) : null}
                                <DropdownMenuItem
                                  onClick={() => {
                                    setLostTarget(enq);
                                    setLostReason(enq.lost_reason || "Price too high");
                                    setLostRemark("");
                                  }}
                                >
                                  <XCircle className="h-4 w-4 text-red-600" /> Mark as Lost
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() =>
                                    void updateEnquiryMutation.mutateAsync({
                                      enquiryId: enq.id,
                                      status: "Closed",
                                    })
                                  }
                                >
                                  <XCircle className="h-4 w-4" /> Close enquiry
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
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-[#6B7280]">
              <span>
                Showing {paged.length === 0 ? 0 : (page - 1) * pageSize + 1} –{" "}
                {(page - 1) * pageSize + paged.length} of {filtered.length} enquiries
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
        </div>
      )}

      {/* Record Call / Remark Modal */}
      <Dialog
        open={Boolean(activityTarget)}
        onOpenChange={(open) => {
          if (!open) setActivityTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Record Activity</DialogTitle>
            <DialogDescription>
              Log a call, WhatsApp message, or remark for {activityTarget?.rc_number}.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!activityTarget || !activityMessage.trim()) return;
              await addActivityMutation.mutateAsync({
                enquiryId: activityTarget.id,
                payload: { kind: activityKind, message: activityMessage.trim() },
              });
              setActivityTarget(null);
            }}
            className="space-y-3"
          >
            <select
              value={activityKind}
              onChange={(e) => setActivityKind(e.target.value as "call" | "whatsapp" | "note")}
              className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm"
            >
              <option value="call">Phone Call</option>
              <option value="whatsapp">WhatsApp Message</option>
              <option value="note">Internal Remark</option>
            </select>
            <textarea
              rows={3}
              required
              value={activityMessage}
              onChange={(e) => setActivityMessage(e.target.value)}
              placeholder="e.g., Customer requested revised quote for comprehensive policy."
              className="w-full rounded-xl border border-[#E5E7EB] p-3 text-sm"
            />
            <DialogFooter>
              <button
                type="button"
                onClick={() => setActivityTarget(null)}
                className="h-10 rounded-xl border px-4 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={addActivityMutation.isPending}
                className="h-10 rounded-xl bg-[#104D45] px-5 text-sm font-semibold text-white"
              >
                Save Activity
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Reschedule Follow-up Modal */}
      <Dialog
        open={Boolean(rescheduleTarget)}
        onOpenChange={(open) => {
          if (!open) setRescheduleTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-[380px]">
          <DialogHeader>
            <DialogTitle>Reschedule Follow-up</DialogTitle>
            <DialogDescription>
              Set next follow-up date and time for {rescheduleTarget?.rc_number}.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!rescheduleTarget || !rescheduleDate) return;
              await updateEnquiryMutation.mutateAsync({
                enquiryId: rescheduleTarget.id,
                followup_at: new Date(rescheduleDate).toISOString(),
                status: "Follow-up",
              });
              setRescheduleTarget(null);
            }}
            className="space-y-3"
          >
            <div className="flex items-center gap-2 rounded-xl border border-[#E5E7EB] px-3">
              <Clock className="h-4 w-4 text-[#6B7280]" />
              <input
                type="datetime-local"
                required
                value={rescheduleDate}
                onChange={(e) => setRescheduleDate(e.target.value)}
                className="h-10 w-full text-sm outline-none"
              />
            </div>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="h-10 rounded-xl border px-4 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 rounded-xl bg-[#104D45] px-5 text-sm font-semibold text-white"
              >
                Update Follow-up
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Assign Staff Modal */}
      <Dialog
        open={Boolean(assignTarget)}
        onOpenChange={(open) => {
          if (!open) setAssignTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-[380px]">
          <DialogHeader>
            <DialogTitle>Assign Staff</DialogTitle>
            <DialogDescription>
              Choose a staff member to handle {assignTarget?.rc_number}.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!assignTarget) return;
              await updateEnquiryMutation.mutateAsync({
                enquiryId: assignTarget.id,
                assigned_to: assignStaffName,
              });
              setAssignTarget(null);
            }}
            className="space-y-3"
          >
            <select
              value={assignStaffName}
              onChange={(e) => setAssignStaffName(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm"
            >
              <option value="">Unassigned</option>
              {staffNames.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setAssignTarget(null)}
                className="h-10 rounded-xl border px-4 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="h-10 rounded-xl bg-[#104D45] px-5 text-sm font-semibold text-white"
              >
                Assign
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Mark Lost Modal */}
      <Dialog
        open={Boolean(lostTarget)}
        onOpenChange={(open) => {
          if (!open) setLostTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Mark Enquiry as Lost</DialogTitle>
            <DialogDescription>
              Select why {lostTarget?.rc_number} did not renew so the owner can track drop-offs.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!lostTarget) return;
              await updateEnquiryMutation.mutateAsync({
                enquiryId: lostTarget.id,
                status: "Lost",
                lost_reason: lostReason,
                remark: lostRemark.trim() || undefined,
              });
              setLostTarget(null);
            }}
            className="space-y-3"
          >
            <div>
              <label className="mb-1 block text-xs font-medium text-[#374151]">
                Lost Reason <span className="text-red-500">*</span>
              </label>
              <select
                required
                value={lostReason}
                onChange={(e) => setLostReason(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm"
              >
                <option value="Price too high">Price too high</option>
                <option value="Renewed outside">Renewed outside</option>
                <option value="Vehicle sold">Vehicle sold</option>
                <option value="Not reachable">Not reachable</option>
                <option value="Not interested">Not interested</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#374151]">
                Remarks (optional)
              </label>
              <input
                type="text"
                value={lostRemark}
                onChange={(e) => setLostRemark(e.target.value)}
                placeholder="e.g. Customer renewed via dealer"
                className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm"
              />
            </div>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setLostTarget(null)}
                className="h-10 rounded-xl border px-4 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={updateEnquiryMutation.isPending}
                className="h-10 rounded-xl bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
              >
                {updateEnquiryMutation.isPending ? "Saving..." : "Confirm Lost"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
