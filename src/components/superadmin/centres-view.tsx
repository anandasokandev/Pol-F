"use client";

import {
  Ban,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Eye,
  Filter,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { AccessDeniedCard } from "@/components/shared/access-denied-card";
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
  useCentres,
  useCreateCentre,
  useOrganisations,
  useToggleCentreAccess,
  useUpdateCentre,
} from "@/features/superadmin/hooks/use-superadmin";
import type { CentreStatus } from "@/features/superadmin/types/superadmin.types";
import { formatDate, formatDateTime } from "@/lib/utils";

type StatusTab = "All" | CentreStatus;

export function CentreStatusPill({ status }: { status: CentreStatus | string }) {
  if (status === "Active") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
        Active
      </span>
    );
  }
  if (status === "Inactive") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F4F6] px-3 py-1 text-xs font-semibold text-[#374151]">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        Inactive
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEE2E2] px-3 py-1 text-xs font-semibold text-[#991B1B]">
      <Ban className="h-3.5 w-3.5" aria-hidden="true" />
      {status}
    </span>
  );
}

export function CentresView() {
  const searchParams = useSearchParams();
  const initialOrgParam = searchParams.get("organisation");
  const [activeTab, setActiveTab] = React.useState<StatusTab>("All");
  const [search, setSearch] = React.useState("");
  const [orgFilter, setOrgFilter] = React.useState(initialOrgParam || "All Organisations");

  React.useEffect(() => {
    if (initialOrgParam) {
      setOrgFilter(initialOrgParam);
      setPage(1);
    }
  }, [initialOrgParam]);
  const [districtFilter, setDistrictFilter] = React.useState("All Districts");
  const [statusFilter, setStatusFilter] = React.useState("All Status");
  const [page, setPage] = React.useState(1);

  const [addOpen, setAddOpen] = React.useState(false);
  const [centreName, setCentreName] = React.useState("");
  const [orgId, setOrgId] = React.useState("");
  const [district, setDistrict] = React.useState("");
  const [address, setAddress] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [insuranceEnabled, setInsuranceEnabled] = React.useState(false);

  const effectiveStatus =
    statusFilter !== "All Status" ? statusFilter : activeTab !== "All" ? activeTab : undefined;

  const centresQuery = useCentres({
    page,
    page_size: 10,
    search: search.trim() || undefined,
    status: effectiveStatus,
    organisation: orgFilter !== "All Organisations" ? orgFilter : undefined,
    district: districtFilter !== "All Districts" ? districtFilter : undefined,
  });

  const orgsQuery = useOrganisations({ page: 1, page_size: 100 });
  const createMutation = useCreateCentre();
  const updateCentreMutation = useUpdateCentre();
  const toggleMutation = useToggleCentreAccess();

  const selectedAddOrg = React.useMemo(
    () => (orgsQuery.data?.data ?? []).find((o) => o.id === orgId) ?? null,
    [orgsQuery.data?.data, orgId]
  );
  const orgMissingSub = Boolean(selectedAddOrg && !selectedAddOrg.has_active_subscription);
  const orgLimitReached = Boolean(
    selectedAddOrg &&
    selectedAddOrg.has_active_subscription &&
    selectedAddOrg.centres_limit > 0 &&
    selectedAddOrg.centres_used >= selectedAddOrg.centres_limit
  );
  const blockCentreCreate = orgMissingSub || orgLimitReached;

  const counts = centresQuery.data?.counts ?? {
    All: 0,
    Active: 0,
    Inactive: 0,
    Restricted: 0,
  };
  const items = centresQuery.data?.data ?? [];
  const totalRecords = centresQuery.data?.total_records ?? 0;
  const totalPages = Math.max(1, centresQuery.data?.total_pages ?? 1);

  const orgOptions = ["All Organisations", ...(orgsQuery.data?.data.map((o) => o.name) ?? [])];
  const districtOptions = [
    "All Districts",
    ...Array.from(new Set(items.map((c) => c.district).filter(Boolean))),
  ];

  const statusTabs: { id: StatusTab; label: string; count: number }[] = [
    { id: "All", label: "All Centres", count: counts.All ?? 0 },
    { id: "Active", label: "Active", count: counts.Active ?? 0 },
    { id: "Inactive", label: "Inactive", count: counts.Inactive ?? 0 },
    { id: "Restricted", label: "Restricted", count: counts.Restricted ?? 0 },
  ];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!centreName.trim() || !orgId || !district.trim() || !address.trim() || !phone.trim()) {
      return;
    }
    await createMutation.mutateAsync({
      name: centreName.trim(),
      organisation_id: orgId,
      district: district.trim(),
      address: address.trim(),
      phone: phone.trim(),
      insurance_enabled: insuranceEnabled,
    });
    setCentreName("");
    setOrgId("");
    setDistrict("");
    setAddress("");
    setPhone("");
    setInsuranceEnabled(false);
    setAddOpen(false);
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
          <SuperAdminHeader activeTab="centres" />

          {/* Header & Actions */}
          <div className="flex items-center justify-between gap-2">
            <h1 className="text-xl font-bold tracking-tight text-[#111827] sm:text-2xl lg:text-[28px]">
              Centres
            </h1>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
              <button
                type="button"
                onClick={() => toast.info("Exporting centres...")}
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
                <span>Add Centre</span>
              </button>
            </div>
          </div>

          {/* Status Summary Pills */}
          <div className="flex w-full max-w-full [scrollbar-width:none] items-center gap-1.5 overflow-x-auto pb-0.5 whitespace-nowrap [-ms-overflow-style:none] sm:grid sm:grid-cols-2 sm:gap-3 sm:overflow-visible sm:pb-0 lg:grid-cols-4 [&::-webkit-scrollbar]:hidden">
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
                placeholder="Search centre name, code or location"
                aria-label="Search centres"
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
                    <span className="truncate">{orgFilter}</span>
                    <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B7280] sm:h-4 sm:w-4" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {orgOptions.map((org) => (
                    <DropdownMenuItem
                      key={org}
                      onClick={() => {
                        setOrgFilter(org);
                        setPage(1);
                      }}
                    >
                      {org}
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
                    <span>{districtFilter}</span>
                    <ChevronDown className="h-4 w-4 text-[#6B7280]" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {districtOptions.map((d) => (
                    <DropdownMenuItem
                      key={d}
                      onClick={() => {
                        setDistrictFilter(d);
                        setPage(1);
                      }}
                    >
                      {d}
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
                  {["All Status", "Active", "Inactive", "Restricted"].map((status) => (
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

              <button
                type="button"
                onClick={() => centresQuery.refetch()}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[#104D45] py-1.5 pr-4 pl-1.5 text-sm font-medium text-white transition-colors hover:bg-[#0B3B35]"
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#9AE643] text-[#104D45]">
                  <Filter className="h-3.5 w-3.5" />
                </span>
                <span>Filter</span>
              </button>
            </div>
          </div>

          {/* Centres Table */}
          <div className="rounded-2xl border border-[#E5E7EB]/80 bg-white p-5 shadow-xs">
            {centresQuery.isLoading ? (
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
                      <th className="rounded-l-lg px-4 py-3.5">Centre / Code</th>
                      <th className="px-4 py-3.5">Organisation</th>
                      <th className="px-4 py-3.5">District</th>
                      <th className="px-4 py-3.5">Staff</th>
                      <th className="px-4 py-3.5">Registered</th>
                      <th className="px-4 py-3.5">Last Active</th>
                      <th className="px-4 py-3.5">Insurance</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="rounded-r-lg px-4 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F4F6]">
                    {items.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-4 py-10 text-center text-sm text-[#6B7280]">
                          No centres found. Click &ldquo;Add Centre&rdquo; to register one.
                        </td>
                      </tr>
                    ) : (
                      items.map((centre) => (
                        <tr key={centre.id} className="transition-colors hover:bg-[#F9FAFB]">
                          <td className="px-4 py-3.5">
                            <Link
                              href={`/superadmin/centres/${centre.code}`}
                              className="font-semibold text-[#111827] hover:text-[#104D45] hover:underline"
                            >
                              {centre.name}
                            </Link>
                            <div className="text-xs text-[#6B7280]">Code: {centre.code}</div>
                          </td>
                          <td className="px-4 py-3.5 text-[#374151]">{centre.organisation_name}</td>
                          <td className="px-4 py-3.5 text-[#374151]">{centre.district}</td>
                          <td className="px-4 py-3.5 text-[#374151]">{centre.staff_count}</td>
                          <td className="px-4 py-3.5 text-[#374151]">
                            {formatDate(centre.created_at, "dd MMM yyyy")}
                          </td>
                          <td className="px-4 py-3.5 text-[#374151]">
                            {formatDateTime(centre.last_active_at)}
                          </td>
                          <td className="px-4 py-3.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                centre.insurance_enabled
                                  ? "bg-[#E5F9D4] text-[#166534]"
                                  : "bg-[#F3F4F6] text-[#6B7280]"
                              }`}
                            >
                              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                              {centre.insurance_enabled ? "Enabled" : "Disabled"}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <CentreStatusPill status={centre.status} />
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="flex items-center justify-end gap-2">
                              <Link
                                href={`/superadmin/centres/${centre.code}`}
                                aria-label={`View ${centre.name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F4F6] text-[#374151] transition-colors hover:bg-[#E5E7EB]"
                              >
                                <Eye className="h-4 w-4" />
                              </Link>

                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <button
                                    type="button"
                                    aria-label={`More actions for ${centre.name}`}
                                    className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F3F4F6] text-[#374151] transition-colors hover:bg-[#E5E7EB]"
                                  >
                                    <MoreHorizontal className="h-4 w-4" />
                                  </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-52">
                                  <DropdownMenuItem asChild>
                                    <Link href={`/superadmin/centres/${centre.code}`}>
                                      <Eye className="h-4 w-4" /> View details
                                    </Link>
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => toast.info(`Edit ${centre.name}`)}
                                  >
                                    <Pencil className="h-4 w-4" /> Edit centre
                                  </DropdownMenuItem>
                                  <DropdownMenuItem asChild>
                                    <Link href={`/superadmin/centres/${centre.code}#staff`}>
                                      <Users className="h-4 w-4" /> View assigned staff
                                    </Link>
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() =>
                                      updateCentreMutation.mutate({
                                        id: centre.id,
                                        payload: { insurance_enabled: !centre.insurance_enabled },
                                      })
                                    }
                                  >
                                    <ShieldCheck className="h-4 w-4" />
                                    {centre.insurance_enabled
                                      ? "Disable Insurance"
                                      : "Enable Insurance"}
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() =>
                                      toggleMutation.mutate({ code: centre.code, restrict: true })
                                    }
                                    className="text-destructive focus:text-destructive"
                                  >
                                    <Ban className="h-4 w-4" /> Restrict access
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>

                              {centre.status === "Restricted" ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    toggleMutation.mutate({ code: centre.code, restrict: false })
                                  }
                                  className="rounded-full border border-[#D1D5DB] bg-white px-3 py-1 text-xs font-semibold text-[#104D45] transition-colors hover:bg-[#F9FAFB]"
                                >
                                  Restore
                                </button>
                              ) : null}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination Footer */}
            <div className="mt-5 flex flex-col items-center justify-between gap-3 pt-2 sm:flex-row">
              <div className="text-xs font-medium text-[#6B7280]">
                Showing {items.length} of {totalRecords.toLocaleString("en-IN")} centres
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

      {/* Add Centre Modal */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Centre</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="centre_org" className="text-sm font-medium">
                Organisation
              </label>
              <select
                id="centre_org"
                required
                value={orgId}
                onChange={(e) => setOrgId(e.target.value)}
                className="border-input bg-background h-10 w-full rounded-lg border px-3 text-sm"
              >
                <option value="">Select organisation</option>
                {(orgsQuery.data?.data ?? []).map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.name}{" "}
                    {o.has_active_subscription
                      ? `(${o.plan_name ?? "Active"})`
                      : "(No Active Plan)"}
                  </option>
                ))}
              </select>
              {orgMissingSub ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                  <strong>No active subscription:</strong> This organisation cannot add centres
                  until a subscription is assigned or renewed.{" "}
                  <Link href="/superadmin/organisations" className="font-semibold underline">
                    Manage in Organisations
                  </Link>
                </div>
              ) : null}
              {orgLimitReached ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  <strong>Centre limit reached:</strong> {selectedAddOrg?.centres_used} /{" "}
                  {selectedAddOrg?.centres_limit} centres used on {selectedAddOrg?.plan_name}.
                </div>
              ) : null}
            </div>
            <div className="space-y-1.5">
              <label htmlFor="centre_name" className="text-sm font-medium">
                Centre Name
              </label>
              <input
                id="centre_name"
                required
                value={centreName}
                onChange={(e) => setCentreName(e.target.value)}
                placeholder="Thodupuzha PUC"
                className="border-input h-10 w-full rounded-lg border px-3 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="centre_district" className="text-sm font-medium">
                District
              </label>
              <input
                id="centre_district"
                required
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="Idukki"
                className="border-input h-10 w-full rounded-lg border px-3 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="centre_address" className="text-sm font-medium">
                Address
              </label>
              <input
                id="centre_address"
                required
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Thodupuzha, Idukki, Kerala"
                className="border-input h-10 w-full rounded-lg border px-3 text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="centre_phone" className="text-sm font-medium">
                Phone
              </label>
              <input
                id="centre_phone"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                className="border-input h-10 w-full rounded-lg border px-3 text-sm"
              />
            </div>
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-[#111827]">
              <input
                type="checkbox"
                checked={insuranceEnabled}
                onChange={(e) => setInsuranceEnabled(e.target.checked)}
                className="h-4 w-4 rounded"
              />
              <span>Enable Insurance module for this centre</span>
            </label>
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
                disabled={createMutation.isPending || blockCentreCreate}
                className="h-10 rounded-lg bg-[#104D45] px-4 text-sm font-semibold text-white disabled:opacity-50"
              >
                {createMutation.isPending ? "Saving..." : "Create Centre"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </PermissionGuard>
  );
}
