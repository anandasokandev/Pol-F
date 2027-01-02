"use client";

import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Download,
  Layers,
  Link2,
  Loader2,
  Phone,
  Plus,
  Search,
  Settings,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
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

import {
  type AddPolicyPrefill,
  InsuranceAddPolicyView,
} from "@/components/owner/insurance-add-policy-view";
import { InsuranceEnquiriesTab } from "@/components/owner/insurance-enquiries-tab";
import { InsurancePoliciesTab } from "@/components/owner/insurance-policies-tab";
import { InsuranceRenewalsTab } from "@/components/owner/insurance-renewals-tab";
import { InsuranceReportsTab } from "@/components/owner/insurance-reports-tab";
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
  useAddEnquiryActivity,
  useAskInsuranceAi,
  useCreateInsuranceEnquiry,
  useCreateInsurancePolicy,
  useOwnerInsurance,
  useOwnerSubscriptionStatus,
  useUpdateInsuranceEnquiryStatus,
} from "@/features/owner/hooks/use-owner";
import type { InsuranceEnquiry, InsuranceEnquiryStatus } from "@/features/owner/types/owner.types";
import { ownerService } from "@/features/owner/services/owner.service";
import { cn, formatDate, normalizeRcNumber } from "@/lib/utils";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";

const INSURANCE_SUB_TABS = ["Overview", "Enquiries", "Policies", "Renewals", "Reports"] as const;
export type InsuranceSubTab = (typeof INSURANCE_SUB_TABS)[number];

const INSURANCE_TAB_ROUTES: Record<InsuranceSubTab, string> = {
  Overview: "/desk/insurance",
  Enquiries: "/desk/insurance/enquiries",
  Policies: "/desk/insurance/policies",
  Renewals: "/desk/insurance/renewals",
  Reports: "/desk/insurance/reports",
};

export function OwnerInsuranceView({
  initialTab = "Overview",
}: {
  initialTab?: InsuranceSubTab;
} = {}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryEnquiryId = searchParams.get("enquiryId");
  const queryPolicyId = searchParams.get("policyId");
  const { data: user, isLoading: isSessionLoading } = useSession();
  const isStaff = user?.desk_role === "Operator";
  const canRenewPolicy = !isStaff || Boolean(user?.can_renew_insurance);
  const subQuery = useOwnerSubscriptionStatus(Boolean(user && !user.is_superadmin));

  const visibleSubTabs = React.useMemo(
    () =>
      INSURANCE_SUB_TABS.filter((t) => {
        if (isStaff && t === "Reports") return false;
        if (!canRenewPolicy && t === "Policies") return false;
        return true;
      }),
    [isStaff, canRenewPolicy]
  );

  const [subTab, setSubTab] = React.useState<InsuranceSubTab>(initialTab);

  React.useEffect(() => {
    setSubTab(initialTab);
  }, [initialTab]);

  const navigateToTab = React.useCallback(
    (tab: InsuranceSubTab, query?: Record<string, string>) => {
      setIsAddingPolicy(false);
      setSubTab(tab);
      const baseRoute = INSURANCE_TAB_ROUTES[tab];
      const qs = query ? `?${new URLSearchParams(query).toString()}` : "";
      const targetRoute = `${baseRoute}${qs}`;
      if (pathname !== baseRoute || qs) {
        router.push(targetRoute);
      }
    },
    [pathname, router]
  );
  const [selectedCentreId, setSelectedCentreId] = React.useState<string>("all");
  const [periodLabel, setPeriodLabel] = React.useState("This month");

  // Modals
  const [isEnquiryModalOpen, setIsEnquiryModalOpen] = React.useState(false);
  const [isPolicyModalOpen, setIsPolicyModalOpen] = React.useState(false);
  const [isAddingPolicy, setIsAddingPolicy] = React.useState(false);
  const [addPolicyPrefill, setAddPolicyPrefill] = React.useState<AddPolicyPrefill | null>(null);
  const [jumpEnquiryId, setJumpEnquiryId] = React.useState<string | null>(null);
  const [jumpPolicyId, setJumpPolicyId] = React.useState<string | null>(null);

  // Enquiry form
  const [enqCentreId, setEnqCentreId] = React.useState("");
  const [enqName, setEnqName] = React.useState("");
  const [enqPhone, setEnqPhone] = React.useState("");
  const [enqRc, setEnqRc] = React.useState("");
  const [enqAssigned, setEnqAssigned] = React.useState("");
  const [enqFollowup, setEnqFollowup] = React.useState("");
  const [enqNotes, setEnqNotes] = React.useState("");
  const [enqType, setEnqType] = React.useState<"New Policy" | "Renewal">("Renewal");
  const [enqVehicleType, setEnqVehicleType] = React.useState("Car / LMV");
  const [enqFuelType] = React.useState("Petrol");
  const [enqCoverage, setEnqCoverage] = React.useState("Not decided");
  const [enqCurrentExpiry, setEnqCurrentExpiry] = React.useState("");
  const [enqFollowupDate, setEnqFollowupDate] = React.useState("");
  const [enqFollowupTime, setEnqFollowupTime] = React.useState("10:30");
  const [enqConsent, setEnqConsent] = React.useState(true);
  const [enqMatchedRecord, setEnqMatchedRecord] = React.useState(false);
  const [isSearchingRc, setIsSearchingRc] = React.useState(false);
  const [convertingEnquiryId, setConvertingEnquiryId] = React.useState<string | null>(null);

  // Policy form
  const [polCentreId, setPolCentreId] = React.useState("");
  const [polName, setPolName] = React.useState("");
  const [polPhone, setPolPhone] = React.useState("");
  const [polRc, setPolRc] = React.useState("");
  const [polInsurer, setPolInsurer] = React.useState("Bajaj Allianz");
  const [polNumber, setPolNumber] = React.useState("");
  const [polType, setPolType] = React.useState("Comprehensive");
  const [polPremium, setPolPremium] = React.useState("");
  const [polExpiry, setPolExpiry] = React.useState("");
  const [polOdExpiry, setPolOdExpiry] = React.useState("");

  React.useEffect(() => {
    if (!isSessionLoading && user?.is_superadmin) {
      router.replace("/superadmin");
    } else if (!isSessionLoading && !user) {
      router.replace("/login");
    } else if (
      !isSessionLoading &&
      user?.desk_role === "Operator" &&
      (initialTab === "Reports" || (initialTab === "Policies" && !user?.can_renew_insurance))
    ) {
      router.replace("/desk/insurance");
    }
  }, [isSessionLoading, user, router, initialTab]);

  const { data: ins, isLoading, isError, refetch } = useOwnerInsurance(selectedCentreId);
  const createEnquiryMutation = useCreateInsuranceEnquiry();
  const updateEnquiryStatusMutation = useUpdateInsuranceEnquiryStatus();
  const addActivityMutation = useAddEnquiryActivity();
  const createPolicyMutation = useCreateInsurancePolicy();
  const askAiMutation = useAskInsuranceAi();

  // Follow-up detail & update modal state
  const [selectedFollowup, setSelectedFollowup] = React.useState<InsuranceEnquiry | null>(null);
  const [followupKind, setFollowupKind] = React.useState<"call" | "whatsapp" | "note">("call");
  const [followupOutcome, setFollowupOutcome] = React.useState<InsuranceEnquiryStatus>("Contacted");
  const [followupLostReason, setFollowupLostReason] = React.useState("Price too high");
  const [followupNextDate, setFollowupNextDate] = React.useState("");
  const [followupNextTime, setFollowupNextTime] = React.useState("10:30");
  const [followupNotes, setFollowupNotes] = React.useState("");

  const openFollowupModal = React.useCallback((enq: InsuranceEnquiry) => {
    setSelectedFollowup(enq);
    setFollowupKind("call");
    setFollowupOutcome(
      enq.status === "New" || enq.status === "Follow-up" ? "Contacted" : enq.status
    );
    setFollowupLostReason(enq.lost_reason || "Price too high");
    setFollowupNextDate("");
    setFollowupNextTime("10:30");
    setFollowupNotes("");
  }, []);

  const [aiQuestion, setAiQuestion] = React.useState("");
  const [aiAnswer, setAiAnswer] = React.useState<{
    answer: string;
    engine: string;
    highlights: string[];
  } | null>(null);

  const centres = React.useMemo(() => ins?.centres ?? [], [ins?.centres]);
  const activeCentre = centres.find((c) => c.id === selectedCentreId);

  React.useEffect(() => {
    const first = centres[0];
    if (first) {
      if (!enqCentreId) setEnqCentreId(first.id);
      if (!polCentreId) setPolCentreId(first.id);
    }
  }, [centres, enqCentreId, polCentreId]);

  const handleSearchRcForEnquiry = async () => {
    const cleanRc = enqRc.trim().toUpperCase();
    if (cleanRc.length < 4) {
      toast.error("Enter at least 4 characters of the vehicle registration number.");
      return;
    }
    setIsSearchingRc(true);
    setEnqMatchedRecord(false);
    try {
      const res = await ownerService.listPucRecords({
        search: cleanRc,
        page: 1,
        page_size: 5,
      });
      const match =
        res.items.find(
          (r) => r.rc_number.replace(/\s+/g, "").toUpperCase() === cleanRc.replace(/\s+/g, "")
        ) ?? res.items[0];
      if (match) {
        setEnqName(match.customer_name);
        setEnqPhone(match.customer_phone);
        setEnqVehicleType(match.vehicle_type || "Car / LMV");
        if (match.centre_id) setEnqCentreId(match.centre_id);
        setEnqMatchedRecord(true);
      } else {
        toast.info("No existing PUC vehicle record found. Enter customer details manually.");
      }
    } catch {
      toast.error("Failed to look up vehicle registration.");
    } finally {
      setIsSearchingRc(false);
    }
  };

  const handleCreateEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enqCentreId || !enqName.trim() || !enqPhone.trim() || !enqRc.trim()) {
      toast.error("Please fill vehicle registration, centre, customer name, and mobile number.");
      return;
    }
    if (!enqConsent) {
      toast.error("Please confirm customer contact consent.");
      return;
    }
    const combinedFollowup = enqFollowupDate
      ? new Date(`${enqFollowupDate}T${enqFollowupTime || "10:30"}`).toISOString()
      : enqFollowup
        ? new Date(enqFollowup).toISOString()
        : null;
    const noteParts = [
      enqCoverage !== "Not decided" ? `Coverage: ${enqCoverage}` : null,
      enqCurrentExpiry ? `Current Expiry: ${enqCurrentExpiry}` : null,
      enqNotes.trim() || null,
    ].filter(Boolean);

    await createEnquiryMutation.mutateAsync({
      centre_id: enqCentreId,
      customer_name: enqName.trim(),
      customer_phone: enqPhone.trim(),
      rc_number: enqRc.trim().toUpperCase(),
      enquiry_type: enqType,
      source: enqMatchedRecord ? "PUC Records" : "Direct",
      vehicle_type: enqVehicleType,
      fuel_type: enqFuelType,
      assigned_to: enqAssigned.trim() || null,
      followup_at: combinedFollowup,
      notes: noteParts.join(" | ") || null,
    });
    setEnqName("");
    setEnqPhone("");
    setEnqRc("");
    setEnqAssigned("");
    setEnqFollowup("");
    setEnqFollowupDate("");
    setEnqCurrentExpiry("");
    setEnqNotes("");
    setEnqMatchedRecord(false);
    setIsEnquiryModalOpen(false);
  };

  const handleCreatePolicy = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !polCentreId ||
      !polName.trim() ||
      !polPhone.trim() ||
      !polRc.trim() ||
      !polInsurer.trim() ||
      !polExpiry
    ) {
      toast.error("Please fill all required policy fields.");
      return;
    }
    await createPolicyMutation.mutateAsync({
      centre_id: polCentreId,
      customer_name: polName.trim(),
      customer_phone: polPhone.trim(),
      rc_number: polRc.trim().toUpperCase(),
      insurer: polInsurer.trim(),
      policy_number: polNumber.trim() || null,
      policy_type: polType,
      premium_amount: Number(polPremium) || 0,
      expiry_date: polExpiry,
      od_expiry_date: polOdExpiry || null,
      tp_expiry_date: polExpiry,
    });
    if (convertingEnquiryId) {
      await updateEnquiryStatusMutation.mutateAsync({
        enquiryId: convertingEnquiryId,
        status: "Converted",
        remark: `Converted to ${polType} policy with ${polInsurer.trim()}`,
      });
      setConvertingEnquiryId(null);
    }
    setPolName("");
    setPolPhone("");
    setPolRc("");
    setPolNumber("");
    setPolPremium("");
    setPolExpiry("");
    setPolOdExpiry("");
    setIsPolicyModalOpen(false);
  };

  if (isSessionLoading || !user || user.is_superadmin || subQuery.isLoading) {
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

  if (subQuery.data && !subQuery.data.insurance_enabled) {
    return (
      <div className="min-h-screen w-full bg-[#F5F7F9] px-4 py-5 sm:px-6 lg:px-8">
        <div className="mx-auto w-full space-y-5">
          <OwnerHeader activeTab="insurance" />
          <div className="flex min-h-[60vh] items-center justify-center">
            <div className="w-full max-w-md rounded-2xl border border-[#E5E7EB] bg-white p-6 text-center shadow-xs">
              <h2 className="text-xl font-bold text-[#111827]">Insurance Module Not Enabled</h2>
              <p className="mt-2 text-sm text-[#6B7280]">
                The Insurance module is not enabled for your centres. Please contact your Super
                Admin to enable Insurance access.
              </p>
              <button
                type="button"
                onClick={() => router.push("/desk")}
                className="mt-5 h-10 rounded-lg bg-[#104D45] px-5 text-sm font-semibold text-white"
              >
                Back to Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-[#F5F7F9] px-4 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto w-full space-y-5">
        <OwnerHeader activeTab="insurance" />

        {/* Page Title & Action Controls */}
        <div className="flex flex-col gap-3 pt-1 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 md:justify-start">
            {(subTab === "Renewals" || subTab === "Reports") && !isAddingPolicy ? (
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <div className="flex items-center gap-1.5 text-xs font-medium text-[#6B7280]">
                  <button
                    type="button"
                    onClick={() => navigateToTab("Overview")}
                    className="hover:text-[#111827]"
                  >
                    &lt; Insurance
                  </button>
                  <span>/</span>
                  <span>{subTab === "Renewals" ? "Renewals Management" : "Insurance Reports"}</span>
                </div>
                <h1 className="text-xl font-bold tracking-tight text-[#111827] sm:text-2xl lg:text-[28px]">
                  {subTab === "Renewals" ? "Insurance Renewals" : "Insurance Reports"}
                </h1>
              </div>
            ) : (
              <h1 className="text-xl font-bold tracking-tight text-[#111827] sm:text-2xl lg:text-[28px]">
                {isAddingPolicy
                  ? "Add Policy"
                  : subTab === "Enquiries"
                    ? "Enquiries & Leads"
                    : subTab === "Policies"
                      ? "Policies Management"
                      : "Insurance"}
              </h1>
            )}

            {!isAddingPolicy ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex h-9 max-w-[180px] items-center justify-between gap-1.5 rounded-full border border-[#C6EFA4] bg-[#E5F9D4]/80 px-3 text-xs font-medium text-[#111827] hover:bg-[#DCF7C5] sm:h-10 sm:max-w-none sm:gap-2 sm:px-4 sm:text-sm"
                  >
                    <Building2 className="h-3.5 w-3.5 shrink-0 text-[#104D45] sm:h-4 sm:w-4" />
                    <span className="truncate">
                      {activeCentre ? activeCentre.name : "All Centres"}
                    </span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#4B5563] sm:h-4 sm:w-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuItem onClick={() => setSelectedCentreId("all")}>
                    All Centres ({centres.length})
                  </DropdownMenuItem>
                  {centres.map((c) => (
                    <DropdownMenuItem key={c.id} onClick={() => setSelectedCentreId(c.id)}>
                      {c.name}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </div>

          {isAddingPolicy ? null : subTab === "Reports" ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-4 text-sm font-medium text-[#111827] shadow-2xs hover:bg-[#F9FAFB]"
              >
                <Download className="h-4 w-4 text-[#374151]" />
                <span>Export PDF</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const rows = ins?.enquiries ?? [];
                  if (rows.length === 0) {
                    toast.info("No enquiries to export.");
                    return;
                  }
                  const headers = [
                    "Code",
                    "RC Number",
                    "Customer",
                    "Centre",
                    "Source",
                    "Enquiry Type",
                    "Assigned To",
                    "Status",
                    "Created At",
                  ];
                  const csvRows = rows.map((e) => [
                    e.code,
                    e.rc_number,
                    e.customer_name,
                    e.centre_name,
                    e.source,
                    e.enquiry_type,
                    e.assigned_to ?? "Unassigned",
                    e.status,
                    e.created_at,
                  ]);
                  const csv = [
                    headers.join(","),
                    ...csvRows.map((r) =>
                      r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")
                    ),
                  ].join("\n");
                  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                  const url = URL.createObjectURL(blob);
                  const link = document.createElement("a");
                  link.href = url;
                  link.download = `insurance-reports-${new Date().toISOString().slice(0, 10)}.csv`;
                  link.click();
                  URL.revokeObjectURL(url);
                  toast.success("Report CSV exported.");
                }}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-4 text-sm font-medium text-[#111827] shadow-2xs hover:bg-[#F9FAFB]"
              >
                <Download className="h-4 w-4 text-[#374151]" />
                <span>Export CSV</span>
              </button>
            </div>
          ) : subTab === "Renewals" ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => router.push("/desk/settings")}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-4 text-sm font-medium text-[#111827] shadow-2xs hover:bg-[#F9FAFB]"
              >
                <Settings className="h-4 w-4 text-[#374151]" />
                <span>Reminder Settings</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  const rows = ins?.policies ?? [];
                  if (rows.length === 0) {
                    toast.info("No renewal policies to export.");
                    return;
                  }
                  const headers = [
                    "RC Number",
                    "Customer",
                    "Phone",
                    "Centre",
                    "Insurer",
                    "Coverage Type",
                    "OD Expiry",
                    "TP Expiry",
                    "Status",
                  ];
                  const csvRows = rows.map((p) => [
                    p.rc_number,
                    p.customer_name,
                    p.customer_phone,
                    p.centre_name,
                    p.insurer,
                    p.policy_type,
                    p.od_expiry_date ?? "",
                    p.tp_expiry_date ?? p.expiry_date,
                    p.status,
                  ]);
                  const csv = [
                    headers.join(","),
                    ...csvRows.map((r) =>
                      r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")
                    ),
                  ].join("\n");
                  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                  const url = URL.createObjectURL(blob);
                  const link = document.createElement("a");
                  link.href = url;
                  link.download = `insurance-renewals-${new Date().toISOString().slice(0, 10)}.csv`;
                  link.click();
                  URL.revokeObjectURL(url);
                  toast.success("Renewals exported.");
                }}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#D1D5DB] bg-white px-4 text-sm font-medium text-[#111827] shadow-2xs hover:bg-[#F9FAFB]"
              >
                <Download className="h-4 w-4 text-[#374151]" />
                <span>Export</span>
                <ChevronDown className="h-4 w-4 text-[#6B7280]" />
              </button>
            </div>
          ) : (
            <div className="grid w-full grid-cols-3 gap-1.5 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-2.5">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex h-9 w-full items-center justify-center gap-1 rounded-full border border-[#E5E7EB] bg-white px-2 text-[11px] font-medium whitespace-nowrap text-[#111827] shadow-2xs hover:bg-[#F9FAFB] sm:h-10 sm:w-auto sm:gap-2 sm:px-4 sm:text-sm"
                  >
                    <Calendar className="h-3.5 w-3.5 shrink-0 text-[#4B5563] sm:h-4 sm:w-4" />
                    <span className="truncate">{periodLabel}</span>
                    <ChevronDown className="h-3 w-3 shrink-0 text-[#6B7280] sm:h-4 sm:w-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => setPeriodLabel("This month")}>
                    This month
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setPeriodLabel("Last 3 months")}>
                    Last 3 months
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setPeriodLabel("All time")}>
                    All time
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              {subTab === "Policies" && !isStaff ? (
                <button
                  type="button"
                  onClick={() => {
                    const rows = ins?.policies ?? [];
                    if (rows.length === 0) {
                      toast.info("No policies to export.");
                      return;
                    }
                    const headers = [
                      "RC Number",
                      "Customer",
                      "Policy Number",
                      "Insurer",
                      "Coverage Type",
                      "Premium",
                      "OD Expiry",
                      "TP Expiry",
                      "Status",
                    ];
                    const csvRows = rows.map((p) => [
                      p.rc_number,
                      p.customer_name,
                      p.policy_number ?? "",
                      p.insurer,
                      p.policy_type,
                      p.premium_amount,
                      p.od_expiry_date ?? "",
                      p.tp_expiry_date ?? p.expiry_date,
                      p.status,
                    ]);
                    const csv = [
                      headers.join(","),
                      ...csvRows.map((r) =>
                        r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")
                      ),
                    ].join("\n");
                    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                    const url = URL.createObjectURL(blob);
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = `insurance-policies-${new Date().toISOString().slice(0, 10)}.csv`;
                    link.click();
                    URL.revokeObjectURL(url);
                    toast.success("Policies exported.");
                  }}
                  className="inline-flex h-9 w-full items-center justify-center gap-1 rounded-full border border-[#D1D5DB] bg-white px-2 text-[11px] font-medium whitespace-nowrap text-[#111827] shadow-2xs hover:bg-[#F9FAFB] sm:h-10 sm:w-auto sm:gap-1.5 sm:px-4 sm:text-sm"
                >
                  <Download className="h-3.5 w-3.5 shrink-0 text-[#374151] sm:h-4 sm:w-4" />
                  <span>Export</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setIsEnquiryModalOpen(true)}
                  className="inline-flex h-9 w-full items-center justify-center gap-1 rounded-full border border-[#D1D5DB] bg-white px-2 text-[11px] font-medium whitespace-nowrap text-[#111827] shadow-2xs hover:bg-[#F9FAFB] sm:h-10 sm:w-auto sm:gap-1.5 sm:px-4 sm:text-sm"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0 text-[#374151] sm:h-4 sm:w-4" />
                  <span>New Enquiry</span>
                </button>
              )}

              {canRenewPolicy ? (
                <button
                  type="button"
                  onClick={() => {
                    setAddPolicyPrefill({
                      centreId:
                        selectedCentreId !== "all" ? selectedCentreId : (centres[0]?.id ?? ""),
                    });
                    setIsAddingPolicy(true);
                  }}
                  className="inline-flex h-9 w-full items-center justify-center gap-1 rounded-full bg-[#104D45] px-2 text-[11px] font-semibold whitespace-nowrap text-white shadow-2xs hover:bg-[#0D4039] sm:h-10 sm:w-auto sm:gap-1.5 sm:px-5 sm:text-sm"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                  <span>Add Policy</span>
                </button>
              ) : null}
            </div>
          )}
        </div>

        {/* Owner Red Alerts Strip */}
        {!isStaff && (ins?.alerts?.length ?? 0) > 0 && !isAddingPolicy ? (
          <div className="flex flex-wrap items-center gap-2">
            {ins?.alerts.map((alert) => (
              <button
                key={alert.id}
                type="button"
                onClick={() => navigateToTab(alert.target_tab)}
                className={
                  alert.severity === "critical"
                    ? "inline-flex items-center gap-2 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-1.5 text-xs font-semibold text-[#991B1B] transition-colors hover:bg-[#FEE2E2]"
                    : "inline-flex items-center gap-2 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-3.5 py-1.5 text-xs font-semibold text-[#92400E] transition-colors hover:bg-[#FEF3C7]"
                }
              >
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                <span>{alert.title}</span>
              </button>
            ))}
          </div>
        ) : null}

        {/* Sub-Tabs */}
        <div className="flex w-full max-w-full [scrollbar-width:none] items-center gap-1.5 overflow-x-auto rounded-2xl bg-[#EAECEF]/70 p-1 whitespace-nowrap [-ms-overflow-style:none] sm:w-fit sm:rounded-full [&::-webkit-scrollbar]:hidden">
          {visibleSubTabs.map((tab) => {
            const isActive = tab === subTab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => navigateToTab(tab)}
                className={
                  isActive
                    ? "shrink-0 rounded-full bg-[#104D45] px-3.5 py-1.5 text-xs font-semibold text-white shadow-2xs transition-colors sm:px-5 sm:py-2 sm:text-sm"
                    : "shrink-0 rounded-full px-3.5 py-1.5 text-xs font-medium text-[#374151] transition-colors hover:text-[#111827] sm:px-5 sm:py-2 sm:text-sm"
                }
              >
                {tab}
              </button>
            );
          })}
        </div>

        {isAddingPolicy ? (
          <InsuranceAddPolicyView
            centres={centres}
            existingPolicies={ins?.policies ?? []}
            prefill={addPolicyPrefill}
            onCancel={() => {
              setIsAddingPolicy(false);
              setAddPolicyPrefill(null);
            }}
            onSuccess={() => {
              setIsAddingPolicy(false);
              setAddPolicyPrefill(null);
              navigateToTab(isStaff ? "Renewals" : "Policies");
            }}
          />
        ) : isError ? (
          <div className="rounded-3xl border border-[#FEE2E2] bg-white p-8 text-center">
            <p className="text-sm font-medium text-[#991B1B]">Unable to load insurance data.</p>
            <button
              type="button"
              onClick={() => void refetch()}
              className="mt-3 rounded-full bg-[#104D45] px-4 py-2 text-xs font-semibold text-white"
            >
              Retry
            </button>
          </div>
        ) : subTab === "Overview" ? (
          <>
            {/* 4 KPI Cards */}
            <div className="space-y-1.5">
              <div className="relative">
                <div
                  className={
                    isStaff
                      ? "grid snap-x snap-mandatory [scrollbar-width:none] auto-cols-[minmax(175px,74%)] grid-flow-col gap-3 overflow-x-auto pr-6 pb-1 [-ms-overflow-style:none] sm:grid-flow-row sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:pr-0 sm:pb-0 [&::-webkit-scrollbar]:hidden"
                      : "grid snap-x snap-mandatory [scrollbar-width:none] auto-cols-[minmax(175px,74%)] grid-flow-col gap-3 overflow-x-auto pr-6 pb-1 [-ms-overflow-style:none] sm:grid-flow-row sm:grid-cols-4 sm:gap-4 sm:overflow-visible sm:pr-0 sm:pb-0 [&::-webkit-scrollbar]:hidden"
                  }
                >
                  {/* Open Enquiries (Lime Gradient) */}
                  <div className="flex min-w-0 snap-start flex-col justify-between rounded-3xl bg-gradient-to-br from-[#B8F46A] via-[#A1E84A] to-[#87D62D] p-4 text-[#111827] shadow-xs lg:p-5">
                    <div className="flex items-start justify-between">
                      <span className="text-xs font-medium text-[#111827] sm:text-sm">
                        Open Enquiries
                      </span>
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/85 text-[#111827] lg:h-8 lg:w-8">
                        <ArrowUpRight className="h-3.5 w-3.5 lg:h-4 lg:w-4" />
                      </span>
                    </div>
                    <div className="my-2.5 text-2xl font-bold tracking-tight lg:my-3 lg:text-[34px]">
                      {isLoading ? "—" : (ins?.open_enquiries_count ?? 0).toLocaleString("en-IN")}
                    </div>
                    <div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2.5 py-1 text-[11px] font-semibold text-[#166534] lg:gap-1.5 lg:px-3 lg:text-xs">
                        <TrendingUp className="h-3 w-3 lg:h-3.5 lg:w-3.5" />
                        {ins?.new_enquiries_this_week ?? 0} new this week
                      </span>
                    </div>
                  </div>

                  {/* Follow-ups Today */}
                  <div className="flex min-w-0 snap-start flex-col justify-between rounded-3xl border border-[#E5E7EB]/80 bg-white p-4 shadow-xs lg:p-5">
                    <div className="flex items-start justify-between">
                      <span className="text-xs font-medium text-[#374151] sm:text-sm">
                        Follow-ups Today
                      </span>
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F3F4F6] text-[#111827] lg:h-8 lg:w-8">
                        <ArrowUpRight className="h-3.5 w-3.5 lg:h-4 lg:w-4" />
                      </span>
                    </div>
                    <div className="my-2.5 text-2xl font-bold tracking-tight text-[#111827] lg:my-3 lg:text-[34px]">
                      {isLoading ? "—" : (ins?.followups_today_count ?? 0).toLocaleString("en-IN")}
                    </div>
                    <div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] px-2.5 py-1 text-[11px] font-semibold text-[#92400E] lg:gap-1.5 lg:px-3 lg:text-xs">
                        <AlertTriangle className="h-3 w-3 lg:h-3.5 lg:w-3.5" />
                        {ins?.overdue_followups_count ?? 0} overdue
                      </span>
                    </div>
                  </div>

                  {/* Active Policies (hidden for staff) */}
                  {!isStaff ? (
                    <div className="flex min-w-0 snap-start flex-col justify-between rounded-3xl border border-[#E5E7EB]/80 bg-white p-4 shadow-xs lg:p-5">
                      <div className="flex items-start justify-between">
                        <span className="text-xs font-medium text-[#374151] sm:text-sm">
                          Active Policies
                        </span>
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F3F4F6] text-[#111827] lg:h-8 lg:w-8">
                          <ArrowUpRight className="h-3.5 w-3.5 lg:h-4 lg:w-4" />
                        </span>
                      </div>
                      <div className="my-2.5 text-2xl font-bold tracking-tight text-[#111827] lg:my-3 lg:text-[34px]">
                        {isLoading
                          ? "—"
                          : (ins?.active_policies_count ?? 0).toLocaleString("en-IN")}
                      </div>
                      <div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#E5F9D4] px-2.5 py-1 text-[11px] font-semibold text-[#166534] lg:gap-1.5 lg:px-3 lg:text-xs">
                          <Layers className="h-3 w-3 lg:h-3.5 lg:w-3.5" />
                          Across all centres
                        </span>
                      </div>
                    </div>
                  ) : null}

                  {/* Upcoming Renewals */}
                  <div className="flex min-w-0 snap-start flex-col justify-between rounded-3xl border border-[#E5E7EB]/80 bg-white p-4 shadow-xs lg:p-5">
                    <div className="flex items-start justify-between">
                      <span className="text-xs font-medium text-[#374151] sm:text-sm">
                        Upcoming Renewals
                      </span>
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F3F4F6] text-[#111827] lg:h-8 lg:w-8">
                        <ArrowUpRight className="h-3.5 w-3.5 lg:h-4 lg:w-4" />
                      </span>
                    </div>
                    <div className="my-2.5 text-2xl font-bold tracking-tight text-[#111827] lg:my-3 lg:text-[34px]">
                      {isLoading
                        ? "—"
                        : (ins?.upcoming_renewals_count ?? 0).toLocaleString("en-IN")}
                    </div>
                    <div>
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#E5F9D4] px-2.5 py-1 text-[11px] font-semibold text-[#166534] lg:gap-1.5 lg:px-3 lg:text-xs">
                        <Calendar className="h-3 w-3 lg:h-3.5 lg:w-3.5" />
                        Next 30 days
                      </span>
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

            {/* Owner Command Center: Daily Summary + Ask AI Assistant */}
            {!isStaff ? (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
                {/* Daily Summary & Commission */}
                <div className="rounded-3xl border border-[#E5E7EB]/80 bg-white p-4 shadow-xs sm:p-5 lg:col-span-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-sm font-bold text-[#111827] sm:text-base">
                      Today&apos;s Team Digest
                    </h2>
                    <span className="rounded-full bg-[#E5F9D4] px-2.5 py-0.5 text-[11px] font-semibold text-[#166534]">
                      Commission: ₹{(ins?.total_commission_earned ?? 0).toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-2xl bg-[#F9FAFB] p-2.5">
                      <div className="text-lg font-bold text-[#111827]">
                        {ins?.daily_summary?.calls_today ?? 0}
                      </div>
                      <div className="text-[11px] text-[#6B7280]">Calls</div>
                    </div>
                    <div className="rounded-2xl bg-[#F9FAFB] p-2.5">
                      <div className="text-lg font-bold text-[#111827]">
                        {ins?.daily_summary?.whatsapp_today ?? 0}
                      </div>
                      <div className="text-[11px] text-[#6B7280]">WhatsApp</div>
                    </div>
                    <div className="rounded-2xl bg-[#F9FAFB] p-2.5">
                      <div className="text-lg font-bold text-[#111827]">
                        {ins?.daily_summary?.quotes_today ?? 0}
                      </div>
                      <div className="text-[11px] text-[#6B7280]">Quotes</div>
                    </div>
                    <div className="rounded-2xl bg-[#F9FAFB] p-2.5">
                      <div className="text-lg font-bold text-[#166534]">
                        {ins?.daily_summary?.converted_today ?? 0}
                      </div>
                      <div className="text-[11px] text-[#6B7280]">Converted</div>
                    </div>
                    <div className="rounded-2xl bg-[#F9FAFB] p-2.5">
                      <div className="text-lg font-bold text-[#111827]">
                        {ins?.daily_summary?.new_enquiries_today ?? 0}
                      </div>
                      <div className="text-[11px] text-[#6B7280]">New Leads</div>
                    </div>
                    <div className="rounded-2xl bg-[#FEF2F2] p-2.5">
                      <div className="text-lg font-bold text-[#991B1B]">
                        {ins?.daily_summary?.overdue_now ?? 0}
                      </div>
                      <div className="text-[11px] text-[#991B1B]">Overdue</div>
                    </div>
                  </div>
                </div>

                {/* Ask AI Assistant */}
                <div className="rounded-3xl border border-[#C6EFA4] bg-gradient-to-br from-[#F7FDE8] to-white p-4 shadow-xs sm:p-5 lg:col-span-7">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#104D45] text-[#9EE647]">
                        <Sparkles className="h-3.5 w-3.5" />
                      </span>
                      <h2 className="text-sm font-bold text-[#111827] sm:text-base">
                        Ask Insurance AI
                      </h2>
                    </div>
                    {aiAnswer ? (
                      <span className="rounded-full bg-[#E5F9D4] px-2.5 py-0.5 text-[10px] font-semibold text-[#166534]">
                        {aiAnswer.engine === "gemini" ? "Gemini AI" : "Smart Query Engine"}
                      </span>
                    ) : null}
                  </div>

                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!aiQuestion.trim()) return;
                      const res = await askAiMutation.mutateAsync({
                        question: aiQuestion.trim(),
                        centre_id: selectedCentreId !== "all" ? selectedCentreId : null,
                      });
                      setAiAnswer(res);
                    }}
                    className="flex items-center gap-2"
                  >
                    <input
                      type="text"
                      value={aiQuestion}
                      onChange={(e) => setAiQuestion(e.target.value)}
                      placeholder="Ask in English or Manglish (e.g. Overdue ethra?)"
                      className="h-10 min-w-0 flex-1 rounded-full border border-[#D1D5DB] bg-white px-4 text-xs text-[#111827] outline-none focus:border-[#104D45] sm:text-sm"
                    />
                    <button
                      type="submit"
                      disabled={askAiMutation.isPending}
                      className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#104D45] px-4 text-xs font-semibold text-white hover:bg-[#0D4039] disabled:opacity-60 sm:text-sm"
                    >
                      {askAiMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" />
                      )}
                      <span>Ask</span>
                    </button>
                  </form>

                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {[
                      "Overdue follow-ups?",
                      "Staff performance?",
                      "Owner commission?",
                      "Lost reasons?",
                      "Unassigned urgent?",
                    ].map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={async () => {
                          setAiQuestion(chip);
                          const res = await askAiMutation.mutateAsync({
                            question: chip,
                            centre_id: selectedCentreId !== "all" ? selectedCentreId : null,
                          });
                          setAiAnswer(res);
                        }}
                        className="rounded-full border border-[#E5E7EB] bg-white px-2.5 py-1 text-[11px] font-medium text-[#374151] hover:bg-[#F3F4F6]"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>

                  {aiAnswer ? (
                    <div className="mt-3 rounded-2xl border border-[#E5E7EB] bg-white p-3 text-xs leading-relaxed text-[#111827] sm:text-sm">
                      <p>{aiAnswer.answer}</p>
                      {aiAnswer.highlights.length > 0 ? (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {aiAnswer.highlights.map((h) => (
                            <span
                              key={h}
                              className="rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-[11px] font-semibold text-[#104D45]"
                            >
                              {h}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
            ) : null}

            {/* Middle Row: Conversion Chart + Today's Pending Follow-ups */}
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              {/* Enquiry Conversion (hidden for staff and small screens) */}
              {!isStaff ? (
                <div className="hidden min-w-0 flex-col justify-between rounded-3xl border border-[#E5E7EB]/80 bg-white p-4 shadow-xs sm:flex sm:p-6 lg:col-span-5">
                  <div className="mb-4 flex items-center justify-between">
                    <h2 className="text-lg font-bold text-[#111827]">Enquiry Conversion</h2>
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] px-3.5 py-1.5 text-xs font-medium text-[#374151]">
                      Monthly
                      <ChevronDown className="h-3.5 w-3.5 text-[#6B7280]" />
                    </span>
                  </div>

                  <div className="h-[240px] w-full">
                    {isLoading ? (
                      <Skeleton className="h-full w-full rounded-2xl" />
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart
                          data={ins?.conversion_series ?? []}
                          margin={{ top: 10, right: 8, left: -16, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                          <XAxis
                            dataKey="month"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: "#6B7280", fontSize: 12 }}
                          />
                          <YAxis
                            axisLine={false}
                            tickLine={false}
                            allowDecimals={false}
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
                            dataKey="enquiries"
                            name="Enquiries"
                            fill="#9EE647"
                            radius={[8, 8, 0, 0]}
                            maxBarSize={36}
                          />
                          <Line
                            type="monotone"
                            dataKey="converted"
                            name="Converted"
                            stroke="#104D45"
                            strokeWidth={2.5}
                            dot={{ r: 4, fill: "#FFFFFF", stroke: "#104D45", strokeWidth: 2 }}
                          />
                        </ComposedChart>
                      </ResponsiveContainer>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-center gap-6 text-xs font-medium text-[#4B5563]">
                    <span className="inline-flex items-center gap-2">
                      <span className="h-2.5 w-5 rounded-sm bg-[#9EE647]" />
                      Enquiries
                    </span>
                    <span className="inline-flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full border-2 border-[#104D45] bg-white" />
                      Converted
                    </span>
                  </div>
                </div>
              ) : null}

              {/* Today's Pending Follow-ups */}
              <div
                className={
                  isStaff
                    ? "min-w-0 rounded-3xl border border-[#E5E7EB]/80 bg-white p-4 shadow-xs sm:p-6 lg:col-span-12"
                    : "min-w-0 rounded-3xl border border-[#E5E7EB]/80 bg-white p-4 shadow-xs sm:p-6 lg:col-span-7"
                }
              >
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-lg font-bold text-[#111827]">
                    Today&apos;s Pending Follow-ups
                  </h2>
                  <button
                    type="button"
                    onClick={() => navigateToTab("Enquiries")}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-[#104D45] hover:underline"
                  >
                    <span>View all</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#E5E7EB] text-xs font-semibold text-[#6B7280]">
                        <th className="py-2.5 pr-3">Customer</th>
                        <th className="py-2.5 pr-3">Registration</th>
                        <th className="py-2.5 pr-3">Centre</th>
                        <th className="py-2.5 pr-3">Assigned</th>
                        <th className="py-2.5 pr-3">Status</th>
                        <th className="py-2.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3F4F6]">
                      {(ins?.pending_followups ?? []).length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-sm text-[#6B7280]">
                            No pending insurance follow-ups. Click &ldquo;+ New Enquiry&rdquo; to
                            add one.
                          </td>
                        </tr>
                      ) : (
                        (ins?.pending_followups ?? []).map((enq) => (
                          <tr
                            key={enq.id}
                            onClick={() => openFollowupModal(enq)}
                            className="cursor-pointer transition-colors hover:bg-[#F9FAFB]"
                          >
                            <td className="py-3 pr-3 font-medium text-[#111827]">
                              <div>{enq.customer_name}</div>
                              <div className="text-[11px] font-normal text-[#6B7280]">
                                {enq.customer_phone}
                              </div>
                            </td>
                            <td className="py-3 pr-3 text-[#374151]">{enq.rc_number}</td>
                            <td className="py-3 pr-3 text-[#4B5563]">{enq.centre_name}</td>
                            <td className="py-3 pr-3 text-[#4B5563]">{enq.assigned_to ?? "—"}</td>
                            <td className="py-3 pr-3">
                              {enq.is_overdue ? (
                                <span className="rounded-full bg-[#FEF3C7] px-2.5 py-1 text-xs font-semibold text-[#92400E]">
                                  Overdue
                                </span>
                              ) : (
                                <span className="rounded-full bg-[#E5F9D4] px-2.5 py-1 text-xs font-semibold text-[#166534]">
                                  Pending
                                </span>
                              )}
                            </td>
                            <td className="py-3 text-right">
                              <div
                                className="flex items-center justify-end gap-1.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={() => openFollowupModal(enq)}
                                  className="inline-flex h-7 items-center gap-1 rounded-full bg-[#104D45] px-2.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#0B3B35]"
                                  title="Open details & update follow-up"
                                >
                                  <CheckCircle2 className="h-3 w-3" />
                                  <span>Update</span>
                                </button>
                                <a
                                  href={`https://wa.me/${enq.customer_phone.replace(/\D/g, "")}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[#E5F9D4] hover:bg-[#D5F5BC]"
                                  title="WhatsApp"
                                >
                                  <WhatsAppIcon className="h-3.5 w-3.5" />
                                </a>
                                <a
                                  href={`tel:${enq.customer_phone}`}
                                  className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F3F4F6] text-[#374151] hover:bg-[#E5E7EB]"
                                  title="Call"
                                >
                                  <Phone className="h-3.5 w-3.5" />
                                </a>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Bottom Card: Upcoming Insurance Renewals */}
            <div className="rounded-3xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold text-[#111827]">Upcoming Insurance Renewals</h2>
                <button
                  type="button"
                  onClick={() => navigateToTab("Renewals")}
                  className="inline-flex items-center gap-1 text-sm font-semibold text-[#104D45] hover:underline"
                >
                  <span>View all</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] text-left text-sm">
                  <thead>
                    <tr className="rounded-xl bg-[#F3F4F6]/80 text-xs font-semibold text-[#374151]">
                      <th className="rounded-l-xl px-4 py-3">RC Number</th>
                      <th className="px-4 py-3">Customer</th>
                      <th className="px-4 py-3">Insurer</th>
                      <th className="px-4 py-3">Policy Expiry</th>
                      <th className="px-4 py-3">Centre</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="rounded-r-xl px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F4F6]">
                    {(ins?.upcoming_renewals ?? []).length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-10 text-center text-sm text-[#6B7280]">
                          No upcoming insurance policy renewals in the next 30 days.
                        </td>
                      </tr>
                    ) : (
                      (ins?.upcoming_renewals ?? []).map((pol) => (
                        <tr key={pol.id} className="hover:bg-[#F9FAFB]">
                          <td className="px-4 py-3.5 font-semibold text-[#111827]">
                            {pol.rc_number}
                          </td>
                          <td className="px-4 py-3.5 text-[#111827]">{pol.customer_name}</td>
                          <td className="px-4 py-3.5 text-[#4B5563]">{pol.insurer}</td>
                          <td className="px-4 py-3.5 text-[#4B5563]">
                            {formatDate(pol.expiry_date)}
                          </td>
                          <td className="px-4 py-3.5 text-[#4B5563]">{pol.centre_name}</td>
                          <td className="px-4 py-3.5">
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
                              <Check className="h-3.5 w-3.5" />
                              {pol.status}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <a
                                href={`https://wa.me/${pol.customer_phone.replace(/\D/g, "")}`}
                                target="_blank"
                                rel="noreferrer"
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E5F9D4] hover:bg-[#D5F5BC]"
                              >
                                <WhatsAppIcon className="h-4 w-4" />
                              </a>
                              <a
                                href={`tel:${pol.customer_phone}`}
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F4F6] text-[#374151]"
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
            </div>
          </>
        ) : subTab === "Enquiries" ? (
          <InsuranceEnquiriesTab
            enquiries={ins?.enquiries ?? []}
            centres={centres}
            staffNames={ins?.staff_names ?? []}
            selectedCentreId={selectedCentreId}
            onSelectCentreId={setSelectedCentreId}
            initialSelectedEnquiryId={jumpEnquiryId ?? queryEnquiryId}
            canRenewPolicy={canRenewPolicy}
            onConvertToPolicy={(enq) => {
              setAddPolicyPrefill({
                enquiryId: enq.id,
                enquiryCode: enq.code,
                centreId: enq.centre_id,
                customerName: enq.customer_name,
                customerPhone: enq.customer_phone,
                rcNumber: enq.rc_number,
                vehicleType: enq.vehicle_type,
              });
              setIsAddingPolicy(true);
            }}
          />
        ) : subTab === "Policies" ? (
          <InsurancePoliciesTab
            policies={ins?.policies ?? []}
            enquiries={ins?.enquiries ?? []}
            centres={centres}
            selectedCentreId={selectedCentreId}
            onSelectCentreId={setSelectedCentreId}
            initialViewingPolicyId={jumpPolicyId ?? queryPolicyId}
            onCreateRenewalEnquiry={(pol) => {
              setEnqCentreId(pol.centre_id);
              setEnqRc(pol.rc_number);
              setEnqName(pol.customer_name);
              setEnqPhone(pol.customer_phone);
              setEnqType("Renewal");
              setEnqCurrentExpiry(pol.tp_expiry_date ?? pol.expiry_date);
              setIsEnquiryModalOpen(true);
            }}
          />
        ) : subTab === "Renewals" ? (
          <InsuranceRenewalsTab
            policies={ins?.policies ?? []}
            enquiries={ins?.enquiries ?? []}
            centres={centres}
            staffNames={ins?.staff_names ?? []}
            selectedCentreId={selectedCentreId}
            onSelectCentreId={setSelectedCentreId}
            onViewEnquiry={(enq) => {
              setJumpEnquiryId(enq.id);
              navigateToTab("Enquiries", { enquiryId: enq.id });
            }}
            onNewEnquiry={(pol) => {
              setEnqCentreId(pol.centre_id);
              setEnqRc(pol.rc_number);
              setEnqName(pol.customer_name);
              setEnqPhone(pol.customer_phone);
              setEnqType("Renewal");
              setEnqCurrentExpiry(pol.tp_expiry_date ?? pol.expiry_date);
              setIsEnquiryModalOpen(true);
            }}
            onViewPolicy={(pol) => {
              setJumpPolicyId(pol.id);
              navigateToTab("Policies", { policyId: pol.id });
            }}
            onExportCsv={(rows) => {
              if (rows.length === 0) {
                toast.info("No renewals to export.");
                return;
              }
              const headers = [
                "RC Number",
                "Customer",
                "Phone",
                "Centre",
                "Coverage",
                "Expiry Date",
                "Renewal Status",
                "Assigned Staff",
              ];
              const csvRows = rows.map((r) => [
                r.policy.rc_number,
                r.policy.customer_name,
                r.policy.customer_phone,
                r.policy.centre_name,
                r.coverageLabel,
                r.expiryDateStr,
                r.renewalStatus,
                r.assignedStaff ?? "Unassigned",
              ]);
              const csv = [
                headers.join(","),
                ...csvRows.map((row) =>
                  row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")
                ),
              ].join("\n");
              const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
              const url = URL.createObjectURL(blob);
              const link = document.createElement("a");
              link.href = url;
              link.download = `insurance-renewals-${new Date().toISOString().slice(0, 10)}.csv`;
              link.click();
              URL.revokeObjectURL(url);
              toast.success("Renewals exported.");
            }}
          />
        ) : (
          <InsuranceReportsTab
            enquiries={ins?.enquiries ?? []}
            policies={ins?.policies ?? []}
            centres={centres}
            staffNames={ins?.staff_names ?? []}
            selectedCentreId={selectedCentreId}
            onSelectCentreId={setSelectedCentreId}
            onJumpToEnquiries={() => navigateToTab("Enquiries")}
            onJumpToRenewals={() => navigateToTab("Renewals")}
            onViewEnquiry={(enq) => {
              setJumpEnquiryId(enq.id);
              navigateToTab("Enquiries", { enquiryId: enq.id });
            }}
            totalCommissionEarned={ins?.total_commission_earned ?? 0}
            lostReasonBreakdown={ins?.lost_reason_breakdown ?? []}
            deskRole={user.desk_role}
            currentUserName={user.name}
          />
        )}
      </div>

      {/* New Enquiry Modal */}
      <Dialog open={isEnquiryModalOpen} onOpenChange={setIsEnquiryModalOpen}>
        <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-[540px]">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-[#111827]">New Enquiry</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreateEnquiry} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[#111827]">
                Vehicle Registration Number <span className="text-red-500">*</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={enqRc}
                  onChange={(e) => {
                    setEnqRc(normalizeRcNumber(e.target.value));
                    setEnqMatchedRecord(false);
                  }}
                  placeholder="KL07AB1234"
                  className="h-10 flex-1 rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm font-medium text-[#111827] uppercase outline-none focus:border-[#104D45]"
                />
                <button
                  type="button"
                  onClick={() => void handleSearchRcForEnquiry()}
                  disabled={isSearchingRc}
                  title="Search existing vehicle and customer"
                  className="inline-flex h-10 w-11 shrink-0 items-center justify-center rounded-xl bg-[#104D45] text-white hover:bg-[#0B3B35] disabled:opacity-60"
                >
                  {isSearchingRc ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="h-4 w-4" />
                  )}
                </button>
              </div>
              {enqMatchedRecord ? (
                <div className="mt-2 flex items-center gap-2 rounded-xl bg-[#E5F9D4] px-3 py-2 text-xs font-semibold text-[#166534]">
                  <Link2 className="h-3.5 w-3.5" />
                  <span>Existing vehicle and customer found</span>
                </div>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111827]">
                  Customer Name
                </label>
                <input
                  type="text"
                  value={enqName}
                  onChange={(e) => setEnqName(e.target.value)}
                  placeholder="Ajay Menon"
                  className={cn(
                    "h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45]",
                    enqMatchedRecord ? "bg-[#E5F9D4]/50" : "bg-[#F9FAFB]"
                  )}
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111827]">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  value={enqPhone}
                  onChange={(e) => setEnqPhone(e.target.value)}
                  placeholder="+91 98•••• 12345"
                  className={cn(
                    "h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45]",
                    enqMatchedRecord ? "bg-[#E5F9D4]/50" : "bg-[#F9FAFB]"
                  )}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111827]">
                  Vehicle Type
                </label>
                <select
                  value={enqVehicleType}
                  onChange={(e) => setEnqVehicleType(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#111827]"
                >
                  <option value="Car / LMV">Car / LMV</option>
                  <option value="Two Wheeler">Two Wheeler</option>
                  <option value="Three Wheeler">Three Wheeler</option>
                  <option value="Light Commercial Vehicle">Light Commercial Vehicle</option>
                  <option value="Heavy Vehicle">Heavy Vehicle</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111827]">Centre</label>
                <select
                  value={enqCentreId}
                  onChange={(e) => setEnqCentreId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#111827]"
                >
                  {centres.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111827]">
                  Enquiry Type
                </label>
                <select
                  value={enqType}
                  onChange={(e) => setEnqType(e.target.value as "New Policy" | "Renewal")}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#111827]"
                >
                  <option value="Renewal">Renewal</option>
                  <option value="New Policy">New Policy</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111827]">
                  Required Coverage
                </label>
                <select
                  value={enqCoverage}
                  onChange={(e) => setEnqCoverage(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#111827]"
                >
                  <option value="Not decided">Not decided</option>
                  <option value="Comprehensive">Comprehensive</option>
                  <option value="Third Party">Third Party</option>
                  <option value="Zero Depreciation">Zero Depreciation</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111827]">
                  Current Policy Expiry{" "}
                  <span className="font-normal text-[#6B7280]">(Optional)</span>
                </label>
                <div className="flex h-10 items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3">
                  <Calendar className="h-4 w-4 shrink-0 text-[#6B7280]" />
                  <input
                    type="date"
                    value={enqCurrentExpiry}
                    onChange={(e) => setEnqCurrentExpiry(e.target.value)}
                    className="w-full text-sm text-[#111827] outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#111827]">
                  Assigned Staff
                </label>
                <select
                  value={enqAssigned}
                  onChange={(e) => setEnqAssigned(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#111827]"
                >
                  <option value="">{user?.name ? `${user.name} (You)` : "Select staff"}</option>
                  {(ins?.staff_names ?? []).map((name) => (
                    <option key={name} value={name}>
                      {name === user?.name ? `${name} (You)` : name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#111827]">
                Next Follow-up <span className="font-normal text-[#6B7280]">(Optional)</span>
              </label>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex h-10 items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3">
                  <Calendar className="h-4 w-4 shrink-0 text-[#6B7280]" />
                  <input
                    type="date"
                    value={enqFollowupDate}
                    onChange={(e) => setEnqFollowupDate(e.target.value)}
                    className="w-full text-sm text-[#111827] outline-none"
                  />
                </div>
                <div className="flex h-10 items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-3">
                  <Clock className="h-4 w-4 shrink-0 text-[#6B7280]" />
                  <input
                    type="time"
                    value={enqFollowupTime}
                    onChange={(e) => setEnqFollowupTime(e.target.value)}
                    className="w-full text-sm text-[#111827] outline-none"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#111827]">
                Remarks <span className="font-normal text-[#6B7280]">(Optional)</span>
              </label>
              <textarea
                rows={2}
                value={enqNotes}
                onChange={(e) => setEnqNotes(e.target.value)}
                placeholder="Enter remarks"
                className="w-full rounded-xl border border-[#E5E7EB] bg-white p-3 text-sm text-[#111827] outline-none focus:border-[#104D45]"
              />
            </div>

            <label className="flex cursor-pointer items-start gap-2.5 border-t border-[#F3F4F6] pt-3">
              <input
                type="checkbox"
                checked={enqConsent}
                onChange={(e) => setEnqConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#D1D5DB]"
              />
              <div>
                <div className="text-xs font-semibold text-[#111827]">
                  Customer agrees to be contacted about this enquiry
                </div>
                <div className="text-[11px] text-[#6B7280]">
                  Follow-up reminders respect contact consent.
                </div>
              </div>
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-2 text-xs text-[#6B7280]">
                <span>Status:</span>
                <span className="rounded-full bg-[#E5F9D4] px-2.5 py-0.5 font-semibold text-[#166534]">
                  New
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsEnquiryModalOpen(false)}
                  className="h-10 rounded-full border border-[#E5E7EB] px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createEnquiryMutation.isPending}
                  className="h-10 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white hover:bg-[#0B3B35] disabled:opacity-60"
                >
                  {createEnquiryMutation.isPending ? "Creating..." : "Create Enquiry"}
                </button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Policy Modal */}
      <Dialog open={isPolicyModalOpen} onOpenChange={setIsPolicyModalOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Add Insurance Policy</DialogTitle>
            <DialogDescription>Record an active motor insurance policy.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreatePolicy} className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">Centre</label>
                <select
                  value={polCentreId}
                  onChange={(e) => setPolCentreId(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm"
                >
                  {centres.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">RC Number</label>
                <input
                  type="text"
                  value={polRc}
                  onChange={(e) => setPolRc(normalizeRcNumber(e.target.value))}
                  placeholder="KL07AB1234"
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm uppercase"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">
                  Customer Name
                </label>
                <input
                  type="text"
                  value={polName}
                  onChange={(e) => setPolName(e.target.value)}
                  placeholder="Ajay Menon"
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">Phone</label>
                <input
                  type="tel"
                  value={polPhone}
                  onChange={(e) => setPolPhone(e.target.value)}
                  placeholder="+919876543210"
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">Insurer</label>
                <input
                  type="text"
                  value={polInsurer}
                  onChange={(e) => setPolInsurer(e.target.value)}
                  placeholder="Bajaj Allianz"
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">Policy Type</label>
                <select
                  value={polType}
                  onChange={(e) => setPolType(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm"
                >
                  <option value="Comprehensive">Comprehensive</option>
                  <option value="Third Party">Third Party</option>
                  <option value="Own Damage">Own Damage</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">
                  Policy Number
                </label>
                <input
                  type="text"
                  value={polNumber}
                  onChange={(e) => setPolNumber(e.target.value)}
                  placeholder="POL-89321"
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">Premium (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={polPremium}
                  onChange={(e) => setPolPremium(e.target.value)}
                  placeholder="4500"
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">
                  OD Expiry (Optional)
                </label>
                <input
                  type="date"
                  value={polOdExpiry}
                  onChange={(e) => setPolOdExpiry(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">
                  TP Expiry Date
                </label>
                <input
                  type="date"
                  value={polExpiry}
                  onChange={(e) => setPolExpiry(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm"
                />
              </div>
            </div>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setIsPolicyModalOpen(false)}
                className="h-10 rounded-full border border-[#E5E7EB] px-4 text-sm font-medium text-[#374151]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createPolicyMutation.isPending}
                className="h-10 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white"
              >
                {createPolicyMutation.isPending ? "Saving..." : "Save Policy"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Follow-up Detail & Update Modal */}
      <Dialog
        open={Boolean(selectedFollowup)}
        onOpenChange={(open) => !open && setSelectedFollowup(null)}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[540px]">
          <DialogHeader>
            <DialogTitle className="flex flex-wrap items-center gap-2">
              <span>{selectedFollowup?.customer_name}</span>
              <span className="rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-xs font-semibold text-[#104D45]">
                {selectedFollowup?.rc_number}
              </span>
              {selectedFollowup?.is_overdue ? (
                <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-xs font-semibold text-[#92400E]">
                  Overdue
                </span>
              ) : (
                <span className="rounded-full bg-[#E5F9D4] px-2.5 py-0.5 text-xs font-semibold text-[#166534]">
                  {selectedFollowup?.status}
                </span>
              )}
            </DialogTitle>
            <DialogDescription>
              {selectedFollowup?.centre_name} · {selectedFollowup?.enquiry_type} (
              {selectedFollowup?.source})
            </DialogDescription>
          </DialogHeader>

          {selectedFollowup ? (
            <div className="space-y-4">
              {/* Quick Customer Info & Contact */}
              <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-xs">
                <div>
                  <span className="text-[#6B7280]">Phone:</span>{" "}
                  <a
                    href={`tel:${selectedFollowup.customer_phone}`}
                    className="font-semibold text-[#104D45] hover:underline"
                  >
                    {selectedFollowup.customer_phone}
                  </a>
                </div>
                <div>
                  <span className="text-[#6B7280]">Assigned:</span>{" "}
                  <span className="font-semibold text-[#111827]">
                    {selectedFollowup.assigned_to ?? "Unassigned"}
                  </span>
                </div>
                <div>
                  <span className="text-[#6B7280]">Vehicle:</span>{" "}
                  <span className="font-medium text-[#111827]">
                    {[selectedFollowup.vehicle_type, selectedFollowup.fuel_type]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-[#6B7280]">Scheduled:</span>{" "}
                  <span className="font-medium text-[#111827]">
                    {selectedFollowup.followup_at
                      ? formatDate(selectedFollowup.followup_at)
                      : "Not set"}
                  </span>
                </div>
                {selectedFollowup.notes ? (
                  <div className="col-span-2 border-t border-[#E5E7EB] pt-2 text-[#374151]">
                    <span className="font-semibold text-[#111827]">Notes: </span>
                    {selectedFollowup.notes}
                  </div>
                ) : null}
              </div>

              {/* Recent Activities */}
              {selectedFollowup.activities && selectedFollowup.activities.length > 0 ? (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-[#374151]">Recent Activity</p>
                  <div className="max-h-32 space-y-1.5 overflow-y-auto rounded-xl border border-[#E5E7EB] bg-white p-2.5">
                    {selectedFollowup.activities.slice(0, 5).map((act) => (
                      <div
                        key={act.id}
                        className="border-b border-[#F3F4F6] pb-1.5 text-xs last:border-0 last:pb-0"
                      >
                        <div className="flex items-center justify-between text-[11px] text-[#6B7280]">
                          <span className="font-semibold text-[#104D45] uppercase">{act.kind}</span>
                          <span>
                            {act.actor} · {formatDate(act.created_at)}
                          </span>
                        </div>
                        <p className="mt-0.5 text-[#111827]">{act.message}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Follow-up Update Form */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const noteText = followupNotes.trim() || `Follow-up updated (${followupOutcome})`;
                  await addActivityMutation.mutateAsync({
                    enquiryId: selectedFollowup.id,
                    payload: {
                      kind: followupKind,
                      message: noteText,
                      actor: user?.name ?? undefined,
                    },
                  });
                  const nextIso =
                    followupOutcome !== "Converted" &&
                    followupOutcome !== "Lost" &&
                    followupNextDate
                      ? `${followupNextDate}T${followupNextTime || "10:30"}:00`
                      : undefined;
                  await updateEnquiryStatusMutation.mutateAsync({
                    enquiryId: selectedFollowup.id,
                    status: followupOutcome,
                    followup_at: nextIso,
                    lost_reason: followupOutcome === "Lost" ? followupLostReason : undefined,
                  });
                  setSelectedFollowup(null);
                }}
                className="space-y-3"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#374151]">
                      Activity Type
                    </label>
                    <select
                      value={followupKind}
                      onChange={(e) =>
                        setFollowupKind(e.target.value as "call" | "whatsapp" | "note")
                      }
                      className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm"
                    >
                      <option value="call">Phone Call</option>
                      <option value="whatsapp">WhatsApp</option>
                      <option value="note">Note</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#374151]">
                      Follow-up Outcome
                    </label>
                    <select
                      value={followupOutcome}
                      onChange={(e) => setFollowupOutcome(e.target.value as InsuranceEnquiryStatus)}
                      className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm"
                    >
                      <option value="Contacted">Contacted</option>
                      <option value="Quote Shared">Quote Shared</option>
                      <option value="Follow-up">Follow-up Scheduled</option>
                      <option value="Converted">Converted</option>
                      <option value="Lost">Not Interested / Lost</option>
                    </select>
                  </div>
                </div>

                {followupOutcome === "Lost" ? (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#374151]">
                      Lost Reason <span className="text-red-500">*</span>
                    </label>
                    <select
                      required
                      value={followupLostReason}
                      onChange={(e) => setFollowupLostReason(e.target.value)}
                      className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm"
                    >
                      <option value="Price too high">Price too high</option>
                      <option value="Renewed outside">Renewed outside</option>
                      <option value="Vehicle sold">Vehicle sold</option>
                      <option value="Not reachable">Not reachable</option>
                      <option value="Not interested">Not interested</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                ) : null}

                {followupOutcome !== "Converted" && followupOutcome !== "Lost" ? (
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#374151]">
                        Next Follow-up Date (Optional)
                      </label>
                      <input
                        type="date"
                        value={followupNextDate}
                        onChange={(e) => setFollowupNextDate(e.target.value)}
                        className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#374151]">Time</label>
                      <input
                        type="time"
                        value={followupNextTime}
                        onChange={(e) => setFollowupNextTime(e.target.value)}
                        className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm"
                      />
                    </div>
                  </div>
                ) : null}

                <div>
                  <label className="mb-1 block text-xs font-medium text-[#374151]">
                    Follow-up Details / Notes
                  </label>
                  <textarea
                    rows={3}
                    value={followupNotes}
                    onChange={(e) => setFollowupNotes(e.target.value)}
                    placeholder="Enter call outcome, quoted amount, or customer response..."
                    className="w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-sm outline-none focus:border-[#104D45] focus:bg-white"
                  />
                </div>

                <DialogFooter className="flex-wrap gap-2 pt-1">
                  {canRenewPolicy ? (
                    <button
                      type="button"
                      onClick={() => {
                        const target = selectedFollowup;
                        setSelectedFollowup(null);
                        setAddPolicyPrefill({
                          centreId: target.centre_id,
                          customerName: target.customer_name,
                          customerPhone: target.customer_phone,
                          rcNumber: target.rc_number,
                          enquiryId: target.id,
                        });
                        setIsAddingPolicy(true);
                      }}
                      className="mr-auto h-10 rounded-full border border-[#104D45] px-4 text-xs font-semibold text-[#104D45] hover:bg-[#ECFCCB]"
                    >
                      Convert to Policy
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setSelectedFollowup(null)}
                    className="h-10 rounded-full border border-[#E5E7EB] px-4 text-sm font-medium text-[#374151]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={
                      addActivityMutation.isPending || updateEnquiryStatusMutation.isPending
                    }
                    className="h-10 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white hover:bg-[#0B3B35] disabled:opacity-60"
                  >
                    {addActivityMutation.isPending || updateEnquiryStatusMutation.isPending
                      ? "Updating..."
                      : "Save & Update Follow-up"}
                  </button>
                </DialogFooter>
              </form>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
