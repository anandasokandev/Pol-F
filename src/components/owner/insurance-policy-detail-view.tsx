"use client";

import {
  Calendar,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FilePlus2,
  FileText,
  History,
  Link2,
  Lock,
  MapPin,
  Pencil,
  Phone,
  Share2,
  Upload,
  User,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import * as React from "react";

import { useUploadPolicyDocument } from "@/features/owner/hooks/use-owner";
import type { InsuranceEnquiry, InsurancePolicy } from "@/features/owner/types/owner.types";
import { cn, formatDate } from "@/lib/utils";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";

interface InsurancePolicyDetailViewProps {
  policy: InsurancePolicy;
  allPolicies: InsurancePolicy[];
  enquiries: InsuranceEnquiry[];
  onBack: () => void;
  onEdit: (policy: InsurancePolicy) => void;
  onCreateRenewalEnquiry: (policy: InsurancePolicy) => void;
}

function parseMetaFromNotes(notes: string | null): {
  source: string;
  enquiryCode: string | null;
  remarks: string | null;
} {
  if (!notes) return { source: "Direct", enquiryCode: null, remarks: null };
  let source = "Direct";
  let enquiryCode: string | null = null;
  const extra: string[] = [];

  for (const part of notes.split("|").map((s) => s.trim())) {
    if (part.toLowerCase().startsWith("source:")) {
      source = part.slice(7).trim() || "Direct";
    } else if (part.toLowerCase().startsWith("enquiry:")) {
      enquiryCode = part.slice(8).trim() || null;
    } else if (part) {
      extra.push(part);
    }
  }
  return { source, enquiryCode, remarks: extra.join(" | ") || null };
}

function isDateExpired(dateStr: string): boolean {
  const target = new Date(dateStr);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return target.getTime() < now.getTime();
}

export function InsurancePolicyDetailView({
  policy,
  allPolicies,
  enquiries,
  onBack,
  onEdit,
  onCreateRenewalEnquiry,
}: InsurancePolicyDetailViewProps) {
  const uploadDocMutation = useUploadPolicyDocument();
  const docInputRef = React.useRef<HTMLInputElement | null>(null);
  const [zoomPct, setZoomPct] = React.useState(100);
  const [historyTab, setHistoryTab] = React.useState<
    "Renewal History" | "Activity History" | "Document Versions"
  >("Activity History");

  const meta = React.useMemo(() => parseMetaFromNotes(policy.notes), [policy.notes]);
  const tpDate = policy.tp_expiry_date ?? policy.expiry_date;
  const odExpired = policy.od_expiry_date ? isDateExpired(policy.od_expiry_date) : false;
  const tpExpired = isDateExpired(tpDate);

  const linkedEnquiry = React.useMemo(() => {
    if (meta.enquiryCode) {
      const byCode = enquiries.find(
        (e) => e.code.toUpperCase() === meta.enquiryCode?.toUpperCase()
      );
      if (byCode) return byCode;
    }
    return (
      enquiries.find(
        (e) =>
          e.rc_number.replace(/\s+/g, "").toUpperCase() ===
            policy.rc_number.replace(/\s+/g, "").toUpperCase() && e.status === "Converted"
      ) ?? null
    );
  }, [enquiries, meta.enquiryCode, policy.rc_number]);

  const previousPolicies = React.useMemo(
    () =>
      allPolicies.filter(
        (p) =>
          p.id !== policy.id &&
          p.rc_number.replace(/\s+/g, "").toUpperCase() ===
            policy.rc_number.replace(/\s+/g, "").toUpperCase()
      ),
    [allPolicies, policy.id, policy.rc_number]
  );

  const isPdfDoc = Boolean(policy.document_name?.toLowerCase().endsWith(".pdf"));

  const handleUploadChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    await uploadDocMutation.mutateAsync({ policyId: policy.id, file });
  };

  const handleDownload = () => {
    if (!policy.document_url) {
      docInputRef.current?.click();
      return;
    }
    const link = document.createElement("a");
    link.href = policy.document_url;
    link.target = "_blank";
    link.download = policy.document_name ?? `${policy.rc_number}-policy.pdf`;
    link.click();
  };

  const handleShare = () => {
    const msg = `Hi ${policy.customer_name}, your ${policy.policy_type} insurance policy (${policy.policy_number ?? policy.rc_number}) with ${policy.insurer} is valid until ${formatDate(tpDate, "dd MMM yyyy")}.`;
    window.open(
      `https://wa.me/${policy.customer_phone.replace(/\D/g, "")}?text=${encodeURIComponent(msg)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  const topStatusPill =
    policy.status === "OD Expired" ? (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEE2E2] px-3 py-1 text-xs font-semibold text-[#991B1B]">
        <span className="h-2 w-2 rounded-full bg-[#DC2626]" />
        OD Expired • TP Active
      </span>
    ) : policy.status === "Active" ? (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
        <span className="h-2 w-2 rounded-full bg-[#16A34A]" />
        Active
      </span>
    ) : policy.status === "Expiring Soon" ? (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#92400E]">
        <span className="h-2 w-2 rounded-full bg-[#D97706]" />
        Expiring Soon
      </span>
    ) : (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEE2E2] px-3 py-1 text-xs font-semibold text-[#991B1B]">
        <span className="h-2 w-2 rounded-full bg-[#DC2626]" />
        {policy.status}
      </span>
    );

  return (
    <div className="space-y-4">
      <input
        ref={docInputRef}
        type="file"
        accept="application/pdf,image/png,image/jpeg,image/webp"
        onChange={(e) => void handleUploadChange(e)}
        className="hidden"
      />

      {/* Top Breadcrumb & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-9 items-center gap-1 rounded-full border border-[#E5E7EB] bg-white px-3.5 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Policies</span>
          </button>
          <span className="text-sm text-[#6B7280]">
            / {policy.policy_number ?? policy.rc_number}
          </span>
          <span className="text-xl font-bold text-[#111827]">Policy Details</span>
          {topStatusPill}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onEdit(policy)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 text-xs font-semibold text-[#111827] hover:bg-[#F9FAFB]"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit Policy</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 text-xs font-semibold text-[#111827] hover:bg-[#F9FAFB]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{policy.document_url ? "Download" : "Upload"}</span>
          </button>

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 text-xs font-semibold text-[#111827] hover:bg-[#F9FAFB]"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>Share</span>
          </button>

          <a
            href={`tel:${policy.customer_phone}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F9FAFB]"
            title="Call customer"
          >
            <Phone className="h-4 w-4" />
          </a>

          <a
            href={`https://wa.me/${policy.customer_phone.replace(/\D/g, "")}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#E5F9D4] hover:bg-[#D5F5BC]"
            title="WhatsApp customer"
          >
            <WhatsAppIcon className="h-4 w-4" />
          </a>

          <button
            type="button"
            onClick={() => onCreateRenewalEnquiry(policy)}
            className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#104D45] px-4 text-xs font-semibold text-white hover:bg-[#0B3B35]"
          >
            <FilePlus2 className="h-3.5 w-3.5" />
            <span>Create Renewal Enquiry</span>
          </button>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Panel: Policy Document */}
        <div className="flex flex-col rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#111827]">Policy Document</h2>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[#6B7280]">
              <Lock className="h-3.5 w-3.5" />
              <span>Authorised access</span>
            </span>
          </div>

          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-100 text-xs font-bold text-red-700">
                {isPdfDoc ? "PDF" : "DOC"}
              </div>
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-[#111827]">
                  {policy.document_name ?? "No document uploaded"}
                </div>
                <div className="text-[11px] text-[#6B7280]">PDF, JPG, PNG</div>
              </div>
            </div>

            <button
              type="button"
              disabled={uploadDocMutation.isPending}
              onClick={() => docInputRef.current?.click()}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#111827] hover:bg-[#F3F4F6]"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{uploadDocMutation.isPending ? "Uploading..." : "Replace / Upload"}</span>
            </button>
          </div>

          {policy.document_url ? (
            <div className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-[#E5E7EB] bg-[#F3F4F6]">
              <div className="flex items-center justify-between border-b border-[#E5E7EB] bg-white px-3 py-2 text-xs text-[#4B5563]">
                <span>Document Preview</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setZoomPct((z) => Math.max(60, z - 15))}
                    className="rounded p-1 hover:bg-[#F3F4F6]"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <span className="min-w-[40px] text-center font-medium">{zoomPct}%</span>
                  <button
                    type="button"
                    onClick={() => setZoomPct((z) => Math.min(180, z + 15))}
                    className="rounded p-1 hover:bg-[#F3F4F6]"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleDownload}
                    className="ml-1 rounded p-1 hover:bg-[#F3F4F6]"
                    title="Download"
                  >
                    <Download className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <div className="min-h-[420px] flex-1 overflow-auto p-3">
                {isPdfDoc ? (
                  <iframe
                    src={policy.document_url}
                    title="Policy document preview"
                    className="h-[460px] w-full rounded-xl bg-white"
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={policy.document_url}
                    alt="Policy document preview"
                    style={{ width: `${zoomPct}%` }}
                    className="mx-auto rounded-xl object-contain"
                  />
                )}
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => docInputRef.current?.click()}
              className="flex min-h-[380px] flex-1 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D1D5DB] bg-[#F9FAFB] p-6 text-center transition-colors hover:border-[#104D45] hover:bg-[#F3F4F6]"
            >
              <Upload className="mb-3 h-8 w-8 text-[#104D45]" />
              <div className="text-sm font-semibold text-[#111827]">
                No policy document attached yet
              </div>
              <div className="mt-1 text-xs text-[#6B7280]">
                Click to upload PDF or image copy of this policy
              </div>
            </button>
          )}

          <div className="mt-3 flex items-center justify-between text-xs text-[#6B7280]">
            <button
              type="button"
              onClick={() => setHistoryTab("Document Versions")}
              className="inline-flex items-center gap-1.5 font-medium text-[#104D45] hover:underline"
            >
              <History className="h-3.5 w-3.5" />
              <span>Version History</span>
            </button>
            <span>{policy.document_name ? "Version 1 • Attached" : "No file uploaded"}</span>
          </div>
        </div>

        {/* Right Column: Policy Information, Customer & Vehicle, Validity, Linked Enquiry, History */}
        <div className="space-y-4 lg:col-span-7">
          {/* Policy Information */}
          <div className="rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#111827]">
              <FileText className="h-4 w-4 text-[#104D45]" />
              <span>Policy Information</span>
            </div>
            <div className="grid grid-cols-1 gap-x-6 gap-y-2.5 text-sm sm:grid-cols-2">
              <div className="flex justify-between gap-2 border-b border-[#F3F4F6] pb-2">
                <span className="text-[#6B7280]">Insurer</span>
                <span className="font-semibold text-[#111827]">{policy.insurer}</span>
              </div>
              <div className="flex justify-between gap-2 border-b border-[#F3F4F6] pb-2">
                <span className="text-[#6B7280]">Policy Number</span>
                <span className="font-semibold text-[#111827]">{policy.policy_number ?? "—"}</span>
              </div>
              <div className="flex justify-between gap-2 border-b border-[#F3F4F6] pb-2">
                <span className="text-[#6B7280]">Coverage</span>
                <span className="font-semibold text-[#111827]">{policy.policy_type}</span>
              </div>
              <div className="flex justify-between gap-2 border-b border-[#F3F4F6] pb-2">
                <span className="text-[#6B7280]">Premium</span>
                <span className="font-semibold text-[#111827]">
                  ₹{policy.premium_amount.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#6B7280]">Source</span>
                <span className="font-semibold text-[#111827]">{meta.source}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#6B7280]">Centre</span>
                <span className="font-semibold text-[#111827]">{policy.centre_name}</span>
              </div>
            </div>
          </div>

          {/* Customer & Vehicle */}
          <div className="rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#111827]">
              <User className="h-4 w-4 text-[#104D45]" />
              <span>Customer &amp; Vehicle</span>
            </div>
            <div className="grid grid-cols-1 gap-x-6 gap-y-2.5 text-sm sm:grid-cols-2">
              <div className="flex justify-between gap-2 border-b border-[#F3F4F6] pb-2">
                <span className="text-[#6B7280]">Customer</span>
                <span className="font-semibold text-[#111827]">{policy.customer_name}</span>
              </div>
              <div className="flex justify-between gap-2 border-b border-[#F3F4F6] pb-2">
                <span className="text-[#6B7280]">RC Number</span>
                <span className="font-semibold text-[#111827]">{policy.rc_number}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#6B7280]">Mobile</span>
                <span className="font-semibold text-[#111827]">{policy.customer_phone}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-[#6B7280]">Vehicle Type</span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#111827]">
                  <Car className="h-3.5 w-3.5 text-[#104D45]" />
                  <span>Motor Vehicle</span>
                </span>
              </div>
            </div>
          </div>

          {/* Coverage Validity */}
          <div className="rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-bold text-[#111827]">
                <Calendar className="h-4 w-4 text-[#104D45]" />
                <span>Coverage Validity</span>
              </div>
              <span className="text-xs text-[#6B7280]">
                As of {formatDate(new Date().toISOString(), "dd MMM yyyy")}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="rounded-xl bg-[#F3F4F6]/80 text-xs font-semibold text-[#374151]">
                    <th className="rounded-l-xl px-3.5 py-2.5">Coverage</th>
                    <th className="px-3.5 py-2.5">Expiry</th>
                    <th className="rounded-r-xl px-3.5 py-2.5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F3F4F6]">
                  {policy.od_expiry_date ? (
                    <tr>
                      <td className="px-3.5 py-3 font-medium text-[#111827]">Own Damage (OD)</td>
                      <td className="px-3.5 py-3 text-[#374151]">
                        {formatDate(policy.od_expiry_date, "dd MMM yyyy")}
                      </td>
                      <td className="px-3.5 py-3 text-right">
                        <span
                          className={cn(
                            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                            odExpired
                              ? "bg-[#FEE2E2] text-[#991B1B]"
                              : "bg-[#E5F9D4] text-[#166534]"
                          )}
                        >
                          <span
                            className={cn(
                              "h-1.5 w-1.5 rounded-full",
                              odExpired ? "bg-[#DC2626]" : "bg-[#16A34A]"
                            )}
                          />
                          {odExpired ? "Expired" : "Active"}
                        </span>
                      </td>
                    </tr>
                  ) : null}
                  <tr>
                    <td className="px-3.5 py-3 font-medium text-[#111827]">Third-party (TP)</td>
                    <td className="px-3.5 py-3 text-[#374151]">
                      {formatDate(tpDate, "dd MMM yyyy")}
                    </td>
                    <td className="px-3.5 py-3 text-right">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold",
                          tpExpired ? "bg-[#FEE2E2] text-[#991B1B]" : "bg-[#E5F9D4] text-[#166534]"
                        )}
                      >
                        <span
                          className={cn(
                            "h-1.5 w-1.5 rounded-full",
                            tpExpired ? "bg-[#DC2626]" : "bg-[#16A34A]"
                          )}
                        />
                        {tpExpired ? "Expired" : "Active"}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Linked Enquiry */}
          {linkedEnquiry || meta.enquiryCode ? (
            <div className="rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs">
              <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#111827]">
                <Link2 className="h-4 w-4 text-[#104D45]" />
                <span>Linked Enquiry</span>
              </div>
              <div className="flex items-center justify-between rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] px-4 py-2.5 text-sm">
                <div className="flex items-center gap-3">
                  <span className="font-bold text-[#111827]">
                    {linkedEnquiry?.code ?? meta.enquiryCode}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E5F9D4] px-2.5 py-0.5 text-xs font-semibold text-[#166534]">
                    <Check className="h-3 w-3" />
                    {linkedEnquiry?.status ?? "Converted"}
                  </span>
                </div>
                <ChevronRight className="h-4 w-4 text-[#6B7280]" />
              </div>
            </div>
          ) : null}

          {/* History Card */}
          <div className="rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 rounded-full bg-[#F3F4F6] p-1">
                {(["Renewal History", "Activity History", "Document Versions"] as const).map(
                  (t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setHistoryTab(t)}
                      className={cn(
                        "rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                        historyTab === t
                          ? "bg-[#104D45] text-white"
                          : "text-[#374151] hover:text-[#111827]"
                      )}
                    >
                      {t}
                    </button>
                  )
                )}
              </div>

              {previousPolicies.length > 0 ? (
                <button
                  type="button"
                  onClick={() => setHistoryTab("Renewal History")}
                  className="text-xs font-semibold text-[#104D45] hover:underline"
                >
                  View previous policies ({previousPolicies.length})
                </button>
              ) : null}
            </div>

            {historyTab === "Renewal History" ? (
              previousPolicies.length === 0 ? (
                <p className="py-4 text-center text-xs text-[#6B7280]">
                  No previous policies recorded for {policy.rc_number}.
                </p>
              ) : (
                <div className="space-y-2 text-xs">
                  {previousPolicies.map((prev) => (
                    <div
                      key={prev.id}
                      className="flex items-center justify-between rounded-xl border border-[#E5E7EB] px-3 py-2"
                    >
                      <div>
                        <span className="font-semibold text-[#111827]">
                          {prev.policy_number ?? prev.insurer}
                        </span>{" "}
                        <span className="text-[#6B7280]">({prev.policy_type})</span>
                      </div>
                      <span className="text-[#4B5563]">
                        Expired {formatDate(prev.tp_expiry_date ?? prev.expiry_date, "dd MMM yyyy")}
                      </span>
                    </div>
                  ))}
                </div>
              )
            ) : historyTab === "Document Versions" ? (
              <div className="text-xs text-[#374151]">
                {policy.document_name ? (
                  <div className="flex items-center justify-between rounded-xl border border-[#E5E7EB] px-3 py-2.5">
                    <span className="font-medium text-[#111827]">
                      Version 1 — {policy.document_name}
                    </span>
                    <button
                      type="button"
                      onClick={handleDownload}
                      className="font-semibold text-[#104D45] hover:underline"
                    >
                      Download
                    </button>
                  </div>
                ) : (
                  <p className="py-4 text-center text-[#6B7280]">No document versions uploaded.</p>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="rounded-xl bg-[#F3F4F6]/80 font-semibold text-[#374151]">
                      <th className="rounded-l-xl px-3 py-2">Date</th>
                      <th className="px-3 py-2">Centre</th>
                      <th className="px-3 py-2">Status</th>
                      <th className="rounded-r-xl px-3 py-2">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F4F6]">
                    <tr>
                      <td className="px-3 py-2.5 text-[#111827]">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3 text-[#6B7280]" />
                          {formatDate(new Date().toISOString(), "dd MMM yyyy")}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-[#374151]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-[#6B7280]" />
                          {policy.centre_name}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-[#374151]">{policy.status}</td>
                      <td className="px-3 py-2.5 text-[#374151]">
                        {meta.remarks ?? "Policy verified and saved."}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
