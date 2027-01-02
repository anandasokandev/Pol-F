"use client";

import {
  BarChart2,
  ChevronDown,
  Clock,
  Filter,
  Layers,
  MoreHorizontal,
  Pencil,
  Plus,
  Power,
  Search,
  Users,
} from "lucide-react";
import Link from "next/link";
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
  useCreateOwnerCentre,
  useOwnerCentres,
  useUpdateOwnerCentre,
  useUpdateOwnerCentreStatus,
} from "@/features/owner/hooks/use-owner";
import type { OwnerCentreDetail } from "@/features/owner/types/owner.types";

type StatusTab = "ALL" | "Active" | "Inactive";

function CentreStatusPill({ status }: { status: string }) {
  if (status === "Active") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
        <span className="h-2 w-2 rounded-full bg-[#22C55E]" aria-hidden="true" />
        Active
      </span>
    );
  }
  return (
    <div>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3F4F6] px-3 py-1 text-xs font-semibold text-[#4B5563]">
        <span className="h-2 w-2 rounded-full bg-[#9CA3AF]" aria-hidden="true" />
        {status}
      </span>
      <div className="mt-1 text-[11px] text-[#6B7280]">Historical records retained</div>
    </div>
  );
}

export function OwnerCentresView() {
  const router = useRouter();
  const { data: user, isLoading: isSessionLoading } = useSession();

  const [activeTab, setActiveTab] = React.useState<StatusTab>("ALL");
  const [searchInput, setSearchInput] = React.useState("");
  const [debouncedSearch, setDebouncedSearch] = React.useState("");

  // Modal state
  const [isAddModalOpen, setIsAddModalOpen] = React.useState(false);
  const [editingCentre, setEditingCentre] = React.useState<OwnerCentreDetail | null>(null);
  const [statusTarget, setStatusTarget] = React.useState<OwnerCentreDetail | null>(null);

  // Add/Edit form fields
  const [name, setName] = React.useState("");
  const [code, setCode] = React.useState("");
  const [district, setDistrict] = React.useState("");
  const [address, setAddress] = React.useState("");
  const [phone, setPhone] = React.useState("");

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

  const { data, isLoading, isError, refetch } = useOwnerCentres({
    search: debouncedSearch,
    status: activeTab,
  });

  const createCentreMutation = useCreateOwnerCentre();
  const updateCentreMutation = useUpdateOwnerCentre();
  const updateStatusMutation = useUpdateOwnerCentreStatus();

  const centres = data?.items ?? [];
  const totalCount = data?.total_count ?? 0;
  const activeCount = data?.active_count ?? 0;
  const inactiveCount = data?.inactive_count ?? 0;

  const openAddModal = () => {
    setName("");
    setCode("");
    setDistrict("");
    setAddress("");
    setPhone("");
    setIsAddModalOpen(true);
  };

  const openEditModal = (centre: OwnerCentreDetail) => {
    setEditingCentre(centre);
    setName(centre.name);
    setCode(centre.code);
    setDistrict(centre.district);
    setAddress(centre.address);
    setPhone(centre.phone);
  };

  const handleSaveCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !district.trim() || !address.trim() || !phone.trim()) {
      toast.error("Please fill all required centre fields.");
      return;
    }
    await createCentreMutation.mutateAsync({
      name: name.trim(),
      code: code.trim() || null,
      district: district.trim(),
      address: address.trim(),
      phone: phone.trim(),
    });
    setIsAddModalOpen(false);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCentre) return;
    if (!name.trim() || !district.trim() || !address.trim() || !phone.trim()) {
      toast.error("Please fill all required centre fields.");
      return;
    }
    await updateCentreMutation.mutateAsync({
      centreId: editingCentre.id,
      payload: {
        name: name.trim(),
        district: district.trim(),
        address: address.trim(),
        phone: phone.trim(),
      },
    });
    setEditingCentre(null);
  };

  const handleConfirmStatusChange = async () => {
    if (!statusTarget) return;
    const nextStatus = statusTarget.status === "Active" ? "Inactive" : "Active";
    await updateStatusMutation.mutateAsync({
      centreId: statusTarget.id,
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
          <OwnerHeader activeTab="centres" />
          <div className="flex justify-center pt-10">
            <AccessDeniedCard />
          </div>
        </div>
      </div>
    );
  }

  const isOwner = !user.desk_role || user.desk_role === "Owner";

  return (
    <div className="min-h-screen w-full bg-[#F5F7F9] px-4 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto w-full space-y-5">
        <OwnerHeader activeTab="centres" />

        {/* Page Title & Add Button */}
        <div className="flex items-center justify-between gap-2 pt-1 sm:gap-4">
          <h1 className="text-xl font-bold tracking-tight text-[#111827] sm:text-2xl lg:text-[28px]">
            Centres
          </h1>

          {isOwner ? (
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#104D45] px-3.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-[#0D4039] sm:h-10 sm:gap-2 sm:px-5 sm:text-sm"
            >
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>Add Centre</span>
            </button>
          ) : null}
        </div>

        {/* Status Filter Tabs */}
        <div className="flex w-full max-w-full [scrollbar-width:none] items-center gap-1.5 overflow-x-auto pb-0.5 whitespace-nowrap [-ms-overflow-style:none] sm:flex-wrap sm:gap-2.5 sm:overflow-visible sm:pb-0 [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={() => setActiveTab("ALL")}
            className={
              activeTab === "ALL"
                ? "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#104D45] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
                : "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#374151] hover:bg-[#F9FAFB] sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
            }
          >
            <span>All Centres</span>
            <span
              className={
                activeTab === "ALL"
                  ? "rounded-full bg-[#9EE647] px-1.5 py-0.5 text-[11px] font-bold text-[#111827] sm:px-2 sm:text-xs"
                  : "rounded-full bg-[#E5F9D4] px-1.5 py-0.5 text-[11px] font-bold text-[#166534] sm:px-2 sm:text-xs"
              }
            >
              {totalCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("Active")}
            className={
              activeTab === "Active"
                ? "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#104D45] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
                : "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#374151] hover:bg-[#F9FAFB] sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
            }
          >
            <span>Active</span>
            <span
              className={
                activeTab === "Active"
                  ? "rounded-full bg-[#9EE647] px-1.5 py-0.5 text-[11px] font-bold text-[#111827] sm:px-2 sm:text-xs"
                  : "rounded-full bg-[#E5F9D4] px-1.5 py-0.5 text-[11px] font-bold text-[#166534] sm:px-2 sm:text-xs"
              }
            >
              {activeCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("Inactive")}
            className={
              activeTab === "Inactive"
                ? "inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#104D45] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
                : "inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3 py-1.5 text-xs font-medium text-[#374151] hover:bg-[#F9FAFB] sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
            }
          >
            <span>Inactive</span>
            <span
              className={
                activeTab === "Inactive"
                  ? "rounded-full bg-[#9EE647] px-1.5 py-0.5 text-[11px] font-bold text-[#111827] sm:px-2 sm:text-xs"
                  : "rounded-full bg-[#E5F9D4] px-1.5 py-0.5 text-[11px] font-bold text-[#166534] sm:px-2 sm:text-xs"
              }
            >
              {inactiveCount}
            </span>
          </button>
        </div>

        {/* Search & Filter Row */}
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-[#E5E7EB]/80 bg-white p-2.5 shadow-xs sm:gap-3 sm:rounded-3xl sm:p-3.5">
          <div className="relative min-w-0 basis-full lg:min-w-[260px] lg:flex-1 lg:basis-auto">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7280] sm:left-4 sm:h-4 sm:w-4" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search centre name, code or location"
              className="h-9 w-full rounded-full border border-[#E5E7EB] bg-[#F9FAFB] pr-3 pl-8 text-xs text-[#111827] outline-none focus:border-[#104D45] focus:bg-white sm:h-10 sm:pr-4 sm:pl-10 sm:text-sm"
            />
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3 text-xs font-medium text-[#111827] shadow-2xs hover:bg-[#F9FAFB] sm:h-10 sm:min-w-[140px] sm:flex-none sm:justify-between sm:gap-2 sm:px-4 sm:text-sm"
              >
                <span className="truncate">{activeTab === "ALL" ? "Status" : activeTab}</span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#6B7280] sm:h-4 sm:w-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setActiveTab("ALL")}>All Centres</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setActiveTab("Active")}>Active</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setActiveTab("Inactive")}>Inactive</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <button
            type="button"
            onClick={() => {
              if (searchInput || activeTab !== "ALL") {
                setSearchInput("");
                setDebouncedSearch("");
                setActiveTab("ALL");
                toast.info("Cleared centre filters.");
              } else {
                void refetch();
              }
            }}
            className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#104D45] px-3 text-xs font-medium text-white shadow-2xs transition-colors hover:bg-[#0D4039] sm:h-10 sm:flex-none sm:gap-2 sm:px-5 sm:text-sm"
          >
            <Filter className="h-3.5 w-3.5 shrink-0 text-[#9EE647] sm:h-4 sm:w-4" />
            <span>{searchInput || activeTab !== "ALL" ? "Clear Filter" : "Filter"}</span>
          </button>
        </div>

        {/* Centres Table Card */}
        <div className="rounded-2xl border border-[#E5E7EB]/80 bg-white p-3.5 shadow-xs sm:rounded-3xl sm:p-6">
          {isError ? (
            <div className="py-10 text-center">
              <p className="text-sm font-medium text-[#991B1B]">Unable to load centres.</p>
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
                <table className="w-full min-w-[780px] text-left text-sm">
                  <thead>
                    <tr className="rounded-xl bg-[#F3F4F6]/80 text-xs font-semibold text-[#374151]">
                      <th className="rounded-l-xl px-4 py-3">Centre Name</th>
                      <th className="px-4 py-3">Code</th>
                      <th className="px-4 py-3">Location</th>
                      <th className="px-4 py-3">Assigned Staff</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="rounded-r-xl px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F3F4F6]">
                    {isLoading ? (
                      <tr>
                        <td colSpan={6} className="py-8">
                          <Skeleton className="h-12 w-full rounded-xl" />
                        </td>
                      </tr>
                    ) : centres.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-12 text-center text-sm text-[#6B7280]">
                          No centres found. Click &ldquo;+ Add Centre&rdquo; to register your first
                          testing centre.
                        </td>
                      </tr>
                    ) : (
                      centres.map((centre) => {
                        const isInactive = centre.status !== "Active";
                        return (
                          <tr key={centre.id} className="transition-colors hover:bg-[#F9FAFB]">
                            <td className="px-4 py-4">
                              <div className="font-semibold text-[#111827]">{centre.name}</div>
                              {isInactive ? (
                                <div className="mt-0.5 text-xs text-[#6B7280]">
                                  Historical records retained
                                </div>
                              ) : null}
                            </td>
                            <td className="px-4 py-4 font-medium text-[#374151]">{centre.code}</td>
                            <td className="px-4 py-4 text-[#4B5563]">{centre.district}</td>
                            <td className="px-4 py-4 text-[#4B5563]">
                              {centre.staff_count} {centre.staff_count === 1 ? "staff" : "staff"}
                            </td>
                            <td className="px-4 py-4">
                              <CentreStatusPill status={centre.status} />
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex items-center justify-end gap-2">
                                {isInactive ? (
                                  <Link
                                    href="/desk/tests"
                                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#D1D5DB] bg-white px-3.5 text-xs font-semibold text-[#374151] transition-colors hover:bg-[#F9FAFB]"
                                  >
                                    <Clock className="h-3.5 w-3.5" />
                                    <span>View history</span>
                                  </Link>
                                ) : (
                                  <Link
                                    href="/desk"
                                    className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-white px-3.5 text-xs font-semibold text-[#104D45] transition-colors hover:bg-[#ECFDF5]"
                                  >
                                    <BarChart2 className="h-3.5 w-3.5" />
                                    <span>Dashboard</span>
                                  </Link>
                                )}

                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <button
                                      type="button"
                                      aria-label={`Actions for ${centre.name}`}
                                      className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] bg-white text-[#4B5563] transition-colors hover:bg-[#F3F4F6] hover:text-[#111827]"
                                    >
                                      <MoreHorizontal className="h-4 w-4" />
                                    </button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="w-48">
                                    <DropdownMenuItem onClick={() => openEditModal(centre)}>
                                      <Pencil className="mr-2 h-4 w-4" />
                                      <span>Edit centre</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        toast.info(
                                          `${centre.name} has ${centre.staff_count} assigned staff.`
                                        )
                                      }
                                    >
                                      <Users className="mr-2 h-4 w-4" />
                                      <span>Manage staff</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() =>
                                        toast.info("Service rates configuration coming soon.")
                                      }
                                    >
                                      <Layers className="mr-2 h-4 w-4" />
                                      <span>Service rates</span>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem
                                      onClick={() => setStatusTarget(centre)}
                                      className={
                                        centre.status === "Active"
                                          ? "text-red-600 focus:text-red-600"
                                          : "text-[#104D45] focus:text-[#104D45]"
                                      }
                                    >
                                      <Power className="mr-2 h-4 w-4" />
                                      <span>
                                        {centre.status === "Active"
                                          ? "Deactivate centre"
                                          : "Activate centre"}
                                      </span>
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

              <div className="mt-4 border-t border-[#F3F4F6] pt-4 text-xs font-medium text-[#6B7280]">
                {centres.length === 0
                  ? "Showing 0 of 0 centres"
                  : `Showing 1–${centres.length} of ${totalCount} centres`}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Add Centre Modal */}
      <Dialog open={isAddModalOpen} onOpenChange={setIsAddModalOpen}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>Add Centre</DialogTitle>
            <DialogDescription>
              Create a new pollution testing centre under your organisation.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveCreate} className="space-y-3.5">
            <div>
              <label
                htmlFor="add-centre-name"
                className="mb-1 block text-xs font-medium text-[#374151]"
              >
                Centre Name
              </label>
              <input
                id="add-centre-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Thodupuzha PUC"
                className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="add-centre-code"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Code (optional)
                </label>
                <input
                  id="add-centre-code"
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="Auto (PUC-001)"
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] uppercase outline-none focus:border-[#104D45] focus:bg-white"
                />
              </div>
              <div>
                <label
                  htmlFor="add-centre-district"
                  className="mb-1 block text-xs font-medium text-[#374151]"
                >
                  Location / District
                </label>
                <input
                  id="add-centre-district"
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="e.g. Thodupuzha"
                  className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                />
              </div>
            </div>
            <div>
              <label
                htmlFor="add-centre-address"
                className="mb-1 block text-xs font-medium text-[#374151]"
              >
                Address
              </label>
              <input
                id="add-centre-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Street, landmark, city"
                className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
              />
            </div>
            <div>
              <label
                htmlFor="add-centre-phone"
                className="mb-1 block text-xs font-medium text-[#374151]"
              >
                Phone
              </label>
              <input
                id="add-centre-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
              />
            </div>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setIsAddModalOpen(false)}
                className="h-10 rounded-full border border-[#E5E7EB] px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={createCentreMutation.isPending}
                className="h-10 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white hover:bg-[#0D4039] disabled:opacity-60"
              >
                {createCentreMutation.isPending ? "Saving..." : "Create Centre"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Centre Modal */}
      <Dialog
        open={Boolean(editingCentre)}
        onOpenChange={(open) => !open && setEditingCentre(null)}
      >
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>Edit Centre ({editingCentre?.code})</DialogTitle>
            <DialogDescription>Update centre details.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveEdit} className="space-y-3.5">
            <div>
              <label
                htmlFor="edit-centre-name"
                className="mb-1 block text-xs font-medium text-[#374151]"
              >
                Centre Name
              </label>
              <input
                id="edit-centre-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
              />
            </div>
            <div>
              <label
                htmlFor="edit-centre-district"
                className="mb-1 block text-xs font-medium text-[#374151]"
              >
                Location / District
              </label>
              <input
                id="edit-centre-district"
                type="text"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
              />
            </div>
            <div>
              <label
                htmlFor="edit-centre-address"
                className="mb-1 block text-xs font-medium text-[#374151]"
              >
                Address
              </label>
              <input
                id="edit-centre-address"
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
              />
            </div>
            <div>
              <label
                htmlFor="edit-centre-phone"
                className="mb-1 block text-xs font-medium text-[#374151]"
              >
                Phone
              </label>
              <input
                id="edit-centre-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
              />
            </div>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setEditingCentre(null)}
                className="h-10 rounded-full border border-[#E5E7EB] px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={updateCentreMutation.isPending}
                className="h-10 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white hover:bg-[#0D4039] disabled:opacity-60"
              >
                {updateCentreMutation.isPending ? "Saving..." : "Save Changes"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Deactivate / Activate Confirmation */}
      <AlertDialog
        open={Boolean(statusTarget)}
        onOpenChange={(open) => !open && setStatusTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {statusTarget?.status === "Active" ? "Deactivate Centre" : "Activate Centre"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {statusTarget?.status === "Active"
                ? `Deactivating "${statusTarget?.name}" will mark it inactive while retaining all historical PUC records.`
                : `Activate "${statusTarget?.name}" to resume operations at this testing centre.`}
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
