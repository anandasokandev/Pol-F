"use client";

import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Building2,
  Check,
  ChevronDown,
  CreditCard,
  Crown,
  Download,
  IndianRupee,
  Laptop,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Store,
  Tag,
  Upload,
} from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";
import { toast } from "sonner";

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
  useOwnerSettings,
  useSaveOwnerSetting,
  useUpdateOwnerProfile,
  useUploadBusinessLogo,
} from "@/features/owner/hooks/use-owner";
import { ownerService } from "@/features/owner/services/owner.service";
import type { PincodePostOfficeItem } from "@/features/owner/types/owner.types";
import { DEFAULT_SERVICE_RATES, type ServiceRateRow } from "@/features/owner/utils/service-rates";
import { apiClient } from "@/lib/api-client";
import { cn, formatDate } from "@/lib/utils";

type OwnerSettingsSectionId =
  | "business-profile"
  | "service-rates"
  | "renewal-reminders"
  | "expense-categories"
  | "payment-methods"
  | "account-security"
  | "subscription"
  | "data-export";

interface SectionMeta {
  id: OwnerSettingsSectionId;
  title: string;
  description: string;
  icon: typeof Store;
}

const OWNER_SETTINGS_SECTIONS: SectionMeta[] = [
  {
    id: "business-profile",
    title: "Business Profile",
    description: "Business name, contact details, logo and address.",
    icon: Store,
  },
  {
    id: "service-rates",
    title: "Service Rates",
    description: "Configure PUC test charges by vehicle and fuel type.",
    icon: IndianRupee,
  },
  {
    id: "renewal-reminders",
    title: "Renewal Reminders",
    description: "WhatsApp reminder intervals, language and template.",
    icon: Bell,
  },
  {
    id: "expense-categories",
    title: "Expense Categories",
    description: "Manage expense categories for centre accounting.",
    icon: Tag,
  },
  {
    id: "payment-methods",
    title: "Payment Methods",
    description: "Cash, UPI, card and bank transfer settings.",
    icon: CreditCard,
  },
  {
    id: "account-security",
    title: "Account & Security",
    description: "Owner profile, password and active sessions.",
    icon: ShieldCheck,
  },
  {
    id: "subscription",
    title: "Subscription",
    description: "Current plan, centre/staff usage and invoices.",
    icon: Crown,
  },
  {
    id: "data-export",
    title: "Data & Export",
    description: "Export PUC records, billing and account archives.",
    icon: Download,
  },
];

interface ExpenseCategoryRow {
  id: string;
  name: string;
  description: string;
  status: "Active" | "Inactive";
}

const DEFAULT_CATEGORIES: ExpenseCategoryRow[] = [
  { id: "c1", name: "Rent", description: "Centre rent", status: "Active" },
  { id: "c2", name: "Utilities", description: "Electricity and water", status: "Active" },
  {
    id: "c3",
    name: "Equipment Maintenance",
    description: "Service and repair",
    status: "Active",
  },
  { id: "c4", name: "Salaries", description: "Staff salaries", status: "Active" },
  { id: "c5", name: "Office Supplies", description: "Stationery", status: "Active" },
  { id: "c6", name: "Miscellaneous", description: "Other expenses", status: "Inactive" },
];

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
        checked ? "bg-[#104D45]" : "bg-[#D1D5DB]"
      )}
    >
      <span
        className={cn(
          "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
          checked ? "translate-x-6" : "translate-x-1"
        )}
      />
    </button>
  );
}

export function OwnerSettingsView() {
  const router = useRouter();
  const { data: user, isLoading: isSessionLoading } = useSession();

  const [selectedId, setSelectedId] = React.useState<OwnerSettingsSectionId | null>(null);
  const [panelVisible, setPanelVisible] = React.useState(false);

  const settingsQuery = useOwnerSettings();
  const saveMutation = useSaveOwnerSetting();
  const updateProfileMutation = useUpdateOwnerProfile();
  const uploadLogoMutation = useUploadBusinessLogo();

  const isOwner = !user?.desk_role || user.desk_role === "Owner";
  const visibleSettingsSections = React.useMemo(
    () =>
      isOwner
        ? OWNER_SETTINGS_SECTIONS
        : OWNER_SETTINGS_SECTIONS.filter((s) => s.id === "account-security"),
    [isOwner]
  );

  React.useEffect(() => {
    if (!isOwner && selectedId && selectedId !== "account-security") {
      setSelectedId("account-security");
    }
  }, [isOwner, selectedId]);

  const logoInputRef = React.useRef<HTMLInputElement | null>(null);
  const [isLookingUpPin, setIsLookingUpPin] = React.useState(false);
  const [pincodeError, setPincodeError] = React.useState<string | null>(null);
  const [postOffices, setPostOffices] = React.useState<PincodePostOfficeItem[]>([]);

  const [formState, setFormState] = React.useState<Record<string, unknown>>({});

  // Profile fields for Account & Security
  const [profileName, setProfileName] = React.useState("");
  const [profilePhone, setProfilePhone] = React.useState("");
  const [profileEmail, setProfileEmail] = React.useState("");

  // Change password modal
  const [isPasswordModalOpen, setIsPasswordModalOpen] = React.useState(false);
  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [isChangingPassword, setIsChangingPassword] = React.useState(false);

  // Add / Edit Rate modal
  const [isAddRateOpen, setIsAddRateOpen] = React.useState(false);
  const [editingRateId, setEditingRateId] = React.useState<string | null>(null);
  const [rateVehicle, setRateVehicle] = React.useState("Car / LMV");
  const [rateFuel, setRateFuel] = React.useState("Petrol");
  const [rateBs, setRateBs] = React.useState("All BS Norms");
  const [rateCharge, setRateCharge] = React.useState("100");

  // Expense Category search / modal
  const [catSearch, setCatSearch] = React.useState("");
  const [catStatusFilter, setCatStatusFilter] = React.useState<"ALL" | "Active" | "Inactive">(
    "ALL"
  );
  const [isAddCatOpen, setIsAddCatOpen] = React.useState(false);
  const [editingCatId, setEditingCatId] = React.useState<string | null>(null);
  const [newCatName, setNewCatName] = React.useState("");
  const [newCatDesc, setNewCatDesc] = React.useState("");

  // Data & Export checkboxes
  const [exportTypes, setExportTypes] = React.useState<string[]>(["PUC Records", "Renewals"]);
  const [isExporting, setIsExporting] = React.useState(false);

  React.useEffect(() => {
    if (!isSessionLoading && user?.is_superadmin) {
      router.replace("/superadmin");
    } else if (!isSessionLoading && !user) {
      router.replace("/login");
    }
  }, [isSessionLoading, user, router]);

  React.useEffect(() => {
    if (user) {
      setProfileName(user.name ?? "");
      setProfilePhone(user.phone ?? "");
      setProfileEmail(user.email ?? "");
    }
  }, [user]);

  React.useEffect(() => {
    if (!selectedId) return;
    const saved =
      settingsQuery.data?.sections.find((s) => s.section_key === selectedId)?.data ?? {};
    setFormState(saved);
  }, [selectedId, settingsQuery.data]);

  const openSection = (id: OwnerSettingsSectionId) => {
    setPanelVisible(false);
    setSelectedId(id);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setPanelVisible(true);
      });
    });
  };

  const closeSection = () => {
    setPanelVisible(false);
    setTimeout(() => {
      setSelectedId(null);
    }, 180);
  };

  const handleSaveSection = async (overrideData?: Record<string, unknown>) => {
    if (!selectedId) return;
    await saveMutation.mutateAsync({
      sectionKey: selectedId,
      data: overrideData ?? formState,
    });
  };

  const handleLogoFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const uploaded = await uploadLogoMutation.mutateAsync(file);
    setFormState((p) => ({ ...p, logoUrl: uploaded.logo_url }));
  };

  const handlePincodeChange = async (rawValue: string) => {
    const cleanPin = rawValue.replace(/\D/g, "").slice(0, 6);
    setFormState((p) => ({ ...p, pinCode: cleanPin }));
    setPincodeError(null);

    if (cleanPin.length < 6) {
      setPostOffices([]);
      return;
    }

    setIsLookingUpPin(true);
    try {
      const result = await ownerService.lookupPincode(cleanPin);
      setPostOffices(result.post_offices);
      const primary = result.post_offices[0];
      const suggestedAddress = primary
        ? `${primary.name}${primary.block ? `, ${primary.block}` : ""}`
        : "";
      setFormState((p) => ({
        ...p,
        pinCode: cleanPin,
        city: result.city,
        state: result.state,
        address:
          typeof p.address === "string" && p.address.trim().length > 0
            ? p.address
            : suggestedAddress,
      }));
    } catch (err) {
      setPostOffices([]);
      setPincodeError(err instanceof Error ? err.message : "PIN code lookup failed.");
    } finally {
      setIsLookingUpPin(false);
    }
  };

  const handleExportRecords = async () => {
    if (exportTypes.length === 0) {
      toast.error("Select at least one record type to export.");
      return;
    }
    setIsExporting(true);
    try {
      const downloadCsv = (
        filename: string,
        headers: string[],
        rows: Array<Array<string | number>>
      ) => {
        const csv = [
          headers.join(","),
          ...rows.map((r) => r.map((v) => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")),
        ].join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = filename;
        link.click();
        URL.revokeObjectURL(url);
      };

      const stamp = new Date().toISOString().slice(0, 10);

      if (exportTypes.includes("PUC Records")) {
        const res = await ownerService.listPucRecords({ page: 1, page_size: 500 });
        downloadCsv(
          `puc-records-${stamp}.csv`,
          [
            "RC Number",
            "Customer",
            "Phone",
            "Vehicle Type",
            "Fuel",
            "BS Norm",
            "Centre",
            "Fee",
            "Status",
            "Tested At",
            "Valid Until",
          ],
          res.items.map((r) => [
            r.rc_number,
            r.customer_name,
            r.customer_phone,
            r.vehicle_type,
            r.fuel_type ?? "",
            r.bs_norm,
            r.centre_name,
            r.test_fee,
            r.status,
            r.tested_at,
            r.valid_until ?? "",
          ])
        );
      }

      if (exportTypes.includes("Renewals")) {
        const res = await ownerService.listRenewals({ page: 1, page_size: 500 });
        downloadCsv(
          `puc-renewals-${stamp}.csv`,
          [
            "RC Number",
            "Customer",
            "Phone",
            "Vehicle Type",
            "Centre",
            "Expiry Date",
            "Follow-up Status",
          ],
          res.items.map((r) => [
            r.rc_number,
            r.customer_name,
            r.customer_phone,
            r.vehicle_type,
            r.centre_name,
            r.expiry_date ?? "",
            r.followup_status,
          ])
        );
      }

      if (exportTypes.includes("Income & Expenses")) {
        const res = await ownerService.getFinanceOverview({});
        downloadCsv(
          `income-expenses-${stamp}.csv`,
          ["Type", "Category", "Description", "Centre", "Payment Mode", "Amount", "Date"],
          res.transactions.map((t) => [
            t.tx_type,
            t.category,
            t.description,
            t.centre_name,
            t.payment_mode,
            t.amount,
            t.occurred_at,
          ])
        );
      }

      if (exportTypes.includes("Staff")) {
        const res = await ownerService.listStaff({});
        downloadCsv(
          `staff-${stamp}.csv`,
          ["Name", "Phone", "Role", "Status", "Centres"],
          res.items.map((s) => [
            s.name,
            s.phone,
            s.role,
            s.status,
            s.assigned_centres.map((c) => c.name).join(" | "),
          ])
        );
      }

      if (exportTypes.includes("Centres")) {
        const res = await ownerService.listCentres({});
        downloadCsv(
          `centres-${stamp}.csv`,
          ["Code", "Name", "District", "Status", "Staff Count"],
          res.items.map((c) => [c.code, c.name, c.district, c.status, c.staff_count])
        );
      }

      toast.success(`Exported ${exportTypes.join(", ")} CSV.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to export records.");
    } finally {
      setIsExporting(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileName.trim() || !profilePhone.trim()) {
      toast.error("Name and phone are required.");
      return;
    }
    await updateProfileMutation.mutateAsync({
      name: profileName.trim(),
      phone: profilePhone.trim(),
      email: profileEmail.trim() || null,
    });
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error("New password must be at least 8 characters.");
      return;
    }
    setIsChangingPassword(true);
    try {
      await apiClient.post("/auth/change-password", {
        current_password: currentPassword,
        new_password: newPassword,
      });
      toast.success("Password updated successfully.");
      setCurrentPassword("");
      setNewPassword("");
      setIsPasswordModalOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to change password.");
    } finally {
      setIsChangingPassword(false);
    }
  };

  if (isSessionLoading || !user || user.is_superadmin) {
    return (
      <div className="min-h-screen w-full bg-[#F5F7F9] px-4 py-6 sm:px-6 lg:px-8">
        <div className="w-full space-y-6">
          <Skeleton className="h-12 w-full rounded-full" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <Skeleton className="h-36 rounded-3xl" />
            <Skeleton className="h-36 rounded-3xl" />
            <Skeleton className="h-36 rounded-3xl" />
          </div>
        </div>
      </div>
    );
  }

  const isInnerOpen = selectedId !== null;
  const centres = settingsQuery.data?.centres ?? [];
  const sub = settingsQuery.data?.subscription ?? null;

  const selectedRateCentreId = (formState.centreId as string) || "default";
  const orgRates: ServiceRateRow[] =
    Array.isArray(formState.rates) && formState.rates.length > 0
      ? (formState.rates as ServiceRateRow[])
      : DEFAULT_SERVICE_RATES;
  const centreRatesMap =
    (formState.centreRates as Record<string, ServiceRateRow[]> | undefined) ?? {};
  const useOrgDefaultsByCentre =
    (formState.useOrgDefaultsByCentre as Record<string, boolean> | undefined) ?? {};
  const isCentreUsingOrgDefaults =
    selectedRateCentreId === "default"
      ? true
      : (useOrgDefaultsByCentre[selectedRateCentreId] ?? true);
  const rates: ServiceRateRow[] =
    selectedRateCentreId !== "default" && !isCentreUsingOrgDefaults
      ? (centreRatesMap[selectedRateCentreId] ?? orgRates)
      : orgRates;

  const persistRatesForSelection = (updatedRates: ServiceRateRow[]) => {
    if (selectedRateCentreId === "default") {
      const next = { ...formState, rates: updatedRates };
      setFormState(next);
      void handleSaveSection(next);
      return;
    }
    const next = {
      ...formState,
      centreRates: {
        ...centreRatesMap,
        [selectedRateCentreId]: updatedRates,
      },
      useOrgDefaultsByCentre: {
        ...useOrgDefaultsByCentre,
        [selectedRateCentreId]: false,
      },
    };
    setFormState(next);
    void handleSaveSection(next);
  };

  const categories: ExpenseCategoryRow[] = Array.isArray(formState.categories)
    ? (formState.categories as ExpenseCategoryRow[])
    : DEFAULT_CATEGORIES;

  const filteredCategories = categories.filter((c) => {
    const matchesStatus = catStatusFilter === "ALL" || c.status === catStatusFilter;
    const matchesSearch =
      !catSearch.trim() ||
      c.name.toLowerCase().includes(catSearch.trim().toLowerCase()) ||
      c.description.toLowerCase().includes(catSearch.trim().toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const reminderIntervals: string[] = Array.isArray(formState.intervals)
    ? (formState.intervals as string[])
    : ["30 days before", "7 days before"];

  const toggleInterval = (label: string) => {
    const next = reminderIntervals.includes(label)
      ? reminderIntervals.filter((item) => item !== label)
      : [...reminderIntervals, label];
    setFormState((prev) => ({ ...prev, intervals: next }));
  };

  return (
    <div className="min-h-screen w-full bg-[#F5F7F9] px-4 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto w-full space-y-6">
        <OwnerHeader activeTab="settings" />

        <div className="flex items-center justify-between gap-4">
          <h1 className="text-[28px] font-bold tracking-tight text-[#111827]">Settings</h1>
          {isInnerOpen ? (
            <button
              type="button"
              onClick={closeSection}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-semibold text-[#374151] hover:bg-[#F9FAFB]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>All Settings</span>
            </button>
          ) : null}
        </div>

        {/* Animated Layout: 3x3 Grid -> Left Sidebar + Right Inner Panel */}
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
          <div
            className={cn(
              "transition-all duration-300 ease-out motion-reduce:transition-none",
              isInnerOpen
                ? "flex w-full shrink-0 flex-col gap-2 rounded-3xl border border-[#E5E7EB]/80 bg-white p-3 shadow-xs lg:w-[270px]"
                : "grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
            )}
          >
            {visibleSettingsSections.map((section) => {
              const Icon = section.icon;
              const isActive = selectedId === section.id;

              if (isInnerOpen) {
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => openSection(section.id)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-semibold transition-all duration-200 motion-reduce:transition-none",
                      isActive
                        ? "bg-[#104D45] text-white shadow-xs"
                        : "bg-white text-[#111827] hover:bg-[#F3F4F6]"
                    )}
                  >
                    <Icon
                      className={cn("h-4 w-4 shrink-0", isActive ? "text-white" : "text-[#4B5563]")}
                    />
                    <span className="truncate">{section.title}</span>
                  </button>
                );
              }

              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => openSection(section.id)}
                  className="group flex flex-col justify-between rounded-3xl border border-[#E5E7EB]/80 bg-white p-5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#104D45]/40 hover:shadow-md"
                >
                  <div className="mb-4 flex items-start justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E5F9D4] text-[#104D45]">
                      <Icon className="h-5 w-5" />
                    </span>
                    <ArrowRight className="h-4 w-4 text-[#6B7280] transition-transform group-hover:translate-x-0.5 group-hover:text-[#104D45]" />
                  </div>
                  <div>
                    <div className="text-base font-bold text-[#111827]">{section.title}</div>
                    <p className="mt-1 text-xs leading-relaxed text-[#6B7280]">
                      {section.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right Animated Detail Panel */}
          {isInnerOpen ? (
            <div
              className={cn(
                "min-w-0 flex-1 rounded-3xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs transition-all duration-300 ease-out motion-reduce:transition-none",
                panelVisible ? "translate-x-0 opacity-100" : "translate-x-6 opacity-0"
              )}
            >
              {/* 1. Business Profile */}
              {selectedId === "business-profile" ? (
                <div className="space-y-5">
                  <h2 className="text-2xl font-bold text-[#111827]">Business Profile</h2>

                  <div className="flex items-center gap-4">
                    <div className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-2xl bg-[#E5F9D4]">
                      {typeof formState.logoUrl === "string" && formState.logoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={formState.logoUrl}
                          alt="Business logo"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <Settings className="h-7 w-7 text-[#9EE647]" />
                      )}
                    </div>
                    <input
                      ref={logoInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      onChange={(e) => void handleLogoFileChange(e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadLogoMutation.isPending}
                      onClick={() => logoInputRef.current?.click()}
                      className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#111827] hover:bg-[#F9FAFB] disabled:opacity-60"
                    >
                      {uploadLogoMutation.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin text-[#4B5563]" />
                      ) : (
                        <Upload className="h-4 w-4 text-[#4B5563]" />
                      )}
                      <span>{uploadLogoMutation.isPending ? "Uploading..." : "Change Logo"}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#374151]">
                        Business Name
                      </label>
                      <input
                        type="text"
                        value={
                          (formState.businessName as string) ??
                          settingsQuery.data?.organisation_name ??
                          ""
                        }
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, businessName: e.target.value }))
                        }
                        className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                      />
                    </div>

                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#374151]">
                        Contact Number
                      </label>
                      <input
                        type="tel"
                        value={(formState.contactNumber as string) ?? user.phone ?? ""}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, contactNumber: e.target.value }))
                        }
                        className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="mb-1.5 block text-xs font-medium text-[#374151]">
                        Email
                      </label>
                      <input
                        type="email"
                        value={(formState.email as string) ?? user.email ?? ""}
                        onChange={(e) => setFormState((p) => ({ ...p, email: e.target.value }))}
                        placeholder="office@example.com"
                        className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#374151]">
                        PIN Code
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          inputMode="numeric"
                          maxLength={6}
                          value={(formState.pinCode as string) ?? ""}
                          onChange={(e) => void handlePincodeChange(e.target.value)}
                          placeholder="685584"
                          className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 pr-9 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                        />
                        {isLookingUpPin ? (
                          <Loader2 className="absolute top-3 right-3 h-4 w-4 animate-spin text-[#104D45]" />
                        ) : null}
                      </div>
                      {pincodeError ? (
                        <p className="mt-1 text-xs text-red-600">{pincodeError}</p>
                      ) : null}
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#374151]">
                        City
                      </label>
                      <input
                        type="text"
                        value={(formState.city as string) ?? ""}
                        onChange={(e) => setFormState((p) => ({ ...p, city: e.target.value }))}
                        placeholder="City"
                        className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#374151]">
                        State
                      </label>
                      <input
                        type="text"
                        value={(formState.state as string) ?? "Kerala"}
                        onChange={(e) => setFormState((p) => ({ ...p, state: e.target.value }))}
                        className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                      />
                    </div>
                  </div>

                  {postOffices.length > 0 ? (
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#374151]">
                        Post Office / Area
                      </label>
                      <select
                        defaultValue=""
                        onChange={(e) => {
                          const selectedPo = postOffices.find((po) => po.name === e.target.value);
                          if (!selectedPo) return;
                          const area = `${selectedPo.name}${selectedPo.block ? `, ${selectedPo.block}` : ""}`;
                          setFormState((p) => ({
                            ...p,
                            address: area,
                            city: selectedPo.district,
                            state: selectedPo.state,
                          }));
                        }}
                        className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                      >
                        <option value="">Select post office to fill address...</option>
                        {postOffices.map((po) => (
                          <option key={po.name} value={po.name}>
                            {po.name}
                            {po.block ? ` (${po.block})` : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : null}

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#374151]">
                      Address
                    </label>
                    <textarea
                      rows={2}
                      value={(formState.address as string) ?? ""}
                      onChange={(e) => setFormState((p) => ({ ...p, address: e.target.value }))}
                      placeholder="Enter business address"
                      className="w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                    />
                  </div>

                  <div className="flex justify-end pt-2">
                    <button
                      type="button"
                      disabled={saveMutation.isPending}
                      onClick={() => void handleSaveSection()}
                      className="h-10 rounded-full bg-[#104D45] px-6 text-sm font-semibold text-white hover:bg-[#0D4039] disabled:opacity-60"
                    >
                      {saveMutation.isPending ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </div>
              ) : null}

              {/* 2. Service Rates */}
              {selectedId === "service-rates" ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-2xl font-bold text-[#111827]">Service Rates</h2>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingRateId(null);
                        setRateVehicle("Car / LMV");
                        setRateFuel("Petrol");
                        setRateBs("All BS Norms");
                        setRateCharge("100");
                        setIsAddRateOpen(true);
                      }}
                      className="inline-flex h-10 items-center gap-2 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white hover:bg-[#0D4039]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add Rate</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium text-[#374151]">Centre</span>
                      <select
                        value={selectedRateCentreId}
                        onChange={(e) => setFormState((p) => ({ ...p, centreId: e.target.value }))}
                        className="h-10 rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#111827] outline-none focus:border-[#104D45]"
                      >
                        <option value="default">Organisation Default</option>
                        {centres.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    {selectedRateCentreId !== "default" && isCentreUsingOrgDefaults ? (
                      <span className="rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-medium text-[#166534]">
                        Using Organisation Default Rates
                      </span>
                    ) : null}
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[680px] text-left text-sm">
                      <thead>
                        <tr className="rounded-xl bg-[#F3F4F6]/80 text-xs font-semibold text-[#374151]">
                          <th className="rounded-l-xl px-4 py-3">Vehicle Category</th>
                          <th className="px-4 py-3">Fuel Type</th>
                          <th className="px-4 py-3">BS Standard</th>
                          <th className="px-4 py-3">Service Charge</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="rounded-r-xl px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F3F4F6]">
                        {rates.map((r) => (
                          <tr key={r.id}>
                            <td className="px-4 py-3 font-medium text-[#111827]">
                              {r.vehicleCategory}
                            </td>
                            <td className="px-4 py-3 text-[#4B5563]">{r.fuelType}</td>
                            <td className="px-4 py-3 text-[#4B5563]">{r.bsStandard}</td>
                            <td className="px-4 py-3 font-semibold text-[#111827]">₹{r.charge}</td>
                            <td className="px-4 py-3">
                              <span
                                className={cn(
                                  "rounded-full px-3 py-1 text-xs font-semibold",
                                  r.status === "Active"
                                    ? "bg-[#E5F9D4] text-[#166534]"
                                    : "bg-[#F3F4F6] text-[#4B5563]"
                                )}
                              >
                                {r.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center justify-end gap-2">
                                <ToggleSwitch
                                  checked={r.status === "Active"}
                                  onChange={(checked) => {
                                    const updated = rates.map((item) =>
                                      item.id === r.id
                                        ? {
                                            ...item,
                                            status: checked
                                              ? ("Active" as const)
                                              : ("Inactive" as const),
                                          }
                                        : item
                                    );
                                    persistRatesForSelection(updated);
                                  }}
                                  label={`Toggle ${r.vehicleCategory} ${r.fuelType}`}
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingRateId(r.id);
                                    setRateVehicle(r.vehicleCategory);
                                    setRateFuel(r.fuelType);
                                    setRateBs(r.bsStandard);
                                    setRateCharge(String(r.charge));
                                    setIsAddRateOpen(true);
                                  }}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] text-[#4B5563] hover:bg-[#F3F4F6]"
                                  title="Edit rate"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#F3F4F6] pt-4">
                    <span className="text-xs text-[#6B7280] italic">
                      Active rates auto-fill Test Fee in New PUC Entry
                    </span>
                    {selectedRateCentreId !== "default" ? (
                      <div className="flex items-center gap-3">
                        <span className="text-sm font-medium text-[#111827]">
                          Use organisation default rates
                        </span>
                        <ToggleSwitch
                          checked={isCentreUsingOrgDefaults}
                          onChange={(val) => {
                            const next = {
                              ...formState,
                              useOrgDefaultsByCentre: {
                                ...useOrgDefaultsByCentre,
                                [selectedRateCentreId]: val,
                              },
                              centreRates: val
                                ? centreRatesMap
                                : {
                                    ...centreRatesMap,
                                    [selectedRateCentreId]:
                                      centreRatesMap[selectedRateCentreId] ?? orgRates,
                                  },
                            };
                            setFormState(next);
                            void handleSaveSection(next);
                          }}
                          label="Use organisation default rates"
                        />
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : null}

              {/* 3. Renewal Reminders */}
              {selectedId === "renewal-reminders" ? (
                <div className="space-y-5">
                  <h2 className="text-2xl font-bold text-[#111827]">Renewal Reminders</h2>

                  <div className="flex items-center justify-between rounded-2xl border border-[#E5E7EB] p-4">
                    <div>
                      <div className="text-sm font-semibold text-[#111827]">
                        Enable renewal reminders
                      </div>
                      <p className="text-xs text-[#6B7280]">
                        Automatically send WhatsApp reminders to vehicle owners before their PUC
                        expires.
                      </p>
                    </div>
                    <ToggleSwitch
                      checked={Boolean(formState.enabled ?? true)}
                      onChange={(val) => setFormState((p) => ({ ...p, enabled: val }))}
                      label="Enable renewal reminders"
                    />
                  </div>

                  <div>
                    <div className="text-sm font-semibold text-[#111827]">Reminder intervals</div>
                    <p className="mb-2.5 text-xs text-[#6B7280]">
                      Choose when to send renewal reminders.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {["30 days before", "7 days before", "1 day before", "On expiry"].map(
                        (label) => {
                          const active = reminderIntervals.includes(label);
                          return (
                            <button
                              key={label}
                              type="button"
                              onClick={() => toggleInterval(label)}
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                                active
                                  ? "bg-[#E5F9D4] text-[#166534]"
                                  : "border border-[#E5E7EB] bg-white text-[#4B5563]"
                              )}
                            >
                              {active ? <Check className="h-3.5 w-3.5" /> : null}
                              <span>{label}</span>
                            </button>
                          );
                        }
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <div className="text-sm font-semibold text-[#111827]">
                        Language preference
                      </div>
                      <p className="text-xs text-[#6B7280]">
                        Select the language for renewal reminder messages.
                      </p>
                    </div>
                    <select
                      value={(formState.language as string) ?? "English"}
                      onChange={(e) => setFormState((p) => ({ ...p, language: e.target.value }))}
                      className="h-10 w-48 rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm text-[#111827] outline-none focus:border-[#104D45]"
                    >
                      <option value="English">English</option>
                      <option value="Malayalam">Malayalam</option>
                      <option value="Hindi">Hindi</option>
                      <option value="Tamil">Tamil</option>
                    </select>
                  </div>

                  <div>
                    <div className="text-sm font-semibold text-[#111827]">WhatsApp template</div>
                    <p className="mb-2 text-xs text-[#6B7280]">
                      Customize the message sent to vehicle owners via WhatsApp.
                    </p>
                    <textarea
                      rows={3}
                      value={
                        (formState.template as string) ??
                        "Hi [Name], your PUC for [RC Number] expires on [Expiry Date]. Please visit [Centre Name] for renewal."
                      }
                      onChange={(e) => setFormState((p) => ({ ...p, template: e.target.value }))}
                      className="w-full rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                    />
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#6B7280]">
                      <span>Available variables:</span>
                      {["[Name]", "[RC Number]", "[Expiry Date]", "[Centre Name]"].map((v) => (
                        <span
                          key={v}
                          className="rounded-full bg-[#E5F9D4] px-2.5 py-0.5 font-semibold text-[#166534]"
                        >
                          {v}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => toast.info("Test reminder queued for preview.")}
                      className="inline-flex h-10 items-center gap-2 rounded-full border border-[#104D45] px-4 text-sm font-semibold text-[#104D45] hover:bg-[#ECFDF5]"
                    >
                      <Send className="h-4 w-4" />
                      <span>Send test reminder</span>
                    </button>
                    <button
                      type="button"
                      disabled={saveMutation.isPending}
                      onClick={() => void handleSaveSection()}
                      className="h-10 rounded-full bg-[#104D45] px-6 text-sm font-semibold text-white hover:bg-[#0D4039] disabled:opacity-60"
                    >
                      {saveMutation.isPending ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </div>
              ) : null}

              {/* 4. Expense Categories */}
              {selectedId === "expense-categories" ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-2xl font-bold text-[#111827]">Expense Categories</h2>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCatId(null);
                        setNewCatName("");
                        setNewCatDesc("");
                        setIsAddCatOpen(true);
                      }}
                      className="inline-flex h-10 items-center gap-2 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white hover:bg-[#0D4039]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add Category</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative min-w-[220px] flex-1">
                      <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
                      <input
                        type="text"
                        value={catSearch}
                        onChange={(e) => setCatSearch(e.target.value)}
                        placeholder="Search categories"
                        className="h-10 w-full rounded-full border border-[#E5E7EB] bg-[#F9FAFB] pr-4 pl-10 text-sm outline-none focus:border-[#104D45] focus:bg-white"
                      />
                    </div>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#111827]"
                        >
                          <span>{catStatusFilter === "ALL" ? "Status" : catStatusFilter}</span>
                          <ChevronDown className="h-4 w-4 text-[#6B7280]" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => setCatStatusFilter("ALL")}>
                          All
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setCatStatusFilter("Active")}>
                          Active
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => setCatStatusFilter("Inactive")}>
                          Inactive
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="rounded-xl bg-[#F3F4F6]/80 text-xs font-semibold text-[#374151]">
                          <th className="rounded-l-xl px-4 py-3">Category</th>
                          <th className="px-4 py-3">Description</th>
                          <th className="px-4 py-3">Status</th>
                          <th className="rounded-r-xl px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F3F4F6]">
                        {filteredCategories.map((cat) => (
                          <tr key={cat.id}>
                            <td className="px-4 py-3 font-semibold text-[#111827]">{cat.name}</td>
                            <td className="px-4 py-3 text-[#4B5563]">{cat.description}</td>
                            <td className="px-4 py-3">
                              <span
                                className={cn(
                                  "rounded-full px-3 py-1 text-xs font-semibold",
                                  cat.status === "Active"
                                    ? "bg-[#E5F9D4] text-[#166534]"
                                    : "bg-[#F3F4F6] text-[#4B5563]"
                                )}
                              >
                                {cat.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center justify-end gap-2">
                                <ToggleSwitch
                                  checked={cat.status === "Active"}
                                  onChange={(checked) => {
                                    const updated = categories.map((item) =>
                                      item.id === cat.id
                                        ? {
                                            ...item,
                                            status: checked
                                              ? ("Active" as const)
                                              : ("Inactive" as const),
                                          }
                                        : item
                                    );
                                    const next = { ...formState, categories: updated };
                                    setFormState(next);
                                    void handleSaveSection(next);
                                  }}
                                  label={`Toggle ${cat.name}`}
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingCatId(cat.id);
                                    setNewCatName(cat.name);
                                    setNewCatDesc(cat.description);
                                    setIsAddCatOpen(true);
                                  }}
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] text-[#4B5563] hover:bg-[#F3F4F6]"
                                  title="Edit category"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ) : null}

              {/* 6. Payment Methods */}
              {selectedId === "payment-methods" ? (
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <h2 className="text-2xl font-bold text-[#111827]">Payment Methods</h2>
                    <span className="inline-flex items-center gap-2 rounded-full bg-[#E5F9D4] px-3.5 py-1.5 text-xs font-semibold text-[#166534]">
                      <Building2 className="h-3.5 w-3.5" />
                      All Centres
                    </span>
                  </div>

                  <div className="space-y-3">
                    {[
                      {
                        key: "cashEnabled",
                        title: "Cash",
                        desc: "Accept cash payments at the centre",
                        def: true,
                      },
                      {
                        key: "upiEnabled",
                        title: "UPI",
                        desc: `UPI ID: ${(formState.upiId as string) ?? "Not configured"}`,
                        def: true,
                      },
                      {
                        key: "cardEnabled",
                        title: "Card",
                        desc: "Accept debit and credit card payments",
                        def: true,
                      },
                      {
                        key: "bankEnabled",
                        title: "Bank Transfer",
                        desc: "Customer bank transfer (NEFT / IMPS / RTGS)",
                        def: false,
                      },
                    ].map((pm) => {
                      const enabled = Boolean(formState[pm.key] ?? pm.def);
                      return (
                        <div
                          key={pm.key}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] p-4"
                        >
                          <div>
                            <div className="text-sm font-bold text-[#111827]">{pm.title}</div>
                            <div className="text-xs text-[#6B7280]">{pm.desc}</div>
                          </div>
                          <div className="flex items-center gap-3">
                            <ToggleSwitch
                              checked={enabled}
                              onChange={(val) => setFormState((p) => ({ ...p, [pm.key]: val }))}
                              label={pm.title}
                            />
                            <span
                              className={cn(
                                "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                                enabled
                                  ? "bg-[#E5F9D4] text-[#166534]"
                                  : "bg-[#F3F4F6] text-[#6B7280]"
                              )}
                            >
                              {enabled ? "Enabled" : "Disabled"}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="space-y-3 rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-4">
                    <div className="text-sm font-bold text-[#111827]">UPI Configuration</div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs text-[#6B7280]">UPI ID</label>
                        <input
                          type="text"
                          value={(formState.upiId as string) ?? ""}
                          onChange={(e) => setFormState((p) => ({ ...p, upiId: e.target.value }))}
                          placeholder="centre@upi"
                          className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-[#6B7280]">
                          Account Display Name
                        </label>
                        <input
                          type="text"
                          value={
                            (formState.upiName as string) ??
                            settingsQuery.data?.organisation_name ??
                            ""
                          }
                          onChange={(e) => setFormState((p) => ({ ...p, upiName: e.target.value }))}
                          className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={saveMutation.isPending}
                      onClick={() => void handleSaveSection()}
                      className="h-10 rounded-full bg-[#104D45] px-6 text-sm font-semibold text-white hover:bg-[#0D4039] disabled:opacity-60"
                    >
                      {saveMutation.isPending ? "Saving..." : "Save Changes"}
                    </button>
                  </div>
                </div>
              ) : null}

              {/* 7. Account & Security */}
              {selectedId === "account-security" ? (
                <div className="space-y-5">
                  <h2 className="text-2xl font-bold text-[#111827]">Account &amp; Security</h2>

                  <form
                    onSubmit={handleSaveProfile}
                    className="space-y-4 rounded-2xl border border-[#E5E7EB] p-4"
                  >
                    <div className="text-sm font-bold text-[#111827]">My Profile</div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs text-[#6B7280]">Name</label>
                        <input
                          type="text"
                          value={profileName}
                          onChange={(e) => setProfileName(e.target.value)}
                          className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-[#6B7280]">Phone</label>
                        <input
                          type="tel"
                          value={profilePhone}
                          onChange={(e) => setProfilePhone(e.target.value)}
                          className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-[#6B7280]">Email</label>
                        <input
                          type="email"
                          value={profileEmail}
                          onChange={(e) => setProfileEmail(e.target.value)}
                          className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={updateProfileMutation.isPending}
                        className="h-10 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white hover:bg-[#0D4039]"
                      >
                        {updateProfileMutation.isPending ? "Saving..." : "Save Profile"}
                      </button>
                    </div>
                  </form>

                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5E7EB] p-4">
                    <div>
                      <div className="text-sm font-bold text-[#111827]">Password</div>
                      <div className="text-xs text-[#6B7280]">••••••••••••</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsPasswordModalOpen(true)}
                      className="h-9 rounded-full border border-[#104D45] px-4 text-xs font-semibold text-[#104D45] hover:bg-[#ECFDF5]"
                    >
                      Change Password
                    </button>
                  </div>

                  <div className="space-y-3 rounded-2xl border border-[#E5E7EB] p-4">
                    <div className="text-sm font-bold text-[#111827]">Active Sessions</div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5 text-sm font-medium text-[#111827]">
                        <Laptop className="h-4 w-4 text-[#4B5563]" />
                        <span>Current Browser Session</span>
                      </div>
                      <span className="rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]">
                        Current session
                      </span>
                    </div>
                  </div>
                </div>
              ) : null}

              {/* 8. Subscription */}
              {selectedId === "subscription" ? (
                <div className="space-y-5">
                  <h2 className="text-2xl font-bold text-[#111827]">Subscription</h2>

                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#C6EFA4] bg-[#E5F9D4]/60 p-5">
                    <div>
                      <div className="text-xs font-medium text-[#4B5563]">Current Plan</div>
                      <div className="mt-0.5 flex items-center gap-2.5">
                        <span className="text-2xl font-bold text-[#111827]">
                          {sub?.plan_name ?? "No Active Plan"}
                        </span>
                        {sub ? (
                          <span className="rounded-full bg-[#E5F9D4] px-3 py-0.5 text-xs font-semibold text-[#166534]">
                            {sub.status}
                          </span>
                        ) : null}
                      </div>
                      {sub ? (
                        <div className="mt-1.5 flex flex-wrap gap-4 text-xs text-[#4B5563]">
                          <span>
                            Renews / Expires: {sub.expires_at ? formatDate(sub.expires_at) : "—"}
                          </span>
                          <span>Billing Cycle: {sub.billing_cycle}</span>
                        </div>
                      ) : null}
                    </div>

                    <button
                      type="button"
                      onClick={() => toast.info("Contact platform support to renew or upgrade.")}
                      className="inline-flex h-10 items-center gap-2 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white hover:bg-[#0D4039]"
                    >
                      <RefreshCw className="h-4 w-4" />
                      <span>Renew Subscription</span>
                    </button>
                  </div>

                  {sub ? (
                    <div className="space-y-4 rounded-2xl border border-[#E5E7EB] p-4">
                      <div className="text-sm font-bold text-[#111827]">Usage</div>
                      <div>
                        <div className="mb-1 flex justify-between text-xs font-medium">
                          <span>Centres</span>
                          <span>
                            {sub.centres_used} / {sub.centres_limit}
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
                          <div
                            className="h-full rounded-full bg-[#9EE647]"
                            style={{
                              width: `${Math.min(100, (sub.centres_used / Math.max(1, sub.centres_limit)) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                      <div>
                        <div className="mb-1 flex justify-between text-xs font-medium">
                          <span>Staff</span>
                          <span>
                            {sub.staff_used} / {sub.staff_limit}
                          </span>
                        </div>
                        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
                          <div
                            className="h-full rounded-full bg-[#9EE647]"
                            style={{
                              width: `${Math.min(100, (sub.staff_used / Math.max(1, sub.staff_limit)) * 100)}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* 9. Data & Export */}
              {selectedId === "data-export" ? (
                <div className="space-y-5">
                  <h2 className="text-2xl font-bold text-[#111827]">Data &amp; Export</h2>

                  <div className="space-y-4 rounded-2xl border border-[#E5E7EB] p-4">
                    <div className="text-sm font-bold text-[#111827]">Export records</div>
                    <div className="flex flex-wrap gap-4">
                      {["PUC Records", "Renewals", "Income & Expenses", "Staff", "Centres"].map(
                        (label) => (
                          <label
                            key={label}
                            className="flex cursor-pointer items-center gap-2 text-sm text-[#111827]"
                          >
                            <input
                              type="checkbox"
                              checked={exportTypes.includes(label)}
                              onChange={() =>
                                setExportTypes((prev) =>
                                  prev.includes(label)
                                    ? prev.filter((item) => item !== label)
                                    : [...prev, label]
                                )
                              }
                              className="h-4 w-4 rounded border-[#D1D5DB]"
                            />
                            <span>{label}</span>
                          </label>
                        )
                      )}
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={isExporting}
                        onClick={() => void handleExportRecords()}
                        className="h-10 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white hover:bg-[#0D4039] disabled:opacity-60"
                      >
                        {isExporting ? "Exporting..." : "Export Records"}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#E5E7EB] p-4">
                    <div>
                      <div className="text-sm font-bold text-[#111827]">Request account data</div>
                      <p className="text-xs text-[#6B7280]">
                        Request a copy of your organisation data.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toast.info("Account data archive request submitted.")}
                      className="h-9 rounded-full border border-[#104D45] px-4 text-xs font-semibold text-[#104D45] hover:bg-[#ECFDF5]"
                    >
                      Request Data
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      {/* Add / Edit Service Rate Modal */}
      <Dialog
        open={isAddRateOpen}
        onOpenChange={(open) => {
          setIsAddRateOpen(open);
          if (!open) setEditingRateId(null);
        }}
      >
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>{editingRateId ? "Edit Service Rate" : "Add Service Rate"}</DialogTitle>
            <DialogDescription>
              Configure PUC service charge for a vehicle and fuel category.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#374151]">
                Vehicle Category
              </label>
              <select
                value={rateVehicle}
                onChange={(e) => setRateVehicle(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm"
              >
                <option value="Two Wheeler">Two Wheeler</option>
                <option value="Three Wheeler">Three Wheeler</option>
                <option value="Car / LMV">Car / LMV</option>
                <option value="Light Commercial Vehicle">Light Commercial Vehicle</option>
                <option value="Heavy Vehicle">Heavy Vehicle</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#374151]">Fuel Type</label>
              <select
                value={rateFuel}
                onChange={(e) => setRateFuel(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm"
              >
                <option value="Petrol">Petrol</option>
                <option value="Diesel">Diesel</option>
                <option value="CNG">CNG</option>
                <option value="LPG">LPG</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#374151]">BS Standard</label>
              <select
                value={rateBs}
                onChange={(e) => setRateBs(e.target.value)}
                className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-white px-3 text-sm"
              >
                <option value="All BS Norms">All BS Norms</option>
                <option value="BS VI">BS VI</option>
                <option value="BS IV">BS IV</option>
                <option value="BS III">BS III</option>
                <option value="BS II">BS II</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[#374151]">Charge (₹)</label>
              <input
                type="number"
                min="0"
                value={rateCharge}
                onChange={(e) => setRateCharge(e.target.value)}
                placeholder="Charge (₹)"
                className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm"
              />
            </div>
          </div>
          <DialogFooter>
            <button
              type="button"
              onClick={() => {
                const parsedCharge = Math.max(0, Number(rateCharge) || 0);
                const updated: ServiceRateRow[] = editingRateId
                  ? rates.map((item) =>
                      item.id === editingRateId
                        ? {
                            ...item,
                            vehicleCategory: rateVehicle,
                            fuelType: rateFuel,
                            bsStandard: rateBs,
                            charge: parsedCharge,
                          }
                        : item
                    )
                  : [
                      ...rates,
                      {
                        id: `r-${Date.now()}`,
                        vehicleCategory: rateVehicle,
                        fuelType: rateFuel,
                        bsStandard: rateBs,
                        charge: parsedCharge,
                        status: "Active",
                      },
                    ];
                persistRatesForSelection(updated);
                setEditingRateId(null);
                setIsAddRateOpen(false);
              }}
              className="h-10 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white"
            >
              {editingRateId ? "Update Rate" : "Save Rate"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add / Edit Expense Category Modal */}
      <Dialog
        open={isAddCatOpen}
        onOpenChange={(open) => {
          setIsAddCatOpen(open);
          if (!open) setEditingCatId(null);
        }}
      >
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>
              {editingCatId ? "Edit Expense Category" : "Add Expense Category"}
            </DialogTitle>
            <DialogDescription>
              Add or update a category for centre expense tracking.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <input
              type="text"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="Category name"
              className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm"
            />
            <input
              type="text"
              value={newCatDesc}
              onChange={(e) => setNewCatDesc(e.target.value)}
              placeholder="Description"
              className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm"
            />
          </div>
          <DialogFooter>
            <button
              type="button"
              onClick={() => {
                if (!newCatName.trim()) return;
                const updated: ExpenseCategoryRow[] = editingCatId
                  ? categories.map((item) =>
                      item.id === editingCatId
                        ? {
                            ...item,
                            name: newCatName.trim(),
                            description: newCatDesc.trim() || "Custom category",
                          }
                        : item
                    )
                  : [
                      ...categories,
                      {
                        id: `c-${Date.now()}`,
                        name: newCatName.trim(),
                        description: newCatDesc.trim() || "Custom category",
                        status: "Active",
                      },
                    ];
                const next = { ...formState, categories: updated };
                setFormState(next);
                void handleSaveSection(next);
                setEditingCatId(null);
                setNewCatName("");
                setNewCatDesc("");
                setIsAddCatOpen(false);
              }}
              className="h-10 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white"
            >
              {editingCatId ? "Update Category" : "Save Category"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Change Password Modal */}
      <Dialog open={isPasswordModalOpen} onOpenChange={setIsPasswordModalOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Change Password</DialogTitle>
            <DialogDescription>Enter your current password and a new password.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleChangePassword} className="space-y-3">
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm"
            />
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="New password (min 8 chars)"
              className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm"
            />
            <DialogFooter>
              <button
                type="submit"
                disabled={isChangingPassword}
                className="h-10 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white disabled:opacity-60"
              >
                {isChangingPassword ? "Updating..." : "Update Password"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
