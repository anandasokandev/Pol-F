"use client";

import {
  AlertCircle,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  Filter,
  KeyRound,
  Layers,
  MoreHorizontal,
  Pause,
  Pencil,
  Plus,
  Search,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { AccessDeniedCard } from "@/components/shared/access-denied-card";
import { PasswordInput } from "@/components/shared/password-input";
import { SuperAdminHeader } from "@/components/superadmin/superadmin-header";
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
import { Skeleton } from "@/components/ui/skeleton";
import { PermissionGuard } from "@/features/auth/components/permission-guard";
import {
  useCreateOrganisation,
  useCreateSubscription,
  useOrganisations,
  usePlans,
  useRecordSubscriptionPayment,
  useRenewSubscription,
  useSetOrganisationPassword,
  useSubscriptionDetail,
  useToggleOrganisationStatus,
  useUpdateOrganisation,
} from "@/features/superadmin/hooks/use-superadmin";
import {
  downloadSubscriptionInvoice,
  type SubscriptionInvoiceData,
} from "@/features/superadmin/utils/subscription-invoice";
import type {
  OrganisationStatus,
  OrganisationSummary,
} from "@/features/superadmin/types/superadmin.types";
import { formatDate } from "@/lib/utils";

type StatusTab = "All" | OrganisationStatus;

function StatusPill({ status }: { status: OrganisationStatus }) {
  if (status === "Active") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
        Active
      </span>
    );
  }
  if (status === "Trial") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#92400E]">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        Trial
      </span>
    );
  }
  if (status === "Expired") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEE2E2] px-3 py-1 text-xs font-semibold text-[#991B1B]">
        <X className="h-3.5 w-3.5" aria-hidden="true" />
        Expired
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F4F6] px-3 py-1 text-xs font-semibold text-[#374151]">
      <Pause className="h-3 w-3" aria-hidden="true" />
      Suspended
    </span>
  );
}

export function OrganisationsView() {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<StatusTab>("All");
  const [search, setSearch] = React.useState("");
  const [planFilter, setPlanFilter] = React.useState("All Plans");
  const [statusFilter, setStatusFilter] = React.useState("All Status");
  const [dateFilter, setDateFilter] = React.useState("Registration date");
  const [page, setPage] = React.useState(1);

  const [addOpen, setAddOpen] = React.useState(false);
  const [orgName, setOrgName] = React.useState("");
  const [ownerName, setOwnerName] = React.useState("");
  const [ownerPhone, setOwnerPhone] = React.useState("");
  const [ownerEmail, setOwnerEmail] = React.useState("");
  const [ownerPassword, setOwnerPassword] = React.useState("");
  const [selectedPlanId, setSelectedPlanId] = React.useState("");
  const [billingCycle, setBillingCycle] = React.useState<"Monthly" | "Yearly">("Monthly");
  const [isTrialPlan, setIsTrialPlan] = React.useState(false);
  const [purchasedCentres, setPurchasedCentres] = React.useState("1");
  const [recordPaymentNow, setRecordPaymentNow] = React.useState(true);
  const [paymentAmount, setPaymentAmount] = React.useState("");
  const [paymentReference, setPaymentReference] = React.useState("");

  // Manage Subscription & Payment modal for existing orgs
  const [subOrg, setSubOrg] = React.useState<OrganisationSummary | null>(null);
  const [subPlanId, setSubPlanId] = React.useState("");
  const [subCycle, setSubCycle] = React.useState<"Monthly" | "Yearly">("Monthly");
  const [subIsTrial, setSubIsTrial] = React.useState(false);
  const [subPurchasedCentres, setSubPurchasedCentres] = React.useState("1");
  const [subPayAmount, setSubPayAmount] = React.useState("");
  const [subPayRef, setSubPayRef] = React.useState("");

  // View & Edit Organisation modals
  const [viewOrg, setViewOrg] = React.useState<OrganisationSummary | null>(null);
  const [editOrg, setEditOrg] = React.useState<OrganisationSummary | null>(null);
  const [editName, setEditName] = React.useState("");
  const [editOwnerName, setEditOwnerName] = React.useState("");
  const [editOwnerPhone, setEditOwnerPhone] = React.useState("");
  const [editOwnerEmail, setEditOwnerEmail] = React.useState("");

  // Instant invoice modal after payment success
  const [invoiceSuccess, setInvoiceSuccess] = React.useState<SubscriptionInvoiceData | null>(null);

  const [passwordOrg, setPasswordOrg] = React.useState<OrganisationSummary | null>(null);
  const [newPassword, setNewPassword] = React.useState("");
  const [newEmail, setNewEmail] = React.useState("");

  const effectiveStatus =
    statusFilter !== "All Status" ? statusFilter : activeTab !== "All" ? activeTab : undefined;

  const orgsQuery = useOrganisations({
    page,
    page_size: 10,
    search: search.trim() || undefined,
    status: effectiveStatus,
    plan: planFilter !== "All Plans" ? planFilter : undefined,
  });

  const plansQuery = usePlans({ status: "Active" });
  const activePlans = React.useMemo(() => plansQuery.data?.data ?? [], [plansQuery.data?.data]);

  const createMutation = useCreateOrganisation();
  const updateOrgMutation = useUpdateOrganisation();
  const createSubMutation = useCreateSubscription();
  const renewSubMutation = useRenewSubscription();
  const recordPaymentMutation = useRecordSubscriptionPayment();
  const subDetailQuery = useSubscriptionDetail(subOrg?.subscription_id ?? "");
  const toggleMutation = useToggleOrganisationStatus();
  const setPasswordMutation = useSetOrganisationPassword();

  const counts = orgsQuery.data?.counts ?? {
    All: 0,
    Active: 0,
    Trial: 0,
    Expired: 0,
    Suspended: 0,
  };
  const items = React.useMemo(() => {
    const rawItems = orgsQuery.data?.data ?? [];
    if (dateFilter === "Registration date") return rawItems;
    const now = Date.now();
    const cutoffDays = dateFilter === "Last 7 days" ? 7 : dateFilter === "Last 30 days" ? 30 : 365;
    const cutoffMs = now - cutoffDays * 24 * 60 * 60 * 1000;
    return rawItems.filter((org) => new Date(org.created_at).getTime() >= cutoffMs);
  }, [orgsQuery.data?.data, dateFilter]);
  const totalRecords = orgsQuery.data?.total_records ?? 0;
  const totalPages = Math.max(1, orgsQuery.data?.total_pages ?? 1);

  const statusTabs: { id: StatusTab; label: string; count: number }[] = [
    { id: "All", label: "All Organisations", count: counts.All ?? 0 },
    { id: "Active", label: "Active", count: counts.Active ?? 0 },
    { id: "Trial", label: "Trial", count: counts.Trial ?? 0 },
    { id: "Expired", label: "Expired", count: counts.Expired ?? 0 },
    { id: "Suspended", label: "Suspended", count: counts.Suspended ?? 0 },
  ];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgName.trim() || !ownerName.trim() || !ownerPhone.trim() || ownerPassword.length < 8) {
      return;
    }
    const chosenPlan = activePlans.find((p) => p.id === selectedPlanId) ?? null;
    const paidAmt = chosenPlan && !isTrialPlan && recordPaymentNow ? Number(paymentAmount) || 0 : 0;
    const ref = paymentReference.trim() || `PAY-${Date.now().toString().slice(-6)}`;
    const billedCentres =
      chosenPlan?.pricing_model === "Per-Centre" ? Math.max(1, Number(purchasedCentres) || 1) : 1;

    const created = await createMutation.mutateAsync({
      name: orgName.trim(),
      owner_name: ownerName.trim(),
      owner_phone: ownerPhone.trim(),
      owner_email: ownerEmail.trim() || null,
      owner_password: ownerPassword,
      ...(chosenPlan
        ? {
            plan_id: chosenPlan.id,
            billing_cycle: billingCycle,
            is_trial: isTrialPlan,
            ...(chosenPlan.pricing_model === "Per-Centre"
              ? { purchased_centres: billedCentres }
              : {}),
            ...(paidAmt > 0 ? { payment_amount: paidAmt, payment_reference: ref } : {}),
          }
        : {}),
    });

    if (chosenPlan && paidAmt > 0) {
      setInvoiceSuccess({
        invoiceNumber: `INV-${ref}`,
        date: new Date().toISOString(),
        organisationName: created.name,
        organisationCode: created.code,
        ownerName: created.owner_name,
        ownerPhone: created.owner_phone,
        planName: chosenPlan.name,
        billingCycle,
        pricingModel: chosenPlan.pricing_model,
        centresCount: billedCentres,
        amount: paidAmt,
        reference: ref,
        status: "Verified",
      });
    }

    setOrgName("");
    setOwnerName("");
    setOwnerPhone("");
    setOwnerEmail("");
    setOwnerPassword("");
    setSelectedPlanId("");
    setPaymentAmount("");
    setPaymentReference("");
    setAddOpen(false);
  };

  const handleManageOrgSubSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subOrg) return;

    if (subOrg.subscription_id && subOrg.has_active_subscription) {
      const amt = Number(subPayAmount);
      const ref = subPayRef.trim() || `PAY-${Date.now().toString().slice(-6)}`;
      if (!amt || amt <= 0) return;
      await recordPaymentMutation.mutateAsync({
        id: subOrg.subscription_id,
        payload: { amount: amt, reference: ref },
      });
      setInvoiceSuccess({
        invoiceNumber: `INV-${ref}`,
        date: new Date().toISOString(),
        organisationName: subOrg.name,
        organisationCode: subOrg.code,
        ownerName: subOrg.owner_name,
        ownerPhone: subOrg.owner_phone,
        planName: subOrg.plan_name ?? "Subscription",
        billingCycle: subOrg.billing_cycle ?? "Monthly",
        pricingModel: subOrg.pricing_model,
        centresCount: subOrg.centres_used,
        amount: amt,
        reference: ref,
        status: "Verified",
      });
      setSubOrg(null);
      return;
    }

    const chosenPlan = activePlans.find((p) => p.id === subPlanId);
    if (!chosenPlan) return;

    const billedCentres =
      chosenPlan.pricing_model === "Per-Centre"
        ? Math.max(1, subOrg.centres_used, Number(subPurchasedCentres) || 1)
        : 1;

    const createdSub = await createSubMutation.mutateAsync({
      organisation_id: subOrg.id,
      plan_id: chosenPlan.id,
      billing_cycle: subCycle,
      duration_days: subIsTrial
        ? Math.max(1, chosenPlan.trial_days)
        : subCycle === "Yearly"
          ? 365
          : 30,
      is_trial: subIsTrial,
      ...(chosenPlan.pricing_model === "Per-Centre" ? { purchased_centres: billedCentres } : {}),
    });

    const amt = !subIsTrial ? Number(subPayAmount) || 0 : 0;
    const ref = subPayRef.trim() || `PAY-${Date.now().toString().slice(-6)}`;
    if (amt > 0) {
      await recordPaymentMutation.mutateAsync({
        id: createdSub.id,
        payload: { amount: amt, reference: ref },
      });
      setInvoiceSuccess({
        invoiceNumber: `INV-${ref}`,
        date: new Date().toISOString(),
        organisationName: subOrg.name,
        organisationCode: subOrg.code,
        ownerName: subOrg.owner_name,
        ownerPhone: subOrg.owner_phone,
        planName: chosenPlan.name,
        billingCycle: subCycle,
        pricingModel: chosenPlan.pricing_model,
        centresCount: billedCentres,
        amount: amt,
        reference: ref,
        status: "Verified",
      });
    }
    setSubOrg(null);
  };

  const handleExportOrganisations = () => {
    if (items.length === 0) {
      toast.info("No organisations to export.");
      return;
    }
    const headers = [
      "Code",
      "Organisation",
      "Owner",
      "Phone",
      "Plan",
      "Centres Used",
      "Centres Limit",
      "Status",
      "Created At",
    ];
    const rows = items.map((o) => [
      o.code,
      o.name,
      o.owner_name,
      o.owner_phone,
      o.plan_name ?? "None",
      o.centres_used,
      o.centres_limit,
      o.status,
      o.created_at,
    ]);
    const csv = [
      headers.join(","),
      ...rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `organisations-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Organisations exported.");
  };

  const handleEditOrgSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editOrg || !editName.trim() || !editOwnerName.trim() || !editOwnerPhone.trim()) return;
    await updateOrgMutation.mutateAsync({
      id: editOrg.id,
      payload: {
        name: editName.trim(),
        owner_name: editOwnerName.trim(),
        owner_phone: editOwnerPhone.trim(),
        owner_email: editOwnerEmail.trim() || null,
      },
    });
    setEditOrg(null);
  };

  const handleSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordOrg || newPassword.length < 8) return;
    await setPasswordMutation.mutateAsync({
      id: passwordOrg.id,
      payload: {
        password: newPassword,
        email: newEmail.trim() || null,
      },
    });
    setNewPassword("");
    setNewEmail("");
    setPasswordOrg(null);
  };

  return (
    <PermissionGuard
      requireSuperAdmin
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F4F6F6] p-4">
          <AccessDeniedCard />
        </div>
      }
    >
      <div className="min-h-screen w-full bg-[#F4F6F6] text-[#111827]">
        <div className="w-full space-y-5 px-4 py-5 sm:px-6 lg:px-8">
          <SuperAdminHeader activeTab="organisations" />

          {/* Header & Actions */}
          <div className="flex items-center justify-between gap-2">
            <h1 className="min-w-0 truncate text-lg font-bold tracking-tight text-[#111827] sm:text-2xl lg:text-[28px]">
              Organisations
            </h1>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
              <button
                type="button"
                onClick={handleExportOrganisations}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-2.5 text-[11px] font-medium whitespace-nowrap text-[#111827] transition-colors hover:bg-[#F9FAFB] sm:h-10 sm:gap-2 sm:px-4 sm:text-sm"
              >
                <Download className="h-3.5 w-3.5 shrink-0 text-[#374151] sm:h-4 sm:w-4" />
                <span>Export</span>
              </button>

              <button
                type="button"
                onClick={() => setAddOpen(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#104D45] px-3 text-[11px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#0B3B35] sm:h-10 sm:gap-2 sm:px-5 sm:text-sm"
              >
                <Plus className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                <span>Add Organisation</span>
              </button>
            </div>
          </div>

          {/* Status Summary Pills */}
          <div className="flex w-full max-w-full [scrollbar-width:none] items-center gap-1.5 overflow-x-auto pb-0.5 whitespace-nowrap [-ms-overflow-style:none] sm:grid sm:grid-cols-3 sm:gap-3 sm:overflow-visible sm:pb-0 lg:grid-cols-5 [&::-webkit-scrollbar]:hidden">
            {statusTabs.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id);
                    setStatusFilter("All Status");
                    setPage(1);
                  }}
                  className={
                    isSelected
                      ? "flex shrink-0 items-center justify-between gap-2 rounded-full bg-[#104D45] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors sm:px-5 sm:py-3 sm:text-sm"
                      : "flex shrink-0 items-center justify-between gap-2 rounded-full border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-semibold text-[#111827] shadow-xs transition-colors hover:bg-[#F9FAFB] sm:px-5 sm:py-3 sm:text-sm"
                  }
                >
                  <span className="truncate">{tab.label}</span>
                  <span
                    className={
                      isSelected
                        ? "rounded-full bg-white px-1.5 py-0.5 text-[11px] font-bold text-[#111827] sm:px-2.5 sm:text-xs"
                        : "rounded-full bg-[#F3F4F6] px-1.5 py-0.5 text-[11px] font-bold text-[#111827] sm:px-2.5 sm:text-xs"
                    }
                  >
                    {tab.count.toLocaleString("en-IN")}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & Filters Bar */}
          <div className="flex flex-col gap-2 rounded-2xl border border-[#E5E7EB]/80 bg-white p-2.5 shadow-xs sm:gap-3 sm:p-3.5 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280] sm:left-3.5 sm:h-4 sm:w-4"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search name, owner, phone or ID"
                aria-label="Search organisations"
                className="h-9 w-full rounded-full border border-[#E5E7EB] bg-[#F9FAFB] pr-3 pl-8 text-xs text-[#111827] placeholder:text-[#6B7280] focus:border-[#104D45] focus:bg-white focus:outline-none sm:h-10 sm:pr-4 sm:pl-10 sm:text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 text-xs font-medium text-[#111827] hover:bg-white sm:h-10 sm:flex-none sm:gap-2 sm:px-4 sm:text-sm"
                  >
                    <span className="truncate">{planFilter}</span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B7280] sm:h-4 sm:w-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {["All Plans", ...activePlans.map((p) => p.name)].map((plan) => (
                    <DropdownMenuItem
                      key={plan}
                      onClick={() => {
                        setPlanFilter(plan);
                        setPage(1);
                      }}
                    >
                      {plan}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-4 text-sm font-medium text-[#111827] hover:bg-white"
                  >
                    <span>{statusFilter}</span>
                    <ChevronDown className="h-4 w-4 text-[#6B7280]" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {["All Status", "Active", "Trial", "Expired", "Suspended"].map((status) => (
                    <DropdownMenuItem
                      key={status}
                      onClick={() => {
                        setStatusFilter(status);
                        setPage(1);
                      }}
                    >
                      {status}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-4 text-sm font-medium text-[#111827] hover:bg-white"
                  >
                    <Calendar className="h-4 w-4 text-[#4B5563]" />
                    <span>{dateFilter}</span>
                    <ChevronDown className="h-4 w-4 text-[#6B7280]" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {["Registration date", "Last 7 days", "Last 30 days", "This year"].map(
                    (range) => (
                      <DropdownMenuItem key={range} onClick={() => setDateFilter(range)}>
                        {range}
                      </DropdownMenuItem>
                    )
                  )}
                </DropdownMenuContent>
              </DropdownMenu>

              <button
                type="button"
                onClick={() => orgsQuery.refetch()}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[#104D45] py-1.5 pr-4 pl-1.5 text-sm font-medium text-white transition-colors hover:bg-[#0B3B35]"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#9AE643] text-[#104D45]">
                  <Filter className="h-3.5 w-3.5" />
                </span>
                <span>Filter</span>
              </button>
            </div>
          </div>

          {/* Organisations Table */}
          <div className="rounded-2xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs">
            {orgsQuery.isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="bg-[#F9FAFB] text-xs font-semibold text-[#374151]">
                      <th className="rounded-l-lg px-4 py-3.5">Organisation / ID</th>
                      <th className="px-4 py-3.5">Owner / Phone</th>
                      <th className="px-4 py-3.5">Plan</th>
                      <th className="px-4 py-3.5">Centres Used / Limit</th>
                      <th className="px-4 py-3.5">Registered</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="rounded-r-lg px-4 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F4F6]">
                    {items.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="px-4 py-10 text-center text-sm text-[#6B7280]">
                          No organisations found. Click &ldquo;Add Organisation&rdquo; to create
                          one.
                        </td>
                      </tr>
                    ) : (
                      items.map((org) => {
                        const pct =
                          org.centres_limit > 0
                            ? Math.min(
                                100,
                                Math.round((org.centres_used / org.centres_limit) * 100)
                              )
                            : 0;
                        return (
                          <tr key={org.id} className="transition-colors hover:bg-[#F9FAFB]">
                            <td className="px-4 py-3.5">
                              <div className="font-semibold text-[#111827]">{org.name}</div>
                              <div className="text-xs text-[#6B7280]">ID: {org.code}</div>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="font-medium text-[#111827]">{org.owner_name}</div>
                              <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#6B7280]">
                                <span>{org.owner_phone}</span>
                                {!org.has_login_account ? (
                                  <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-semibold text-[#92400E]">
                                    No login
                                  </span>
                                ) : null}
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-[#374151]">{org.plan_name || "—"}</td>
                            <td className="px-4 py-3.5">
                              <div className="font-semibold text-[#111827]">
                                {org.centres_used} / {org.centres_limit}
                              </div>
                              <div className="mt-1.5 h-2 w-28 overflow-hidden rounded-full bg-[#E5E7EB]">
                                <div
                                  className="h-full rounded-full bg-[#9AE643]"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-[#374151]">
                              {formatDate(org.created_at, "dd MMM yyyy")}
                            </td>
                            <td className="px-4 py-3.5">
                              <StatusPill status={org.status} />
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  aria-label={`View ${org.name}`}
                                  onClick={() => setViewOrg(org)}
                                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F4F6] text-[#374151] transition-colors hover:bg-[#E5E7EB]"
                                >
                                  <Eye className="h-4 w-4" />
                                </button>

                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <button
                                      type="button"
                                      aria-label={`More actions for ${org.name}`}
                                      className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F4F6] text-[#374151] transition-colors hover:bg-[#E5E7EB]"
                                    >
                                      <MoreHorizontal className="h-4 w-4" />
                                    </button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="w-52">
                                    <DropdownMenuItem onClick={() => setViewOrg(org)}>
                                      <Eye className="h-4 w-4" /> View organisation
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => {
                                        setEditName(org.name);
                                        setEditOwnerName(org.owner_name);
                                        setEditOwnerPhone(org.owner_phone);
                                        setEditOwnerEmail(org.owner_email ?? "");
                                        setEditOrg(org);
                                      }}
                                    >
                                      <Pencil className="h-4 w-4" /> Edit organisation
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => {
                                        setNewPassword("");
                                        setNewEmail(org.owner_email ?? "");
                                        setPasswordOrg(org);
                                      }}
                                    >
                                      <KeyRound className="h-4 w-4" />{" "}
                                      {org.has_login_account ? "Reset password" : "Set password"}
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => {
                                        const defaultPlan = activePlans[0];
                                        const model =
                                          org.subscription_id && org.has_active_subscription
                                            ? org.pricing_model
                                            : (defaultPlan?.pricing_model ?? "Flat");
                                        const defaultCycle: "Monthly" | "Yearly" =
                                          model === "Per-Centre" ? "Yearly" : "Monthly";
                                        setSubOrg(org);
                                        setSubPlanId(defaultPlan?.id ?? "");
                                        setSubCycle(defaultCycle);
                                        setSubIsTrial(false);
                                        const initialCentres = Math.max(
                                          1,
                                          org.purchased_centres ?? org.centres_used
                                        );
                                        setSubPurchasedCentres(String(initialCentres));
                                        const baseRate =
                                          defaultCycle === "Yearly"
                                            ? Number(
                                                org.yearly_price ??
                                                  defaultPlan?.yearly_price ??
                                                  Number(
                                                    org.monthly_price ??
                                                      defaultPlan?.monthly_price ??
                                                      99
                                                  ) * 12
                                              )
                                            : Number(
                                                org.monthly_price ??
                                                  defaultPlan?.monthly_price ??
                                                  99
                                              );
                                        const computed =
                                          model === "Per-Centre"
                                            ? baseRate * initialCentres
                                            : baseRate;
                                        setSubPayAmount(String(computed));
                                        setSubPayRef(`PAY-${Date.now().toString().slice(-6)}`);
                                      }}
                                    >
                                      <Layers className="h-4 w-4" /> Manage subscription &amp;
                                      payment
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        router.push(
                                          `/superadmin/centres?organisation=${encodeURIComponent(org.name)}`
                                        )
                                      }
                                    >
                                      <Building2 className="h-4 w-4" /> Centre allocation
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      onClick={() =>
                                        toggleMutation.mutate({ id: org.id, suspend: true })
                                      }
                                      className="text-destructive focus:text-destructive"
                                    >
                                      <AlertCircle className="h-4 w-4" /> Suspend account
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>

                                {org.status === "Suspended" ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      toggleMutation.mutate({ id: org.id, suspend: false })
                                    }
                                    className="rounded-full border border-[#D1D5DB] bg-white px-3 py-1 text-xs font-semibold text-[#104D45] transition-colors hover:bg-[#F9FAFB]"
                                  >
                                    Reactivate
                                  </button>
                                ) : null}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination Footer */}
            <div className="mt-5 flex flex-col items-center justify-between gap-3 pt-2 sm:flex-row">
              <div className="text-xs font-medium text-[#6B7280]">
                Showing {items.length} of {totalRecords.toLocaleString("en-IN")} organisations
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F9FAFB] disabled:opacity-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="flex h-9 min-w-[36px] items-center justify-center rounded-xl bg-[#104D45] px-3 text-xs font-semibold text-white">
                  {page}
                </span>
                <button
                  type="button"
                  aria-label="Next page"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F9FAFB] disabled:opacity-50"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add Organisation Modal */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[780px]">
          <DialogHeader>
            <DialogTitle>Add Organisation</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="space-y-3.5">
                <div className="space-y-1.5">
                  <label htmlFor="org_name" className="text-sm font-medium">
                    Organisation Name
                  </label>
                  <input
                    id="org_name"
                    required
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="Green Air PUC"
                    className="border-input h-10 w-full rounded-lg border px-3 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="owner_name" className="text-sm font-medium">
                    Owner Name
                  </label>
                  <input
                    id="owner_name"
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Ajay Menon"
                    className="border-input h-10 w-full rounded-lg border px-3 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="owner_phone" className="text-sm font-medium">
                    Owner Phone
                  </label>
                  <input
                    id="owner_phone"
                    required
                    value={ownerPhone}
                    onChange={(e) => setOwnerPhone(e.target.value)}
                    placeholder="9876543210"
                    className="border-input h-10 w-full rounded-lg border px-3 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="owner_email" className="text-sm font-medium">
                    Owner Email (optional)
                  </label>
                  <input
                    id="owner_email"
                    type="email"
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    placeholder="owner@example.com"
                    className="border-input h-10 w-full rounded-lg border px-3 text-sm"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="owner_password" className="text-sm font-medium">
                    Owner Password
                  </label>
                  <PasswordInput
                    id="owner_password"
                    required
                    minLength={8}
                    value={ownerPassword}
                    onChange={(e) => setOwnerPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="h-10"
                  />
                </div>
              </div>

              <div className="space-y-3 self-start rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-4">
                <div className="text-xs font-semibold tracking-wider text-[#4B5563] uppercase">
                  Subscription &amp; Payment (Optional)
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="org_plan" className="text-xs font-medium text-[#374151]">
                    Plan
                  </label>
                  <select
                    id="org_plan"
                    value={selectedPlanId}
                    onChange={(e) => {
                      const pid = e.target.value;
                      setSelectedPlanId(pid);
                      const p = activePlans.find((item) => item.id === pid);
                      if (p) {
                        const nextCycle: "Monthly" | "Yearly" =
                          p.pricing_model === "Per-Centre" ? "Yearly" : billingCycle;
                        setBillingCycle(nextCycle);
                        const unit =
                          nextCycle === "Yearly"
                            ? Number(p.yearly_price ?? Number(p.monthly_price ?? 0) * 12)
                            : Number(p.monthly_price ?? 0);
                        const count =
                          p.pricing_model === "Per-Centre"
                            ? Math.max(1, Number(purchasedCentres) || 1)
                            : 1;
                        setPaymentAmount(String(unit * count));
                        setPaymentReference(`PAY-${Date.now().toString().slice(-6)}`);
                      }
                    }}
                    className="border-input h-10 w-full rounded-lg border bg-white px-3 text-sm text-[#111827]"
                  >
                    <option value="">Assign later (no subscription yet)</option>
                    {activePlans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — ₹{Number(p.monthly_price ?? 0).toLocaleString("en-IN")}
                        {p.pricing_model === "Per-Centre" ? "/centre/mo" : "/mo"}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedPlanId ? (
                  <>
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium text-[#374151]">
                          Billing Cycle
                        </label>
                        <select
                          value={isTrialPlan ? "Trial" : billingCycle}
                          onChange={(e) => {
                            const val = e.target.value;
                            const p = activePlans.find((item) => item.id === selectedPlanId);
                            if (val === "Trial") {
                              setIsTrialPlan(true);
                            } else {
                              setIsTrialPlan(false);
                              const nextCycle = val as "Monthly" | "Yearly";
                              setBillingCycle(nextCycle);
                              if (p) {
                                const unit =
                                  nextCycle === "Yearly"
                                    ? Number(p.yearly_price ?? 0)
                                    : Number(p.monthly_price ?? 0);
                                const count =
                                  p.pricing_model === "Per-Centre"
                                    ? Math.max(1, Number(purchasedCentres) || 1)
                                    : 1;
                                setPaymentAmount(String(unit * count));
                              }
                            }
                          }}
                          className="border-input h-9 w-full rounded-lg border bg-white px-2.5 text-xs"
                        >
                          {activePlans.find((item) => item.id === selectedPlanId)?.pricing_model !==
                          "Per-Centre" ? (
                            <option value="Monthly">Monthly</option>
                          ) : null}
                          <option value="Yearly">Yearly (charged annually)</option>
                          <option value="Trial">Free Trial</option>
                        </select>
                      </div>
                      {!isTrialPlan ? (
                        <label className="flex cursor-pointer items-center gap-2 pt-5 text-xs font-medium text-[#111827]">
                          <input
                            type="checkbox"
                            checked={recordPaymentNow}
                            onChange={(e) => setRecordPaymentNow(e.target.checked)}
                            className="h-4 w-4 rounded"
                          />
                          <span>Record payment now</span>
                        </label>
                      ) : null}
                    </div>

                    {activePlans.find((item) => item.id === selectedPlanId)?.pricing_model ===
                    "Per-Centre" ? (
                      <div>
                        <label className="mb-1 block text-xs font-medium text-[#374151]">
                          Number of Centres (billed upfront)
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={purchasedCentres}
                          onChange={(e) => {
                            const val = e.target.value;
                            setPurchasedCentres(val);
                            const p = activePlans.find((item) => item.id === selectedPlanId);
                            if (p) {
                              const unit =
                                billingCycle === "Yearly"
                                  ? Number(p.yearly_price ?? 0)
                                  : Number(p.monthly_price ?? 0);
                              setPaymentAmount(String(unit * Math.max(1, Number(val) || 1)));
                            }
                          }}
                          className="border-input h-9 w-full rounded-lg border bg-white px-2.5 text-xs"
                        />
                      </div>
                    ) : null}

                    {!isTrialPlan && recordPaymentNow ? (
                      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block text-xs font-medium text-[#374151]">
                            Amount (₹)
                          </label>
                          <input
                            type="number"
                            min="0"
                            value={paymentAmount}
                            onChange={(e) => setPaymentAmount(e.target.value)}
                            className="border-input h-9 w-full rounded-lg border bg-white px-2.5 text-xs"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-medium text-[#374151]">
                            Reference
                          </label>
                          <input
                            type="text"
                            value={paymentReference}
                            onChange={(e) => setPaymentReference(e.target.value)}
                            placeholder="UPI / Ref #"
                            className="border-input h-9 w-full rounded-lg border bg-white px-2.5 text-xs"
                          />
                        </div>
                      </div>
                    ) : null}
                  </>
                ) : null}
              </div>
            </div>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="h-10 rounded-lg border px-4 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="h-10 rounded-lg bg-[#104D45] px-4 text-sm font-semibold text-white"
              >
                {createMutation.isPending ? "Saving..." : "Create Organisation"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Set / Reset Owner Password Modal */}
      <Dialog
        open={Boolean(passwordOrg)}
        onOpenChange={(open) => {
          if (!open) setPasswordOrg(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {passwordOrg?.has_login_account ? "Reset Owner Password" : "Set Owner Password"}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSetPassword} className="space-y-4">
            <div className="rounded-lg bg-[#F9FAFB] px-3 py-2 text-sm text-[#374151]">
              <div>
                <span className="font-medium text-[#111827]">{passwordOrg?.owner_name}</span> (
                {passwordOrg?.name})
              </div>
              <div className="text-xs text-[#6B7280]">Login phone: {passwordOrg?.owner_phone}</div>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="reset_owner_email" className="text-sm font-medium">
                Owner Email (optional)
              </label>
              <input
                id="reset_owner_email"
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="owner@example.com"
                className="border-input h-10 w-full rounded-lg border px-3 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="reset_owner_password" className="text-sm font-medium">
                New Password
              </label>
              <PasswordInput
                id="reset_owner_password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="h-10"
              />
            </div>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setPasswordOrg(null)}
                className="h-10 rounded-lg border px-4 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={setPasswordMutation.isPending}
                className="h-10 rounded-lg bg-[#104D45] px-4 text-sm font-semibold text-white"
              >
                {setPasswordMutation.isPending ? "Saving..." : "Save Password"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Manage Subscription & Payment Modal */}
      <Dialog
        open={Boolean(subOrg)}
        onOpenChange={(open) => {
          if (!open) setSubOrg(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[540px]">
          <DialogHeader>
            <DialogTitle>Manage Subscription &amp; Payment</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleManageOrgSubSubmit} className="space-y-4">
            <div className="rounded-xl bg-[#F9FAFB] p-3.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <div className="font-semibold text-[#111827]">{subOrg?.name}</div>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-[#374151] shadow-xs">
                  {subOrg?.has_active_subscription
                    ? subOrg.subscription_status
                    : (subOrg?.subscription_status ?? "No Active Plan")}
                </span>
              </div>
              <div className="mt-1 text-xs text-[#6B7280]">
                Centres: {subOrg?.centres_used ?? 0} / {subOrg?.centres_limit ?? 0}
              </div>

              {subOrg?.subscription_id && subOrg?.has_active_subscription ? (
                (() => {
                  const isYearly = subOrg.billing_cycle === "Yearly";
                  const unitRate = Number(
                    isYearly ? (subOrg.yearly_price ?? 0) : (subOrg.monthly_price ?? 0)
                  );
                  const multiplier =
                    subOrg.pricing_model === "Per-Centre"
                      ? Math.max(1, subOrg.purchased_centres ?? subOrg.centres_used)
                      : 1;
                  const computedTotal = unitRate * multiplier;
                  const baseExpiry = subOrg.expires_at ? new Date(subOrg.expires_at) : new Date();
                  const effectiveBase = baseExpiry.getTime() > Date.now() ? baseExpiry : new Date();
                  const nextRenewal = new Date(
                    effectiveBase.getTime() + (isYearly ? 365 : 30) * 24 * 60 * 60 * 1000
                  );

                  return (
                    <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-[#E5E7EB] pt-3 text-xs sm:grid-cols-2">
                      <div>
                        <div className="text-[#6B7280]">Current Plan</div>
                        <div className="font-semibold text-[#111827]">
                          {subOrg.plan_name ?? "—"} ({subOrg.billing_cycle ?? "Monthly"})
                        </div>
                      </div>
                      <div>
                        <div className="text-[#6B7280]">Pricing Model</div>
                        <div className="font-semibold text-[#111827]">
                          {subOrg.pricing_model === "Per-Centre"
                            ? `Per-Centre (₹${unitRate.toLocaleString("en-IN")} × ${multiplier} = ₹${computedTotal.toLocaleString("en-IN")})`
                            : `Flat Rate (₹${unitRate.toLocaleString("en-IN")})`}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#6B7280]">Current Expiry</div>
                        <div className="font-semibold text-[#111827]">
                          {subOrg.expires_at ? formatDate(subOrg.expires_at) : "—"}
                        </div>
                      </div>
                      <div>
                        <div className="text-[#6B7280]">Next Renewal (if renewed now)</div>
                        <div className="font-semibold text-[#104D45]">
                          {formatDate(nextRenewal.toISOString())}
                        </div>
                      </div>
                    </div>
                  );
                })()
              ) : (
                <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  This organisation does not have an active subscription. Select a plan below to
                  assign and activate access immediately.
                </div>
              )}
            </div>

            {!(subOrg?.subscription_id && subOrg?.has_active_subscription) ? (
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#374151]">Plan</label>
                    <select
                      required
                      value={subPlanId}
                      onChange={(e) => {
                        const pid = e.target.value;
                        setSubPlanId(pid);
                        const p = activePlans.find((item) => item.id === pid);
                        if (p && subOrg) {
                          const nextCycle: "Monthly" | "Yearly" =
                            p.pricing_model === "Per-Centre" ? "Yearly" : subCycle;
                          setSubCycle(nextCycle);
                          const base =
                            nextCycle === "Yearly"
                              ? Number(p.yearly_price ?? Number(p.monthly_price ?? 0) * 12)
                              : Number(p.monthly_price ?? 0);
                          const mult =
                            p.pricing_model === "Per-Centre"
                              ? Math.max(1, subOrg.centres_used, Number(subPurchasedCentres) || 1)
                              : 1;
                          setSubPayAmount(String(base * mult));
                        }
                      }}
                      className="border-input h-10 w-full rounded-lg border bg-white px-3 text-sm text-[#111827]"
                    >
                      <option value="">Select plan</option>
                      {activePlans.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} (₹{Number(p.monthly_price ?? 0).toLocaleString("en-IN")}
                          {p.pricing_model === "Per-Centre" ? "/centre" : ""})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#374151]">Cycle</label>
                    <select
                      value={subIsTrial ? "Trial" : subCycle}
                      onChange={(e) => {
                        const v = e.target.value;
                        if (v === "Trial") {
                          setSubIsTrial(true);
                        } else {
                          setSubIsTrial(false);
                          const nextCycle = v as "Monthly" | "Yearly";
                          setSubCycle(nextCycle);
                          const p = activePlans.find((item) => item.id === subPlanId);
                          if (p && subOrg) {
                            const base =
                              nextCycle === "Yearly"
                                ? Number(p.yearly_price ?? 0)
                                : Number(p.monthly_price ?? 0);
                            const mult =
                              p.pricing_model === "Per-Centre"
                                ? Math.max(1, subOrg.centres_used, Number(subPurchasedCentres) || 1)
                                : 1;
                            setSubPayAmount(String(base * mult));
                          }
                        }
                      }}
                      className="border-input h-10 w-full rounded-lg border bg-white px-3 text-sm text-[#111827]"
                    >
                      {activePlans.find((item) => item.id === subPlanId)?.pricing_model !==
                      "Per-Centre" ? (
                        <option value="Monthly">Monthly</option>
                      ) : null}
                      <option value="Yearly">Yearly (charged annually)</option>
                      <option value="Trial">Free Trial</option>
                    </select>
                  </div>
                </div>

                {activePlans.find((item) => item.id === subPlanId)?.pricing_model ===
                "Per-Centre" ? (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#374151]">
                      Number of Centres (billed upfront)
                    </label>
                    <input
                      type="number"
                      min={Math.max(1, subOrg?.centres_used ?? 1)}
                      value={subPurchasedCentres}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSubPurchasedCentres(val);
                        const p = activePlans.find((item) => item.id === subPlanId);
                        if (p && subOrg) {
                          const base =
                            subCycle === "Yearly"
                              ? Number(p.yearly_price ?? 0)
                              : Number(p.monthly_price ?? 0);
                          const mult = Math.max(1, subOrg.centres_used, Number(val) || 1);
                          setSubPayAmount(String(base * mult));
                        }
                      }}
                      className="border-input h-10 w-full rounded-lg border px-3 text-sm"
                    />
                  </div>
                ) : null}
              </div>
            ) : null}

            {!subIsTrial ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#374151]">
                    Payment Amount (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={subPayAmount}
                    onChange={(e) => setSubPayAmount(e.target.value)}
                    className="border-input h-10 w-full rounded-lg border px-3 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#374151]">
                    Payment Reference
                  </label>
                  <input
                    type="text"
                    value={subPayRef}
                    onChange={(e) => setSubPayRef(e.target.value)}
                    placeholder="UPI / Ref #"
                    className="border-input h-10 w-full rounded-lg border px-3 text-sm"
                  />
                </div>
              </div>
            ) : null}

            {subOrg?.subscription_id && subDetailQuery.data?.history?.length ? (
              <div className="rounded-xl border border-[#E5E7EB] p-3">
                <div className="mb-2 text-xs font-semibold tracking-wider text-[#6B7280] uppercase">
                  Recent Audit Events
                </div>
                <div className="max-h-28 space-y-1.5 overflow-y-auto text-xs">
                  {subDetailQuery.data.history.slice(0, 5).map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-center justify-between gap-2 text-[#374151]"
                    >
                      <span>
                        <span className="font-medium text-[#111827]">{ev.event}</span>
                        {ev.amount ? ` · ₹${Number(ev.amount).toLocaleString("en-IN")}` : ""}
                        {ev.reference ? ` (${ev.reference})` : ""}
                      </span>
                      <span className="shrink-0 text-[#6B7280]">{formatDate(ev.created_at)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <DialogFooter className="gap-2">
              <button
                type="button"
                onClick={() => setSubOrg(null)}
                className="h-10 rounded-lg border px-4 text-sm font-medium"
              >
                Cancel
              </button>
              {subOrg?.subscription_id && subOrg?.has_active_subscription ? (
                <button
                  type="button"
                  disabled={renewSubMutation.isPending}
                  onClick={async () => {
                    if (!subOrg.subscription_id) return;
                    await renewSubMutation.mutateAsync(subOrg.subscription_id);
                    setSubOrg(null);
                  }}
                  className="h-10 rounded-lg border border-[#104D45] px-4 text-sm font-semibold text-[#104D45] hover:bg-[#E5F9D4]/40"
                >
                  {renewSubMutation.isPending ? "Renewing..." : "Renew Now"}
                </button>
              ) : null}
              <button
                type="submit"
                disabled={createSubMutation.isPending || recordPaymentMutation.isPending}
                className="h-10 rounded-lg bg-[#104D45] px-4 text-sm font-semibold text-white"
              >
                {subOrg?.subscription_id && subOrg?.has_active_subscription
                  ? "Record Payment"
                  : "Assign & Activate"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Organisation Modal */}
      <Dialog
        open={Boolean(viewOrg)}
        onOpenChange={(open) => {
          if (!open) setViewOrg(null);
        }}
      >
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>{viewOrg?.name}</DialogTitle>
          </DialogHeader>
          {viewOrg ? (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-1 gap-3 rounded-xl bg-[#F9FAFB] p-4 sm:grid-cols-2">
                <div>
                  <div className="text-xs text-[#6B7280]">Code</div>
                  <div className="font-semibold text-[#111827]">{viewOrg.code}</div>
                </div>
                <div>
                  <div className="text-xs text-[#6B7280]">Status</div>
                  <div className="mt-0.5">
                    <StatusPill status={viewOrg.status} />
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#6B7280]">Owner</div>
                  <div className="font-semibold text-[#111827]">{viewOrg.owner_name}</div>
                </div>
                <div>
                  <div className="text-xs text-[#6B7280]">Login Phone</div>
                  <div className="font-semibold text-[#111827]">{viewOrg.owner_phone}</div>
                </div>
                <div>
                  <div className="text-xs text-[#6B7280]">Owner Email</div>
                  <div className="font-semibold text-[#111827]">
                    {viewOrg.owner_email ?? "Not provided"}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#6B7280]">Plan</div>
                  <div className="font-semibold text-[#111827]">
                    {viewOrg.plan_name ?? "No Plan Assigned"}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#6B7280]">Centres</div>
                  <div className="font-semibold text-[#111827]">
                    {viewOrg.centres_used} / {viewOrg.centres_limit}
                  </div>
                </div>
              </div>
              <DialogFooter>
                <button
                  type="button"
                  onClick={() => {
                    const target = viewOrg;
                    setViewOrg(null);
                    const defaultPlan = activePlans[0];
                    const model =
                      target.subscription_id && target.has_active_subscription
                        ? target.pricing_model
                        : (defaultPlan?.pricing_model ?? "Flat");
                    const defaultCycle: "Monthly" | "Yearly" =
                      model === "Per-Centre" ? "Yearly" : "Monthly";
                    setSubOrg(target);
                    setSubPlanId(defaultPlan?.id ?? "");
                    setSubCycle(defaultCycle);
                    setSubIsTrial(false);
                    const initialCentres = Math.max(
                      1,
                      target.purchased_centres ?? target.centres_used
                    );
                    setSubPurchasedCentres(String(initialCentres));
                    const baseRate =
                      defaultCycle === "Yearly"
                        ? Number(
                            target.yearly_price ??
                              defaultPlan?.yearly_price ??
                              Number(target.monthly_price ?? defaultPlan?.monthly_price ?? 99) * 12
                          )
                        : Number(target.monthly_price ?? defaultPlan?.monthly_price ?? 99);
                    const computed = model === "Per-Centre" ? baseRate * initialCentres : baseRate;
                    setSubPayAmount(String(computed));
                    setSubPayRef(`PAY-${Date.now().toString().slice(-6)}`);
                  }}
                  className="h-10 rounded-lg border px-4 text-sm font-medium"
                >
                  Manage Subscription
                </button>
                <button
                  type="button"
                  onClick={() =>
                    router.push(
                      `/superadmin/centres?organisation=${encodeURIComponent(viewOrg.name)}`
                    )
                  }
                  className="h-10 rounded-lg bg-[#104D45] px-4 text-sm font-semibold text-white"
                >
                  View Centres
                </button>
              </DialogFooter>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Edit Organisation Modal */}
      <Dialog
        open={Boolean(editOrg)}
        onOpenChange={(open) => {
          if (!open) setEditOrg(null);
        }}
      >
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Edit Organisation</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleEditOrgSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="edit_org_name" className="text-sm font-medium">
                Organisation Name
              </label>
              <input
                id="edit_org_name"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className="border-input h-10 w-full rounded-lg border px-3 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="edit_owner_name" className="text-sm font-medium">
                Owner Name
              </label>
              <input
                id="edit_owner_name"
                required
                value={editOwnerName}
                onChange={(e) => setEditOwnerName(e.target.value)}
                className="border-input h-10 w-full rounded-lg border px-3 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="edit_owner_phone" className="text-sm font-medium">
                Owner Phone (Login)
              </label>
              <input
                id="edit_owner_phone"
                required
                value={editOwnerPhone}
                onChange={(e) => setEditOwnerPhone(e.target.value)}
                className="border-input h-10 w-full rounded-lg border px-3 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="edit_owner_email" className="text-sm font-medium">
                Owner Email
              </label>
              <input
                id="edit_owner_email"
                type="email"
                value={editOwnerEmail}
                onChange={(e) => setEditOwnerEmail(e.target.value)}
                placeholder="owner@example.com"
                className="border-input h-10 w-full rounded-lg border px-3 text-sm"
              />
            </div>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setEditOrg(null)}
                className="h-10 rounded-lg border px-4 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={updateOrgMutation.isPending}
                className="h-10 rounded-lg bg-[#104D45] px-4 text-sm font-semibold text-white"
              >
                {updateOrgMutation.isPending ? "Saving..." : "Save Changes"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Instant Download Invoice Dialog */}
      <Dialog
        open={Boolean(invoiceSuccess)}
        onOpenChange={(open) => {
          if (!open) setInvoiceSuccess(null);
        }}
      >
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Subscription &amp; Payment Verified</DialogTitle>
          </DialogHeader>
          {invoiceSuccess ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#C6EFA4] bg-[#E5F9D4]/50 p-4 text-sm text-[#166534]">
                <div className="font-bold">
                  {invoiceSuccess.organisationName} — ₹
                  {invoiceSuccess.amount.toLocaleString("en-IN")} Paid
                </div>
                <div className="mt-0.5 text-xs">
                  Plan: {invoiceSuccess.planName} ({invoiceSuccess.billingCycle}) • Ref:{" "}
                  {invoiceSuccess.reference}
                </div>
              </div>
              <DialogFooter>
                <button
                  type="button"
                  onClick={() => setInvoiceSuccess(null)}
                  className="h-10 rounded-lg border px-4 text-sm font-medium"
                >
                  Done
                </button>
                <button
                  type="button"
                  onClick={() => downloadSubscriptionInvoice(invoiceSuccess)}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#104D45] px-4 text-sm font-semibold text-white"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Invoice</span>
                </button>
              </DialogFooter>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </PermissionGuard>
  );
}
