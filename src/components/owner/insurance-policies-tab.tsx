"use client";

import {
  AlertCircle,
  Building2,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FilePlus2,
  Filter,
  History,
  ListChecks,
  MoreHorizontal,
  Pencil,
  Search,
  Share2,
  Shield,
  ShieldCheck,
  Upload,
} from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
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
import { InsurancePolicyDetailView } from "@/components/owner/insurance-policy-detail-view";
import {
  useUpdateInsurancePolicy,
  useUploadPolicyDocument,
} from "@/features/owner/hooks/use-owner";
import type {
  InsuranceEnquiry,
  InsurancePolicy,
  OwnerCentreOption,
} from "@/features/owner/types/owner.types";
import { formatDate, normalizeRcNumber } from "@/lib/utils";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";

function PolicyStatusPill({ status }: { status: string }) {
  if (status === "Active") {
    return (
      <span className="inline-flex rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
        Active
      </span>
    );
  }
  if (status === "Expiring Soon") {
    return (
      <span className="inline-flex rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#92400E]">
        Expiring Soon
      </span>
    );
  }
  if (status === "OD Expired" || status === "Expired") {
    return (
      <span className="inline-flex rounded-full bg-[#FEE2E2] px-3 py-1 text-xs font-semibold text-[#991B1B]">
        {status}
      </span>
    );
  }
  return (
    <span className="inline-flex rounded-full bg-[#F3F4F6] px-3 py-1 text-xs font-semibold text-[#4B5563]">
      {status}
    </span>
  );
}

function expiryDateClass(dateStr: string): string {
  const target = new Date(dateStr);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const diffDays = Math.floor((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return "font-semibold text-[#DC2626]";
  if (diffDays <= 30) return "font-semibold text-[#D97706]";
  return "font-semibold text-[#16A34A]";
}

interface InsurancePoliciesTabProps {
  policies: InsurancePolicy[];
  enquiries: InsuranceEnquiry[];
  centres: OwnerCentreOption[];
  selectedCentreId: string;
  onSelectCentreId: (id: string) => void;
  onCreateRenewalEnquiry: (policy: InsurancePolicy) => void;
  initialViewingPolicyId?: string | null;
}

export function InsurancePoliciesTab({
  policies,
  enquiries,
  centres,
  selectedCentreId,
  onSelectCentreId,
  onCreateRenewalEnquiry,
  initialViewingPolicyId = null,
}: InsurancePoliciesTabProps) {
  const updatePolicyMutation = useUpdateInsurancePolicy();
  const uploadDocMutation = useUploadPolicyDocument();

  const [search, setSearch] = React.useState("");
  const [insurerFilter, setInsurerFilter] = React.useState("Insurer");
  const [coverageFilter, setCoverageFilter] = React.useState("Coverage Type");
  const [expiryFilter, setExpiryFilter] = React.useState("Expiry Date");
  const [page, setPage] = React.useState(1);
  const pageSize = 6;

  const [viewingPolicyId, setViewingPolicyId] = React.useState<string | null>(
    initialViewingPolicyId
  );

  React.useEffect(() => {
    if (initialViewingPolicyId) {
      setViewingPolicyId(initialViewingPolicyId);
    }
  }, [initialViewingPolicyId]);
  const viewingPolicy = React.useMemo(
    () => (viewingPolicyId ? (policies.find((p) => p.id === viewingPolicyId) ?? null) : null),
    [policies, viewingPolicyId]
  );
  const [editingPolicy, setEditingPolicy] = React.useState<InsurancePolicy | null>(null);
  const [editInsurer, setEditInsurer] = React.useState("");
  const [editPolicyNo, setEditPolicyNo] = React.useState("");
  const [editType, setEditType] = React.useState("Comprehensive");
  const [editPremium, setEditPremium] = React.useState("");
  const [editOdExpiry, setEditOdExpiry] = React.useState("");
  const [editTpExpiry, setEditTpExpiry] = React.useState("");
  const [editStatus, setEditStatus] = React.useState<"Active" | "Cancelled">("Active");

  const docInputRef = React.useRef<HTMLInputElement | null>(null);
  const [docUploadPolicyId, setDocUploadPolicyId] = React.useState<string | null>(null);

  const insurers = React.useMemo(
    () => Array.from(new Set(policies.map((p) => p.insurer).filter(Boolean))).sort(),
    [policies]
  );

  const kpis = React.useMemo(() => {
    const total = policies.length;
    const active = policies.filter(
      (p) => p.status === "Active" || p.status === "Expiring Soon"
    ).length;
    const expiring = policies.filter((p) => p.status === "Expiring Soon").length;
    const expired = policies.filter(
      (p) => p.status === "Expired" || p.status === "OD Expired"
    ).length;
    return { total, active, expiring, expired };
  }, [policies]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return policies.filter((p) => {
      if (selectedCentreId !== "all" && p.centre_id !== selectedCentreId) return false;
      if (insurerFilter !== "Insurer" && p.insurer !== insurerFilter) return false;
      if (
        coverageFilter !== "Coverage Type" &&
        p.policy_type.toLowerCase() !== coverageFilter.toLowerCase()
      ) {
        return false;
      }
      if (expiryFilter === "Expiring Within 30 Days" && p.status !== "Expiring Soon") return false;
      if (expiryFilter === "Expired" && p.status !== "Expired" && p.status !== "OD Expired") {
        return false;
      }
      if (q) {
        const compactQ = normalizeRcNumber(q);
        const hay =
          `${p.rc_number} ${p.policy_number ?? ""} ${p.customer_name} ${p.insurer}`.toLowerCase();
        const rcHit = compactQ ? normalizeRcNumber(p.rc_number).includes(compactQ) : false;
        if (!hay.includes(q) && !rcHit) return false;
      }
      return true;
    });
  }, [policies, selectedCentreId, insurerFilter, coverageFilter, expiryFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);
  const activeCentre = centres.find((c) => c.id === selectedCentreId);

  const handleDocUploadChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !docUploadPolicyId) return;
    await uploadDocMutation.mutateAsync({ policyId: docUploadPolicyId, file });
    setDocUploadPolicyId(null);
  };

  const handleDownloadOrUploadDoc = (pol: InsurancePolicy) => {
    if (pol.document_url) {
      const link = document.createElement("a");
      link.href = pol.document_url;
      link.target = "_blank";
      link.download = pol.document_name ?? `${pol.rc_number}-policy.pdf`;
      link.click();
      return;
    }
    setDocUploadPolicyId(pol.id);
    docInputRef.current?.click();
  };

  const handleSharePolicy = (pol: InsurancePolicy) => {
    const msg = `Hi ${pol.customer_name}, your ${pol.policy_type} insurance policy (${pol.policy_number ?? pol.rc_number}) with ${pol.insurer} expires on ${formatDate(pol.tp_expiry_date ?? pol.expiry_date, "dd MMM yyyy")}.`;
    window.open(
      `https://wa.me/${pol.customer_phone.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const openEditModal = (pol: InsurancePolicy) => {
    setEditingPolicy(pol);
    setEditInsurer(pol.insurer);
    setEditPolicyNo(pol.policy_number ?? "");
    setEditType(pol.policy_type);
    setEditPremium(String(pol.premium_amount));
    setEditOdExpiry(pol.od_expiry_date ?? "");
    setEditTpExpiry(pol.tp_expiry_date ?? pol.expiry_date);
    setEditStatus(pol.status === "Cancelled" ? "Cancelled" : "Active");
  };

  return (
    <>
      {viewingPolicy ? (
        <InsurancePolicyDetailView
          policy={viewingPolicy}
          allPolicies={policies}
          enquiries={enquiries}
          onBack={() => setViewingPolicyId(null)}
          onEdit={(pol) => openEditModal(pol)}
          onCreateRenewalEnquiry={onCreateRenewalEnquiry}
        />
      ) : (
        <div className="space-y-4">
          <input
            ref={docInputRef}
            type="file"
            accept="application/pdf,image/png,image/jpeg,image/webp"
            onChange={(e) => void handleDocUploadChange(e)}
            className="hidden"
          />

          {/* 4 KPI Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="flex items-center gap-4 rounded-3xl border border-[#B5F073] bg-gradient-to-br from-[#B8F272] via-[#A9EB5E] to-[#98E24B] p-5 shadow-xs">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/80 text-[#104D45]">
                <Shield className="h-6 w-6" />
              </div>
              <div>
                <div className="text-sm font-medium text-[#111827]">Total Policies</div>
                <div className="mt-0.5 text-3xl font-bold tracking-tight text-[#111827]">
                  {kpis.total.toLocaleString("en-IN")}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#E5F9D4] text-[#104D45]">
                <ShieldCheck className="h-6 w-6" />
              </div>
              <div>
                <div className="text-sm font-medium text-[#4B5563]">Active Policies</div>
                <div className="mt-0.5 text-3xl font-bold tracking-tight text-[#111827]">
                  {kpis.active.toLocaleString("en-IN")}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FEF3C7] text-[#D97706]">
                <Calendar className="h-6 w-6" />
              </div>
              <div>
                <div className="text-sm font-medium text-[#4B5563]">Expiring Within 30 Days</div>
                <div className="mt-0.5 text-3xl font-bold tracking-tight text-[#111827]">
                  {kpis.expiring.toLocaleString("en-IN")}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FEE2E2] text-[#DC2626]">
                <AlertCircle className="h-6 w-6" />
              </div>
              <div>
                <div className="text-sm font-medium text-[#4B5563]">Expired Policies</div>
                <div className="mt-0.5 text-3xl font-bold tracking-tight text-[#111827]">
                  {kpis.expired.toLocaleString("en-IN")}
                </div>
              </div>
            </div>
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
                placeholder="Search RC number or policy number"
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
                  <span className="truncate">{insurerFilter}</span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B7280]" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setInsurerFilter("Insurer")}>
                  All Insurers
                </DropdownMenuItem>
                {insurers.map((ins) => (
                  <DropdownMenuItem key={ins} onClick={() => setInsurerFilter(ins)}>
                    {ins}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-4 text-xs font-medium text-[#111827]"
                >
                  <span>{coverageFilter}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-[#6B7280]" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {["Coverage Type", "Comprehensive", "Third-party", "Own damage"].map((c) => (
                  <DropdownMenuItem key={c} onClick={() => setCoverageFilter(c)}>
                    {c}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-4 text-xs font-medium text-[#111827]"
                >
                  <span>{expiryFilter}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-[#6B7280]" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {["Expiry Date", "Expiring Within 30 Days", "Expired"].map((ex) => (
                  <DropdownMenuItem key={ex} onClick={() => setExpiryFilter(ex)}>
                    {ex}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            <button
              type="button"
              onClick={() => setPage(1)}
              className="inline-flex h-10 items-center gap-2 rounded-full bg-[#104D45] px-4 text-xs font-semibold text-white"
            >
              <Filter className="h-3.5 w-3.5" />
              <span>Filter</span>
            </button>
          </div>

          {/* Policies Table Card */}
          <div className="rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left text-sm">
                <thead>
                  <tr className="rounded-xl bg-[#F3F4F6]/80 text-xs font-semibold text-[#374151]">
                    <th className="rounded-l-xl px-4 py-3">Vehicle (RC + customer name)</th>
                    <th className="px-4 py-3">Policy Number</th>
                    <th className="px-4 py-3">Insurer</th>
                    <th className="px-4 py-3">Coverage Type</th>
                    <th className="px-4 py-3">Premium</th>
                    <th className="px-4 py-3">Coverage Expiry</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="rounded-r-xl px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F4F6]">
                  {paged.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-12 text-center text-sm text-[#6B7280]">
                        No insurance policies match your filters.
                      </td>
                    </tr>
                  ) : (
                    paged.map((pol) => {
                      const tpDate = pol.tp_expiry_date ?? pol.expiry_date;
                      return (
                        <tr key={pol.id} className="transition-colors hover:bg-[#F9FAFB]">
                          <td className="px-4 py-3.5">
                            <div className="font-bold text-[#111827]">{pol.rc_number}</div>
                            <div className="text-xs text-[#6B7280]">{pol.customer_name}</div>
                          </td>
                          <td className="px-4 py-3.5 font-medium text-[#374151]">
                            {pol.policy_number ?? "—"}
                          </td>
                          <td className="px-4 py-3.5 text-[#374151]">{pol.insurer}</td>
                          <td className="px-4 py-3.5 text-[#374151]">{pol.policy_type}</td>
                          <td className="px-4 py-3.5 font-semibold text-[#111827]">
                            ₹{pol.premium_amount.toLocaleString("en-IN")}
                          </td>
                          <td className="px-4 py-3.5 text-xs">
                            {pol.od_expiry_date ? (
                              <div>
                                <span className="text-[#6B7280]">OD: </span>
                                <span className={expiryDateClass(pol.od_expiry_date)}>
                                  {formatDate(pol.od_expiry_date, "dd MMM yyyy")}
                                </span>
                              </div>
                            ) : null}
                            <div>
                              <span className="text-[#6B7280]">TP: </span>
                              <span className={expiryDateClass(tpDate)}>
                                {formatDate(tpDate, "dd MMM yyyy")}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <PolicyStatusPill status={pol.status} />
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setViewingPolicyId(pol.id)}
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F4F6] text-[#374151] hover:bg-[#E5E7EB]"
                                title="View policy"
                              >
                                <Eye className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadOrUploadDoc(pol)}
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F4F6] text-[#374151] hover:bg-[#E5E7EB]"
                                title={
                                  pol.document_url ? "Download document" : "Upload policy document"
                                }
                              >
                                {pol.document_url ? (
                                  <Download className="h-4 w-4" />
                                ) : (
                                  <Upload className="h-4 w-4" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSharePolicy(pol)}
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E5E7EB]/40 hover:bg-[#E5F9D4]"
                                title="Share via WhatsApp"
                              >
                                <WhatsAppIcon className="h-4 w-4" />
                              </button>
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
                                  <DropdownMenuItem onClick={() => setViewingPolicyId(pol.id)}>
                                    <Eye className="h-4 w-4" /> View policy
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => openEditModal(pol)}>
                                    <Pencil className="h-4 w-4" /> Edit policy
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => handleDownloadOrUploadDoc(pol)}>
                                    <Download className="h-4 w-4" />{" "}
                                    {pol.document_url ? "Download document" : "Upload document"}
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => handleSharePolicy(pol)}>
                                    <Share2 className="h-4 w-4" /> Share document
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() => onCreateRenewalEnquiry(pol)}
                                    className="bg-[#E5F9D4]/70 font-semibold text-[#166534] focus:bg-[#E5F9D4]"
                                  >
                                    <FilePlus2 className="h-4 w-4" /> Create renewal enquiry
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => setViewingPolicyId(pol.id)}>
                                    <History className="h-4 w-4" /> Policy history
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() =>
                                      toast.info(
                                        `Policy ${pol.policy_number ?? pol.rc_number} status: ${pol.status}`
                                      )
                                    }
                                  >
                                    <ListChecks className="h-4 w-4" /> Activity log
                                  </DropdownMenuItem>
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
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-[#6B7280]">
              <span>
                Showing {paged.length === 0 ? 0 : (page - 1) * pageSize + 1} –{" "}
                {(page - 1) * pageSize + paged.length} of {filtered.length} policies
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

      {/* Edit Policy Modal */}
      <Dialog
        open={Boolean(editingPolicy)}
        onOpenChange={(open) => {
          if (!open) setEditingPolicy(null);
        }}
      >
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>Edit Policy — {editingPolicy?.rc_number}</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!editingPolicy) return;
              await updatePolicyMutation.mutateAsync({
                policyId: editingPolicy.id,
                payload: {
                  insurer: editInsurer,
                  policy_number: editPolicyNo || null,
                  policy_type: editType,
                  premium_amount: Number(editPremium) || 0,
                  od_expiry_date: editOdExpiry || null,
                  tp_expiry_date: editTpExpiry || null,
                  expiry_date: editTpExpiry || editingPolicy.expiry_date,
                  status: editStatus,
                },
              });
              setEditingPolicy(null);
            }}
            className="space-y-3"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">Insurer</label>
                <input
                  type="text"
                  required
                  value={editInsurer}
                  onChange={(e) => setEditInsurer(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">
                  Policy Number
                </label>
                <input
                  type="text"
                  value={editPolicyNo}
                  onChange={(e) => setEditPolicyNo(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">Coverage</label>
                <select
                  value={editType}
                  onChange={(e) => setEditType(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-2.5 text-sm"
                >
                  <option value="Comprehensive">Comprehensive</option>
                  <option value="Third-party">Third-party</option>
                  <option value="Own damage">Own damage</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">Premium (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={editPremium}
                  onChange={(e) => setEditPremium(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as "Active" | "Cancelled")}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-2.5 text-sm"
                >
                  <option value="Active">Active</option>
                  <option value="Cancelled">Cancelled</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">OD Expiry</label>
                <input
                  type="date"
                  value={editOdExpiry}
                  onChange={(e) => setEditOdExpiry(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">TP Expiry</label>
                <input
                  type="date"
                  required
                  value={editTpExpiry}
                  onChange={(e) => setEditTpExpiry(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm"
                />
              </div>
            </div>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setEditingPolicy(null)}
                className="h-10 rounded-full border px-4 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={updatePolicyMutation.isPending}
                className="h-10 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white"
              >
                {updatePolicyMutation.isPending ? "Saving..." : "Save Policy"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
