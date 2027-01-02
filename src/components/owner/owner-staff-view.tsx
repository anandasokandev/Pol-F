"use client";

import {
  Building2,
  ChevronDown,
  Filter,
  History,
  Mail,
  MoreHorizontal,
  Pencil,
  Plus,
  Power,
  Search,
  Shield,
} from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

import { OwnerHeader } from "@/components/owner/owner-header";
import { AccessDeniedCard } from "@/components/shared/access-denied-card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
  useCreateOwnerStaff,
  useOwnerStaff,
  useUpdateOwnerStaff,
  useUpdateOwnerStaffStatus,
} from "@/features/owner/hooks/use-owner";
import type { OwnerStaffMember } from "@/features/owner/types/owner.types";
import { formatDate } from "@/lib/utils";

type StaffStatusTab = "ALL" | "Active" | "Invited" | "Inactive";
type StaffRoleFilter = "ALL" | "Owner" | "Manager" | "Operator";

const AVATAR_COLORS = [
  "bg-[#DCFCE7] text-[#166534]",
  "bg-[#E0F2FE] text-[#075985]",
  "bg-[#FEF3C7] text-[#92400E]",
  "bg-[#EDE9FE] text-[#5B21B6]",
  "bg-[#FCE7F3] text-[#9D174D]",
];

function getAvatarTone(name: string): string {
  const code = name.charCodeAt(0) || 0;
  return AVATAR_COLORS[code % AVATAR_COLORS.length] ?? "bg-[#DCFCE7] text-[#166534]";
}

function getInitials(name: string): string {
  return (
    name
      .split(" ")
      .filter(Boolean)
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "ST"
  );
}

function RoleBadge({ role }: { role: string }) {
  if (role === "Owner") {
    return (
      <span className="inline-flex items-center rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
        Owner
      </span>
    );
  }
  if (role === "Manager") {
    return (
      <span className="inline-flex items-center rounded-full bg-[#D1FAE5] px-3 py-1 text-xs font-semibold text-[#065F46]">
        Manager
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-[#F3F4F6] px-3 py-1 text-xs font-semibold text-[#374151]">
      {role}
    </span>
  );
}

function StaffStatusBadge({ status }: { status: string }) {
  if (status === "Active") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
        <span className="h-2 w-2 rounded-full bg-[#22C55E]" aria-hidden="true" />
        Active
      </span>
    );
  }
  if (status === "Invited") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FEF3C7] px-3 py-1 text-xs font-semibold text-[#92400E]">
        <span className="h-2 w-2 rounded-full bg-[#D97706]" aria-hidden="true" />
        Invited
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F4F6] px-3 py-1 text-xs font-semibold text-[#4B5563]">
      <span className="h-2 w-2 rounded-full bg-[#9CA3AF]" aria-hidden="true" />
      {status}
    </span>
  );
}

export function OwnerStaffView() {
  const router = useRouter();
  const { data: user, isLoading: isSessionLoading } = useSession();

  const [statusTab, setStatusTab] = React.useState<StaffStatusTab>("ALL");
  const [roleFilter, setRoleFilter] = React.useState<StaffRoleFilter>("ALL");
  const [selectedCentreId, setSelectedCentreId] = React.useState<string>("all");
  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");

  // Modals
  const [modalMode, setModalMode] = React.useState<"add" | "invite" | null>(null);
  const [editingStaff, setEditingStaff] = React.useState<OwnerStaffMember | null>(null);
  const [statusTarget, setStatusTarget] = React.useState<OwnerStaffMember | null>(null);
  const [isPermissionsOpen, setIsPermissionsOpen] = React.useState(false);

  // Form state
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [role, setRole] = React.useState<"Manager" | "Operator">("Operator");
  const [password, setPassword] = React.useState("");
  const [selectedCentreIds, setSelectedCentreIds] = React.useState<string[]>([]);
  const [canRenewInsurance, setCanRenewInsurance] = React.useState(false);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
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

  const { data, isLoading, isError, refetch } = useOwnerStaff({
    search: debouncedSearch,
    role: roleFilter,
    centre_id: selectedCentreId,
    status: statusTab,
  });

  const createStaffMutation = useCreateOwnerStaff();
  const updateStaffMutation = useUpdateOwnerStaff();
  const updateStatusMutation = useUpdateOwnerStaffStatus();

  const staffMembers = data?.items ?? [];
  const centres = React.useMemo(() => data?.centres ?? [], [data?.centres]);
  const activeCentre = centres.find((c) => c.id === selectedCentreId);

  const openCreateModal = (mode: "add" | "invite") => {
    setName("");
    setPhone("");
    setRole("Operator");
    setPassword("");
    setSelectedCentreIds(centres[0] ? [centres[0].id] : []);
    setCanRenewInsurance(false);
    setModalMode(mode);
  };

  const openEditModal = (member: OwnerStaffMember) => {
    setEditingStaff(member);
    setName(member.name);
    setPhone(member.phone);
    setRole(member.role === "Manager" ? "Manager" : "Operator");
    setSelectedCentreIds(member.assigned_centres.map((c) => c.id));
    setCanRenewInsurance(Boolean(member.can_renew_insurance));
  };

  const toggleCentreSelection = (centreId: string) => {
    setSelectedCentreIds((prev) =>
      prev.includes(centreId) ? prev.filter((id) => id !== centreId) : [...prev, centreId]
    );
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      toast.error("Please enter name and mobile number.");
      return;
    }
    if (selectedCentreIds.length === 0) {
      toast.error("Please assign at least one centre.");
      return;
    }
    if (modalMode === "add" && password.length < 8) {
      toast.error("Password must be at least 8 characters.");
      return;
    }

    await createStaffMutation.mutateAsync({
      name: name.trim(),
      phone: phone.trim(),
      role,
      centre_ids: selectedCentreIds,
      password: modalMode === "add" ? password : null,
      invite: modalMode === "invite",
      can_renew_insurance: role === "Manager" ? true : canRenewInsurance,
    });
    setModalMode(null);
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStaff) return;
    if (!name.trim() || !phone.trim()) {
      toast.error("Please enter name and mobile number.");
      return;
    }
    if (selectedCentreIds.length === 0) {
      toast.error("Please assign at least one centre.");
      return;
    }

    await updateStaffMutation.mutateAsync({
      staffUserId: editingStaff.id,
      payload: {
        name: name.trim(),
        phone: phone.trim(),
        role,
        centre_ids: selectedCentreIds,
        can_renew_insurance: role === "Manager" ? true : canRenewInsurance,
      },
    });
    setEditingStaff(null);
  };

  const handleConfirmStatusChange = async () => {
    if (!statusTarget) return;
    const nextStatus = statusTarget.status === "Active" ? "Inactive" : "Active";
    await updateStatusMutation.mutateAsync({
      staffUserId: statusTarget.id,
      status: nextStatus,
    });
    setStatusTarget(null);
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

  if (user.desk_role === "Operator") {
    return (
      <div className="min-h-screen w-full bg-[#F5F7F9] px-4 py-5 sm:px-6 lg:px-8">
        <div className="mx-auto w-full space-y-5">
          <OwnerHeader activeTab="staff" />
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
        <OwnerHeader activeTab="staff" />

        {/* Title & Top Action Buttons */}
        <div className="flex items-center justify-between gap-2 pt-1 sm:gap-4">
          <h1 className="text-xl font-bold tracking-tight text-[#111827] sm:text-2xl lg:text-[28px]">
            Staff
          </h1>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={() => openCreateModal("invite")}
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#D1D5DB] bg-white px-2.5 text-[11px] font-medium whitespace-nowrap text-[#111827] shadow-2xs transition-colors hover:bg-[#F9FAFB] sm:h-10 sm:gap-2 sm:px-4 sm:text-sm"
            >
              <Mail className="h-3.5 w-3.5 shrink-0 text-[#4B5563] sm:h-4 sm:w-4" />
              <span>Invite Staff</span>
            </button>

            <button
              type="button"
              onClick={() => openCreateModal("add")}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#104D45] px-3 text-[11px] font-semibold whitespace-nowrap text-white shadow-2xs transition-colors hover:bg-[#0D4039] sm:h-10 sm:gap-2 sm:px-5 sm:text-sm"
            >
              <Plus className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
              <span>Add Staff</span>
            </button>
          </div>
        </div>

        {/* Status Filter Pills */}
        <div className="flex w-full max-w-full [scrollbar-width:none] items-center gap-1.5 overflow-x-auto pb-0.5 whitespace-nowrap [-ms-overflow-style:none] sm:flex-wrap sm:gap-2.5 sm:overflow-visible sm:pb-0 [&::-webkit-scrollbar]:hidden">
          {(
            [
              { id: "ALL", label: "All Staff", count: data?.total_count ?? 0 },
              { id: "Active", label: "Active", count: data?.active_count ?? 0 },
              { id: "Invited", label: "Invited", count: data?.invited_count ?? 0 },
              { id: "Inactive", label: "Inactive", count: data?.inactive_count ?? 0 },
            ] as const
          ).map((tab) => {
            const isActive = statusTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusTab(tab.id)}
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
                      : "rounded-full bg-[#E5F9D4] px-1.5 py-0.5 text-[11px] font-bold text-[#166534] sm:px-2 sm:text-xs"
                  }
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search, Dropdown Filters & Role Permissions Link */}
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#E5E7EB]/80 bg-white p-2.5 shadow-xs sm:gap-3 sm:rounded-3xl sm:p-3.5">
          <div className="relative min-w-0 basis-full lg:min-w-[240px] lg:flex-1 lg:basis-auto">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280] sm:left-4 sm:h-4 sm:w-4" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name or mobile number"
              className="h-9 w-full rounded-full border border-[#E5E7EB] bg-[#F9FAFB] pr-3 pl-8 text-xs text-[#111827] outline-none focus:border-[#104D45] focus:bg-white sm:h-10 sm:pr-4 sm:pl-10 sm:text-sm"
            />
          </div>

          {/* All Roles */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#111827] shadow-2xs hover:bg-[#F9FAFB] sm:h-10 sm:flex-none sm:gap-2 sm:px-4 sm:text-sm"
              >
                <span className="truncate">{roleFilter === "ALL" ? "All Roles" : roleFilter}</span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B7280] sm:h-4 sm:w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setRoleFilter("ALL")}>All Roles</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setRoleFilter("Owner")}>Owner</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setRoleFilter("Manager")}>Manager</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setRoleFilter("Operator")}>
                Operator
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* All Centres */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#C6EFA4] bg-[#E5F9D4]/80 px-2.5 text-xs font-medium text-[#111827] hover:bg-[#DCF7C5] sm:h-10 sm:flex-none sm:gap-2 sm:px-4 sm:text-sm"
              >
                <span className="truncate">{activeCentre ? activeCentre.name : "All Centres"}</span>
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

          {/* Status Dropdown */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-2.5 text-xs font-medium text-[#111827] shadow-2xs hover:bg-[#F9FAFB] sm:h-10 sm:flex-none sm:gap-2 sm:px-4 sm:text-sm"
              >
                <span className="truncate">{statusTab === "ALL" ? "Status" : statusTab}</span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B7280] sm:h-4 sm:w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setStatusTab("ALL")}>All Status</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setStatusTab("Active")}>Active</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setStatusTab("Invited")}>Invited</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setStatusTab("Inactive")}>Inactive</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <button
            type="button"
            onClick={() => {
              if (
                searchInput ||
                roleFilter !== "ALL" ||
                selectedCentreId !== "all" ||
                statusTab !== "ALL"
              ) {
                setSearchInput("");
                setDebouncedSearch("");
                setRoleFilter("ALL");
                setSelectedCentreId("all");
                setStatusTab("ALL");
                toast.info("Cleared staff filters.");
              } else {
                void refetch();
              }
            }}
            className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#104D45] px-3 text-xs font-medium text-white shadow-2xs transition-colors hover:bg-[#0D4039] sm:h-10 sm:flex-none sm:gap-2 sm:px-4 sm:text-sm"
          >
            <Filter className="h-3.5 w-3.5 shrink-0 text-[#9EE647] sm:h-4 sm:w-4" />
            <span>
              {searchInput ||
              roleFilter !== "ALL" ||
              selectedCentreId !== "all" ||
              statusTab !== "ALL"
                ? "Clear Filter"
                : "Filter"}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsPermissionsOpen(true)}
            className="ml-auto text-xs font-semibold text-[#104D45] underline underline-offset-4 hover:text-[#0D4039] sm:text-sm"
          >
            Role permissions
          </button>
        </div>

        {/* Staff Table Card */}
        <div className="rounded-3xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs">
          {isError ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-[#991B1B]">Unable to load staff members.</p>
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
                <table className="w-full min-w-[860px] text-left text-sm">
                  <thead>
                    <tr className="rounded-xl bg-[#F3F4F6]/80 text-xs font-semibold text-[#374151]">
                      <th className="rounded-l-xl px-4 py-3">Name</th>
                      <th className="px-4 py-3">Mobile Number</th>
                      <th className="px-4 py-3">Role</th>
                      <th className="px-4 py-3">Assigned Centres</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Last Active</th>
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
                    ) : staffMembers.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-sm text-[#6B7280]">
                          No staff members match the current filters.
                        </td>
                      </tr>
                    ) : (
                      staffMembers.map((member) => {
                        const isOwner = member.role === "Owner";
                        const canActivate = member.status !== "Active" && !isOwner;
                        return (
                          <tr key={member.id} className="transition-colors hover:bg-[#F9FAFB]">
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-3">
                                <span
                                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${getAvatarTone(member.name)}`}
                                >
                                  {getInitials(member.name)}
                                </span>
                                <span className="font-semibold text-[#111827]">{member.name}</span>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 text-[#374151]">{member.phone}</td>
                            <td className="px-4 py-3.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <RoleBadge role={member.role} />
                                {member.role === "Operator" && member.can_renew_insurance ? (
                                  <span className="inline-flex items-center rounded-full bg-[#ECFCCB] px-2.5 py-0.5 text-[11px] font-semibold text-[#104D45]">
                                    Policy Renewal
                                  </span>
                                ) : null}
                              </div>
                            </td>
                            <td className="px-4 py-3.5">
                              {member.all_centres ? (
                                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D1D5DB] bg-white px-3 py-1 text-xs font-medium text-[#111827]">
                                  <Building2 className="h-3.5 w-3.5 text-[#104D45]" />
                                  All Centres
                                </span>
                              ) : (
                                <div className="flex flex-col items-start gap-1.5">
                                  {member.assigned_centres.map((c) => (
                                    <span
                                      key={c.id}
                                      className="inline-flex items-center gap-1.5 rounded-full border border-[#D1D5DB] bg-white px-3 py-1 text-xs font-medium text-[#111827]"
                                    >
                                      <Building2 className="h-3.5 w-3.5 text-[#104D45]" />
                                      {c.name}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-3.5">
                              <StaffStatusBadge status={member.status} />
                            </td>
                            <td className="px-4 py-3.5 text-[#4B5563]">
                              {member.last_active_at ? formatDate(member.last_active_at) : "Never"}
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center justify-end gap-3">
                                {canActivate ? (
                                  <button
                                    type="button"
                                    onClick={() => setStatusTarget(member)}
                                    className="text-xs font-semibold text-[#104D45] underline underline-offset-2 hover:text-[#0D4039]"
                                  >
                                    Activate
                                  </button>
                                ) : null}

                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <button
                                      type="button"
                                      aria-label={`Actions for ${member.name}`}
                                      className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#4B5563] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827]"
                                    >
                                      <MoreHorizontal className="h-4 w-4" />
                                    </button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="w-48">
                                    <DropdownMenuItem
                                      disabled={isOwner}
                                      onClick={() => openEditModal(member)}
                                    >
                                      <Pencil className="mr-2 h-4 w-4" />
                                      <span>Edit staff</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      disabled={isOwner}
                                      onClick={() => openEditModal(member)}
                                    >
                                      <Building2 className="mr-2 h-4 w-4" />
                                      <span>Assign centres</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => setIsPermissionsOpen(true)}>
                                      <Shield className="mr-2 h-4 w-4" />
                                      <span>Access permissions</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        toast.info(
                                          member.last_active_at
                                            ? `Last active on ${formatDate(member.last_active_at)}.`
                                            : "No login activity recorded yet."
                                        )
                                      }
                                    >
                                      <History className="mr-2 h-4 w-4" />
                                      <span>Activity history</span>
                                    </DropdownMenuItem>
                                    {!isOwner ? (
                                      <DropdownMenuItem
                                        onClick={() => setStatusTarget(member)}
                                        className={
                                          member.status === "Active"
                                            ? "text-red-600 focus:text-red-600"
                                            : "text-[#104D45] focus:text-[#104D45]"
                                        }
                                      >
                                        <Power className="mr-2 h-4 w-4" />
                                        <span>
                                          {member.status === "Active"
                                            ? "Deactivate account"
                                            : "Activate account"}
                                        </span>
                                      </DropdownMenuItem>
                                    ) : null}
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

              <div className="mt-4 border-t border-[#F3F4F6] pt-4 text-xs font-medium text-[#6B7280]">
                {staffMembers.length === 0
                  ? "Showing 0 of 0 staff"
                  : `Showing 1–${staffMembers.length} of ${data?.total_count ?? staffMembers.length} staff`}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Add / Invite Staff Modal */}
      <Dialog open={modalMode !== null} onOpenChange={(open) => !open && setModalMode(null)}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>{modalMode === "invite" ? "Invite Staff" : "Add Staff"}</DialogTitle>
            <DialogDescription>
              {modalMode === "invite"
                ? "Create an invited staff profile and assign testing centres."
                : "Create an active staff account with login credentials."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateSubmit} className="space-y-3.5">
            <div>
              <label htmlFor="staff-name" className="mb-1 block text-xs font-medium text-[#374151]">
                Full Name
              </label>
              <input
                id="staff-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Riya Soman"
                className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="staff-phone"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Mobile Number
                </label>
                <input
                  id="staff-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+919847012345"
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="staff-role"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Role
                </label>
                <select
                  id="staff-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as "Manager" | "Operator")}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                >
                  <option value="Manager">Manager</option>
                  <option value="Operator">Operator</option>
                </select>
              </div>
            </div>

            {modalMode === "add" ? (
              <div>
                <label
                  htmlFor="staff-password"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Password
                </label>
                <input
                  id="staff-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 8 characters"
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                />
              </div>
            ) : null}

            <div>
              <div className="mb-1.5 text-xs font-medium text-[#374151]">Assigned Centres</div>
              <div className="max-h-36 space-y-2 overflow-y-auto rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3">
                {centres.length === 0 ? (
                  <p className="text-xs text-[#6B7280]">No centres found. Create a centre first.</p>
                ) : (
                  centres.map((c) => (
                    <label
                      key={c.id}
                      className="flex cursor-pointer items-center gap-2.5 text-sm text-[#111827]"
                    >
                      <input
                        type="checkbox"
                        checked={selectedCentreIds.includes(c.id)}
                        onChange={() => toggleCentreSelection(c.id)}
                        className="h-4 w-4 rounded border-[#D1D5DB] text-[#104D45]"
                      />
                      <span>{c.name}</span>
                    </label>
                  ))
                )}
              </div>
            </div>

            {role === "Operator" ? (
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3">
                <input
                  type="checkbox"
                  checked={canRenewInsurance}
                  onChange={(e) => setCanRenewInsurance(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[#D1D5DB] text-[#104D45]"
                />
                <div className="text-xs">
                  <div className="font-semibold text-[#111827]">
                    Allow Insurance Policy Renewal &amp; Commission Entry
                  </div>
                  <div className="text-[#6B7280]">
                    Off = telecalling &amp; follow-ups only. On = can issue/renew policies and add
                    commission.
                  </div>
                </div>
              </label>
            ) : null}

            <DialogFooter>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="h-10 rounded-full border border-[#E5E7EB] px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createStaffMutation.isPending}
                className="h-10 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white hover:bg-[#0D4039] disabled:opacity-60"
              >
                {createStaffMutation.isPending
                  ? "Saving..."
                  : modalMode === "invite"
                    ? "Send Invite"
                    : "Save Staff"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Staff / Assign Centres Modal */}
      <Dialog open={Boolean(editingStaff)} onOpenChange={(open) => !open && setEditingStaff(null)}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Edit Staff</DialogTitle>
            <DialogDescription>
              Update staff details, role, and assigned testing centres.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleEditSubmit} className="space-y-3.5">
            <div>
              <label
                htmlFor="edit-staff-name"
                className="mb-1 block text-xs font-medium text-[#374151]"
              >
                Full Name
              </label>
              <input
                id="edit-staff-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="edit-staff-phone"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Mobile Number
                </label>
                <input
                  id="edit-staff-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-staff-role"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Role
                </label>
                <select
                  id="edit-staff-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as "Manager" | "Operator")}
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                >
                  <option value="Manager">Manager</option>
                  <option value="Operator">Operator</option>
                </select>
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-xs font-medium text-[#374151]">Assigned Centres</div>
              <div className="max-h-36 space-y-2 overflow-y-auto rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3">
                {centres.map((c) => (
                  <label
                    key={c.id}
                    className="flex cursor-pointer items-center gap-2.5 text-sm text-[#111827]"
                  >
                    <input
                      type="checkbox"
                      checked={selectedCentreIds.includes(c.id)}
                      onChange={() => toggleCentreSelection(c.id)}
                      className="h-4 w-4 rounded border-[#D1D5DB] text-[#104D45]"
                    />
                    <span>{c.name}</span>
                  </label>
                ))}
              </div>
            </div>

            {role === "Operator" ? (
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3">
                <input
                  type="checkbox"
                  checked={canRenewInsurance}
                  onChange={(e) => setCanRenewInsurance(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[#D1D5DB] text-[#104D45]"
                />
                <div className="text-xs">
                  <div className="font-semibold text-[#111827]">
                    Allow Insurance Policy Renewal &amp; Commission Entry
                  </div>
                  <div className="text-[#6B7280]">
                    Off = telecalling &amp; follow-ups only. On = can issue/renew policies and add
                    commission.
                  </div>
                </div>
              </label>
            ) : null}

            <DialogFooter>
              <button
                type="button"
                onClick={() => setEditingStaff(null)}
                className="h-10 rounded-full border border-[#E5E7EB] px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={updateStaffMutation.isPending}
                className="h-10 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white hover:bg-[#0D4039] disabled:opacity-60"
              >
                {updateStaffMutation.isPending ? "Saving..." : "Save Changes"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Role Permissions Modal */}
      <Dialog open={isPermissionsOpen} onOpenChange={setIsPermissionsOpen}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Role Permissions</DialogTitle>
            <DialogDescription>Access levels across centres for each team role.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <div className="rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5">
              <div className="font-semibold text-[#111827]">Owner</div>
              <p className="mt-1 text-xs text-[#4B5563]">
                Full access to all centres, staff management, billing, reports, and PUC records.
              </p>
            </div>
            <div className="rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5">
              <div className="font-semibold text-[#111827]">Manager</div>
              <p className="mt-1 text-xs text-[#4B5563]">
                Manage PUC entries, renewals, daily collections, and assigned centre operations.
              </p>
            </div>
            <div className="rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5">
              <div className="font-semibold text-[#111827]">Operator</div>
              <p className="mt-1 text-xs text-[#4B5563]">
                Create and view PUC test records for assigned testing centres.
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Activate / Deactivate Staff Confirmation */}
      <AlertDialog
        open={Boolean(statusTarget)}
        onOpenChange={(open) => !open && setStatusTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {statusTarget?.status === "Active"
                ? "Deactivate Staff Account"
                : "Activate Staff Account"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {statusTarget?.status === "Active"
                ? `Deactivating "${statusTarget?.name}" will immediately revoke their login access.`
                : `Activate "${statusTarget?.name}" so they can access their assigned testing centres.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => void handleConfirmStatusChange()}
              className={
                statusTarget?.status === "Active"
                  ? "bg-red-600 text-white hover:bg-red-700"
                  : "bg-[#104D45] text-white hover:bg-[#0D4039]"
              }
            >
              {statusTarget?.status === "Active" ? "Deactivate" : "Activate"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
