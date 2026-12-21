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
  useOrganisations,
  useSetOrganisationPassword,
  useToggleOrganisationStatus,
} from "@/features/superadmin/hooks/use-superadmin";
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

  const createMutation = useCreateOrganisation();
  const toggleMutation = useToggleOrganisationStatus();
  const setPasswordMutation = useSetOrganisationPassword();

  const counts = orgsQuery.data?.counts ?? {
    All: 0,
    Active: 0,
    Trial: 0,
    Expired: 0,
    Suspended: 0,
  };
  const items = orgsQuery.data?.data ?? [];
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
    await createMutation.mutateAsync({
      name: orgName.trim(),
      owner_name: ownerName.trim(),
      owner_phone: ownerPhone.trim(),
      owner_email: ownerEmail.trim() || null,
      owner_password: ownerPassword,
    });
    setOrgName("");
    setOwnerName("");
    setOwnerPhone("");
    setOwnerEmail("");
    setOwnerPassword("");
    setAddOpen(false);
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
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <h1 className="text-2xl font-bold tracking-tight text-[#111827] sm:text-[28px]">
              Organisations
            </h1>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => toast.info("Exporting organisations...")}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#111827] transition-colors hover:bg-[#F9FAFB]"
              >
                <Download className="h-4 w-4 text-[#374151]" />
                <span>Export</span>
              </button>

              <button
                type="button"
                onClick={() => setAddOpen(true)}
                className="inline-flex h-10 items-center gap-2 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0B3B35]"
              >
                <Plus className="h-4 w-4" />
                <span>Add Organisation</span>
              </button>
            </div>
          </div>

          {/* Status Summary Pills */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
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
                      ? "flex items-center justify-between rounded-full bg-[#104D45] px-5 py-3 text-sm font-semibold text-white shadow-xs transition-colors"
                      : "flex items-center justify-between rounded-full border border-[#E5E7EB] bg-white px-5 py-3 text-sm font-semibold text-[#111827] shadow-xs transition-colors hover:bg-[#F9FAFB]"
                  }
                >
                  <span className="truncate">{tab.label}</span>
                  <span
                    className={
                      isSelected
                        ? "rounded-full bg-white px-2.5 py-0.5 text-xs font-bold text-[#111827]"
                        : "rounded-full bg-[#F3F4F6] px-2.5 py-0.5 text-xs font-bold text-[#111827]"
                    }
                  >
                    {tab.count.toLocaleString("en-IN")}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & Filters Bar */}
          <div className="flex flex-col gap-3 rounded-2xl border border-[#E5E7EB]/80 bg-white p-3.5 shadow-xs lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6B7280]"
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
                className="h-10 w-full rounded-full border border-[#E5E7EB] bg-[#F9FAFB] pr-4 pl-10 text-sm text-[#111827] placeholder:text-[#6B7280] focus:border-[#104D45] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-[#F9FAFB] px-4 text-sm font-medium text-[#111827] hover:bg-white"
                  >
                    <span>{planFilter}</span>
                    <ChevronDown className="h-4 w-4 text-[#6B7280]" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {["All Plans", "Starter", "Professional", "Enterprise"].map((plan) => (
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
                                  onClick={() => toast.info(`${org.name} (${org.code})`)}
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
                                    <DropdownMenuItem
                                      onClick={() => toast.info(`${org.name} (${org.code})`)}
                                    >
                                      <Eye className="h-4 w-4" /> View organisation
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => toast.info(`Edit ${org.name}`)}
                                    >
                                      <Pencil className="h-4 w-4" /> Edit organisation
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => {
                                        setNewPassword("");
                                        setNewEmail("");
                                        setPasswordOrg(org);
                                      }}
                                    >
                                      <KeyRound className="h-4 w-4" />{" "}
                                      {org.has_login_account ? "Reset password" : "Set password"}
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        toast.info(`Manage subscription for ${org.name}`)
                                      }
                                    >
                                      <Layers className="h-4 w-4" /> Manage subscription
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        toast.info(`Centre allocation for ${org.name}`)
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Organisation</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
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
    </PermissionGuard>
  );
}
