"use client";

import {
  AlertTriangle,
  Calendar,
  Car,
  Check,
  ChevronLeft,
  FileText,
  Link2,
  Loader2,
  MessageSquare,
  Pencil,
  Search,
  Share2,
  Upload,
  UserCheck,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import * as React from "react";
import { toast } from "sonner";

import {
  useCreateInsurancePolicy,
  useExtractPolicyOcr,
  useUpdateInsuranceEnquiryStatus,
  useUploadPolicyDocument,
} from "@/features/owner/hooks/use-owner";
import { ownerService } from "@/features/owner/services/owner.service";
import type { InsurancePolicy, OwnerCentreOption } from "@/features/owner/types/owner.types";
import { cn, normalizeRcNumber } from "@/lib/utils";

const INSURER_OPTIONS = [
  "Bajaj Allianz",
  "ICICI Lombard",
  "New India Assurance",
  "HDFC ERGO",
  "Tata AIG",
  "Reliance General",
  "Oriental Insurance",
  "United India",
  "SBI General",
  "Go Digit",
  "Acko",
  "Cholamandalam",
];

export interface AddPolicyPrefill {
  enquiryId?: string | null;
  enquiryCode?: string | null;
  centreId?: string;
  customerName?: string;
  customerPhone?: string;
  rcNumber?: string;
  vehicleType?: string | null;
}

interface InsuranceAddPolicyViewProps {
  centres: OwnerCentreOption[];
  existingPolicies: InsurancePolicy[];
  prefill?: AddPolicyPrefill | null;
  onCancel: () => void;
  onSuccess: () => void;
}

export function InsuranceAddPolicyView({
  centres,
  existingPolicies,
  prefill,
  onCancel,
  onSuccess,
}: InsuranceAddPolicyViewProps) {
  const createPolicyMutation = useCreateInsurancePolicy();
  const uploadDocMutation = useUploadPolicyDocument();
  const extractOcrMutation = useExtractPolicyOcr();
  const updateEnquiryStatusMutation = useUpdateInsuranceEnquiryStatus();

  const [entryMode, setEntryMode] = React.useState<"upload" | "manual">("upload");
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);
  const [ocrComplete, setOcrComplete] = React.useState(false);
  const [zoomPct, setZoomPct] = React.useState(100);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  // Vehicle & Customer
  const [rcNumber, setRcNumber] = React.useState(prefill?.rcNumber ?? "");
  const [vehicleType, setVehicleType] = React.useState(prefill?.vehicleType ?? "Car / LMV");
  const [customerName, setCustomerName] = React.useState(prefill?.customerName ?? "");
  const [customerPhone, setCustomerPhone] = React.useState(prefill?.customerPhone ?? "");
  const [centreId, setCentreId] = React.useState(prefill?.centreId ?? centres[0]?.id ?? "");
  const [linkedFound, setLinkedFound] = React.useState(false);

  // Policy Details
  const [insurer, setInsurer] = React.useState("Bajaj Allianz");
  const [policyNumber, setPolicyNumber] = React.useState("");
  const [policyType, setPolicyType] = React.useState("Comprehensive");
  const [premium, setPremium] = React.useState("");
  const [commissionPct, setCommissionPct] = React.useState("");
  const [commissionAmount, setCommissionAmount] = React.useState("");

  // Validity
  const todayStr = React.useMemo(() => new Date().toISOString().slice(0, 10), []);
  const oneYearLater = React.useMemo(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    d.setDate(d.getDate() - 1);
    return d.toISOString().slice(0, 10);
  }, []);
  const [odStart, setOdStart] = React.useState(todayStr);
  const [odExpiry, setOdExpiry] = React.useState(oneYearLater);
  const [tpStart, setTpStart] = React.useState(todayStr);
  const [tpExpiry, setTpExpiry] = React.useState(oneYearLater);

  // Source & Linked Enquiry
  const [source, setSource] = React.useState("Partner");
  const [linkedEnquiryCode, setLinkedEnquiryCode] = React.useState(prefill?.enquiryCode ?? "");
  const [remarks, setRemarks] = React.useState("");

  // Verification checkbox
  const [isVerified, setIsVerified] = React.useState(false);

  React.useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const lookupExistingRc = async (rc: string) => {
    const clean = rc.trim().toUpperCase();
    if (clean.length < 4) return;
    try {
      const res = await ownerService.listPucRecords({ search: clean, page: 1, page_size: 5 });
      const match =
        res.items.find(
          (r) => r.rc_number.replace(/\s+/g, "").toUpperCase() === clean.replace(/\s+/g, "")
        ) ?? res.items[0];
      if (match) {
        if (!customerName.trim()) setCustomerName(match.customer_name);
        if (!customerPhone.trim()) setCustomerPhone(match.customer_phone);
        if (match.vehicle_type) setVehicleType(match.vehicle_type);
        if (match.centre_id) setCentreId(match.centre_id);
        setLinkedFound(true);
      }
    } catch {
      // Ignore lookup errors
    }
  };

  const handleFileSelected = async (file: File) => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setOcrComplete(false);

    try {
      const extracted = await extractOcrMutation.mutateAsync(file);
      if (extracted.rc_number) {
        setRcNumber(extracted.rc_number);
        void lookupExistingRc(extracted.rc_number);
      }
      if (extracted.customer_name && !customerName.trim()) setCustomerName(extracted.customer_name);
      if (extracted.insurer) setInsurer(extracted.insurer);
      if (extracted.policy_number) setPolicyNumber(extracted.policy_number);
      if (extracted.policy_type) setPolicyType(extracted.policy_type);
      if (extracted.premium_amount !== null) setPremium(String(extracted.premium_amount));
      if (extracted.od_expiry_date) setOdExpiry(extracted.od_expiry_date);
      if (extracted.tp_expiry_date) setTpExpiry(extracted.tp_expiry_date);
      setOcrComplete(true);
      toast.success("Policy document scanned.");
    } catch {
      // Toast handled by hook
    }
  };

  const fieldsNeedingReview = React.useMemo(() => {
    let count = 0;
    if (!rcNumber.trim()) count += 1;
    if (!customerName.trim()) count += 1;
    if (!customerPhone.trim() || customerPhone.replace(/\D/g, "").length < 10) count += 1;
    if (!policyNumber.trim()) count += 1;
    if (!tpExpiry) count += 1;
    return count;
  }, [rcNumber, customerName, customerPhone, policyNumber, tpExpiry]);

  const duplicatePolicy = React.useMemo(() => {
    const cleanPol = policyNumber.trim().toUpperCase();
    const cleanRc = rcNumber.replace(/\s+/g, "").toUpperCase();
    return existingPolicies.find(
      (p) =>
        (cleanPol && p.policy_number?.trim().toUpperCase() === cleanPol) ||
        (cleanRc &&
          p.rc_number.replace(/\s+/g, "").toUpperCase() === cleanRc &&
          (p.tp_expiry_date ?? p.expiry_date) === tpExpiry)
    );
  }, [existingPolicies, policyNumber, rcNumber, tpExpiry]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isVerified) {
      toast.error("Please tick the verification checkbox before saving.");
      return;
    }
    if (
      !centreId ||
      !rcNumber.trim() ||
      !customerName.trim() ||
      !customerPhone.trim() ||
      !tpExpiry
    ) {
      toast.error("Please fill all required vehicle, customer, and validity fields.");
      return;
    }

    const created = await createPolicyMutation.mutateAsync({
      centre_id: centreId,
      customer_name: customerName.trim(),
      customer_phone: customerPhone.trim(),
      rc_number: rcNumber.trim().toUpperCase(),
      insurer: insurer.trim(),
      policy_number: policyNumber.trim() || null,
      policy_type: policyType,
      premium_amount: Number(premium) || 0,
      commission_pct: Number(commissionPct) || 0,
      commission_amount: commissionAmount ? Number(commissionAmount) : undefined,
      expiry_date: tpExpiry,
      od_expiry_date: policyType === "Third-party" ? null : odExpiry || null,
      tp_expiry_date: tpExpiry,
      notes:
        [
          source ? `Source: ${source}` : null,
          linkedEnquiryCode ? `Enquiry: ${linkedEnquiryCode}` : null,
          remarks.trim() || null,
        ]
          .filter(Boolean)
          .join(" | ") || null,
    });

    if (selectedFile) {
      try {
        await uploadDocMutation.mutateAsync({ policyId: created.id, file: selectedFile });
      } catch {
        // Policy itself succeeded
      }
    }

    if (prefill?.enquiryId) {
      try {
        await updateEnquiryStatusMutation.mutateAsync({
          enquiryId: prefill.enquiryId,
          status: "Converted",
          remark: `Converted to ${policyType} policy (${policyNumber || created.rc_number}) with ${insurer}`,
        });
      } catch {
        // Non-blocking
      }
    }

    onSuccess();
  };

  const isSaving = createPolicyMutation.isPending || uploadDocMutation.isPending;

  return (
    <form onSubmit={handleSave} className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept="application/pdf,image/png,image/jpeg,image/webp"
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (f) void handleFileSelected(f);
        }}
        className="hidden"
      />

      {/* Top Mode Toggle Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Policies</span>
        </button>

        <div className="inline-flex items-center rounded-full border border-[#E5E7EB] bg-white p-1 shadow-2xs">
          <button
            type="button"
            onClick={() => setEntryMode("upload")}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors",
              entryMode === "upload"
                ? "bg-[#104D45] text-white"
                : "text-[#374151] hover:bg-[#F9FAFB]"
            )}
          >
            <Upload className="h-4 w-4" />
            <span>Upload Policy</span>
          </button>
          <button
            type="button"
            onClick={() => setEntryMode("manual")}
            className={cn(
              "inline-flex h-9 items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors",
              entryMode === "manual"
                ? "bg-[#104D45] text-white"
                : "text-[#374151] hover:bg-[#F9FAFB]"
            )}
          >
            <Pencil className="h-4 w-4" />
            <span>Manual Entry</span>
          </button>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left Panel: Policy Document (visible in Upload Policy mode) */}
        {entryMode === "upload" ? (
          <div className="flex flex-col rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs lg:col-span-5">
            <h2 className="mb-3 text-lg font-bold text-[#111827]">Policy Document</h2>

            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-100 text-xs font-bold text-red-700">
                  {selectedFile?.type.includes("pdf") ? "PDF" : "DOC"}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-[#111827]">
                    {selectedFile ? selectedFile.name : "Upload motor policy"}
                  </div>
                  <div className="text-[11px] text-[#6B7280]">PDF, JPG, PNG</div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#111827] hover:bg-[#F3F4F6]"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Replace / Upload</span>
                </button>
                {extractOcrMutation.isPending ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Scanning
                  </span>
                ) : ocrComplete ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#E5F9D4] px-2.5 py-1 text-[11px] font-semibold text-[#166534]">
                    <Check className="h-3 w-3" />
                    OCR complete
                  </span>
                ) : null}
              </div>
            </div>

            {previewUrl ? (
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
                  </div>
                </div>
                <div className="min-h-[420px] flex-1 overflow-auto p-3">
                  {selectedFile?.type === "application/pdf" ? (
                    <iframe
                      src={previewUrl}
                      title="Policy document preview"
                      className="h-[460px] w-full rounded-xl bg-white"
                    />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={previewUrl}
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
                onClick={() => fileInputRef.current?.click()}
                className="flex min-h-[380px] flex-1 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D1D5DB] bg-[#F9FAFB] p-6 text-center transition-colors hover:border-[#104D45] hover:bg-[#F3F4F6]"
              >
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E5F9D4] text-[#104D45]">
                  <Upload className="h-6 w-6" />
                </div>
                <div className="text-sm font-semibold text-[#111827]">
                  Click to upload motor policy PDF or image
                </div>
                <div className="mt-1 text-xs text-[#6B7280]">
                  We will scan policy number, RC number, insurer, and premium automatically
                </div>
              </button>
            )}
          </div>
        ) : null}

        {/* Right Panel: Verify Policy Details */}
        <div
          className={cn(
            "space-y-4 rounded-3xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs",
            entryMode === "upload" ? "lg:col-span-7" : "lg:col-span-12"
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#111827]">Verify Policy Details</h2>
            {fieldsNeedingReview > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#92400E]">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>
                  {fieldsNeedingReview} {fieldsNeedingReview === 1 ? "field needs" : "fields need"}{" "}
                  review
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
                <Check className="h-3.5 w-3.5" />
                <span>All required fields filled</span>
              </span>
            )}
          </div>

          {/* 1. Vehicle & Customer */}
          <div className="space-y-3 rounded-2xl border border-[#E5E7EB] p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#111827]">
              <UserCheck className="h-4 w-4 text-[#104D45]" />
              <span>Vehicle &amp; Customer</span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">
                  RC Number <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    required
                    value={rcNumber}
                    onChange={(e) => {
                      setRcNumber(normalizeRcNumber(e.target.value));
                      setLinkedFound(false);
                    }}
                    placeholder="KL07AB1234"
                    className="h-9 flex-1 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm uppercase outline-none focus:border-[#104D45] focus:bg-white"
                  />
                  <button
                    type="button"
                    onClick={() => void lookupExistingRc(rcNumber)}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#104D45] text-white"
                    title="Link existing PUC vehicle"
                  >
                    <Search className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">
                  Vehicle Type <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Car className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-[#6B7280]" />
                  <select
                    value={vehicleType}
                    onChange={(e) => setVehicleType(e.target.value)}
                    className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-white pr-3 pl-9 text-sm"
                  >
                    <option value="Car / LMV">Car / LMV</option>
                    <option value="Two Wheeler">Two Wheeler</option>
                    <option value="Three Wheeler">Three Wheeler</option>
                    <option value="Light Commercial Vehicle">Light Commercial Vehicle</option>
                    <option value="Heavy Vehicle">Heavy Vehicle</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">
                  Insured Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Ajay Menon"
                  className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm outline-none focus:border-[#104D45] focus:bg-white"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">
                  Mobile Number <span className="text-red-500">*</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 9876543210"
                    className={cn(
                      "h-9 flex-1 rounded-xl border px-3 text-sm outline-none focus:border-[#104D45]",
                      !customerPhone.trim()
                        ? "border-amber-400 bg-amber-50/70"
                        : "border-[#E5E7EB] bg-[#F9FAFB] focus:bg-white"
                    )}
                  />
                  {!customerPhone.trim() ? (
                    <span className="shrink-0 rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[11px] font-semibold text-[#92400E]">
                      Needs review
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-[#374151]">
                  Centre <span className="text-red-500">*</span>
                </label>
                <select
                  value={centreId}
                  onChange={(e) => setCentreId(e.target.value)}
                  className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm"
                >
                  {centres.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {linkedFound ? (
              <div className="flex items-start gap-2 rounded-xl bg-[#E5F9D4] px-3 py-2 text-xs text-[#166534]">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <div>
                  <div className="font-semibold">Existing vehicle &amp; customer linked</div>
                  <div>OCR will not overwrite existing vehicle or ownership details.</div>
                </div>
              </div>
            ) : null}
          </div>

          {/* 2. Policy Details */}
          <div className="space-y-3 rounded-2xl border border-[#E5E7EB] p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#111827]">
              <FileText className="h-4 w-4 text-[#104D45]" />
              <span>Policy Details</span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">
                  Insurer <span className="text-red-500">*</span>
                </label>
                <select
                  value={insurer}
                  onChange={(e) => setInsurer(e.target.value)}
                  className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm"
                >
                  {INSURER_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">
                  Policy Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={policyNumber}
                  onChange={(e) => setPolicyNumber(e.target.value)}
                  placeholder="POL-2026-0184"
                  className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm outline-none focus:border-[#104D45] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">
                  Coverage Type <span className="text-red-500">*</span>
                </label>
                <select
                  value={policyType}
                  onChange={(e) => setPolicyType(e.target.value)}
                  className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm"
                >
                  <option value="Comprehensive">Comprehensive</option>
                  <option value="Third-party">Third-party</option>
                  <option value="Own damage">Own damage</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">
                  Premium <span className="text-[#9CA3AF]">(optional)</span>
                </label>
                <input
                  type="number"
                  min="0"
                  value={premium}
                  onChange={(e) => {
                    const nextPrem = e.target.value;
                    setPremium(nextPrem);
                    if (commissionPct) {
                      setCommissionAmount(
                        String(Math.round(((Number(nextPrem) || 0) * Number(commissionPct)) / 100))
                      );
                    }
                  }}
                  placeholder="12400"
                  className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm outline-none focus:border-[#104D45] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">
                  Owner Commission % <span className="text-[#9CA3AF]">(optional)</span>
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={commissionPct}
                  onChange={(e) => {
                    const pct = e.target.value;
                    setCommissionPct(pct);
                    if (premium) {
                      setCommissionAmount(
                        String(Math.round(((Number(premium) || 0) * (Number(pct) || 0)) / 100))
                      );
                    }
                  }}
                  placeholder="15"
                  className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm outline-none focus:border-[#104D45] focus:bg-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">
                  Commission (₹) <span className="text-[#9CA3AF]">(optional)</span>
                </label>
                <input
                  type="number"
                  min="0"
                  value={commissionAmount}
                  onChange={(e) => setCommissionAmount(e.target.value)}
                  placeholder="1860"
                  className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm outline-none focus:border-[#104D45] focus:bg-white"
                />
              </div>
            </div>
          </div>

          {/* 3. Validity */}
          <div className="space-y-3 rounded-2xl border border-[#E5E7EB] p-4">
            <div className="flex items-center gap-2 text-sm font-bold text-[#111827]">
              <Calendar className="h-4 w-4 text-[#104D45]" />
              <span>Validity</span>
            </div>

            {policyType !== "Third-party" ? (
              <div className="grid grid-cols-1 items-center gap-2.5 sm:grid-cols-5">
                <div className="text-xs font-semibold text-[#111827]">
                  Own Damage <span className="text-red-500">*</span>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-0.5 block text-[11px] text-[#6B7280]">Start *</label>
                  <input
                    type="date"
                    value={odStart}
                    onChange={(e) => setOdStart(e.target.value)}
                    className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-white px-2.5 text-xs"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-0.5 block text-[11px] text-[#6B7280]">Expiry *</label>
                  <input
                    type="date"
                    value={odExpiry}
                    onChange={(e) => setOdExpiry(e.target.value)}
                    className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-white px-2.5 text-xs"
                  />
                </div>
              </div>
            ) : null}

            <div className="grid grid-cols-1 items-center gap-2.5 sm:grid-cols-5">
              <div className="text-xs font-semibold text-[#111827]">
                Third-party <span className="text-red-500">*</span>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-0.5 block text-[11px] text-[#6B7280]">Start *</label>
                <input
                  type="date"
                  value={tpStart}
                  onChange={(e) => setTpStart(e.target.value)}
                  className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-white px-2.5 text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-0.5 block text-[11px] text-[#6B7280]">Expiry *</label>
                <input
                  type="date"
                  required
                  value={tpExpiry}
                  onChange={(e) => setTpExpiry(e.target.value)}
                  className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-white px-2.5 text-xs"
                />
              </div>
            </div>
          </div>

          {/* 4. Source & Linked Enquiry */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-[#E5E7EB] p-3.5">
              <div className="mb-2 flex items-center gap-2 text-xs font-bold text-[#111827]">
                <Share2 className="h-3.5 w-3.5 text-[#104D45]" />
                <span>Source</span>
              </div>
              <select
                value={source}
                onChange={(e) => setSource(e.target.value)}
                className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-xs"
              >
                <option value="Partner">Partner</option>
                <option value="Direct">Direct</option>
                <option value="PUC Records">PUC Records</option>
                <option value="Walk-in">Walk-in</option>
              </select>
            </div>

            <div className="rounded-2xl border border-[#E5E7EB] p-3.5">
              <div className="mb-2 flex items-center gap-2 text-xs font-bold text-[#111827]">
                <Link2 className="h-3.5 w-3.5 text-[#104D45]" />
                <span>Linked Enquiry</span>
                <span className="font-normal text-[#9CA3AF]">(optional)</span>
              </div>
              <input
                type="text"
                value={linkedEnquiryCode}
                onChange={(e) => setLinkedEnquiryCode(e.target.value.toUpperCase())}
                placeholder="ENQ-0128"
                className="h-9 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-xs"
              />
            </div>
          </div>

          {/* 5. Remarks + Duplicate Check */}
          <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-[#E5E7EB] p-3.5">
            <div className="flex items-center gap-2 text-xs font-bold text-[#111827]">
              <MessageSquare className="h-3.5 w-3.5 text-[#104D45]" />
              <span>Remarks</span>
              <span className="font-normal text-[#9CA3AF]">(optional)</span>
            </div>
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Optional notes..."
              className="h-9 min-w-[200px] flex-1 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-xs outline-none focus:border-[#104D45] focus:bg-white"
            />
          </div>

          <div className="flex justify-end">
            {duplicatePolicy ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#92400E]">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>
                  Possible duplicate found (
                  {duplicatePolicy.policy_number ?? duplicatePolicy.rc_number})
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
                <Check className="h-3.5 w-3.5" />
                <span>No duplicate policy found</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Verification & Save Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5E7EB]/80 bg-white px-5 py-3.5 shadow-xs">
        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#111827]">
          <input
            type="checkbox"
            checked={isVerified}
            onChange={(e) => setIsVerified(e.target.checked)}
            className="h-4 w-4 rounded border-[#D1D5DB]"
          />
          <span>I have verified the policy details and coverage dates.</span>
        </label>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="h-10 rounded-full border border-[#E5E7EB] bg-white px-5 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!isVerified || isSaving}
            className={cn(
              "h-10 rounded-full px-6 text-sm font-semibold text-white transition-colors",
              isVerified && !isSaving
                ? "bg-[#104D45] hover:bg-[#0B3B35]"
                : "cursor-not-allowed bg-[#84B5AC]"
            )}
          >
            {isSaving
              ? "Saving..."
              : isVerified
                ? "Save Policy"
                : "Save Policy (verification required)"}
          </button>
        </div>
      </div>
    </form>
  );
}
