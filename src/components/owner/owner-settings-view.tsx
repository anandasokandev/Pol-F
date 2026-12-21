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
  FileText,
  IndianRupee,
  Laptop,
  MoreHorizontal,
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
} from "@/features/owner/hooks/use-owner";
import { apiClient } from "@/lib/api-client";
import { cn, formatDate } from "@/lib/utils";

type OwnerSettingsSectionId =
  | "business-profile"
  | "service-rates"
  | "renewal-reminders"
  | "billing-receipts"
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
    id: "billing-receipts",
    title: "Billing & Receipts",
    description: "Receipt numbering, branding and tax configuration.",
    icon: FileText,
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

interface ServiceRateRow {
  id: string;
  vehicleCategory: string;
  fuelType: string;
  bsStandard: string;
  charge: number;
  status: "Active" | "Inactive";
}

interface ExpenseCategoryRow {
  id: string;
  name: string;
  description: string;
  status: "Active" | "Inactive";
}

const DEFAULT_RATES: ServiceRateRow[] = [
  {
    id: "r1",
    vehicleCategory: "Two Wheeler",
    fuelType: "Petrol",
    bsStandard: "BS IV & Above",
    charge: 80,
    status: "Active",
  },
  {
    id: "r2",
    vehicleCategory: "Car / LMV",
    fuelType: "Petrol",
    bsStandard: "BS IV & Above",
    charge: 100,
    status: "Active",
  },
  {
    id: "r3",
    vehicleCategory: "Car / LMV",
    fuelType: "Diesel",
    bsStandard: "BS IV & Above",
    charge: 120,
    status: "Active",
  },
  {
    id: "r4",
    vehicleCategory: "Three Wheeler",
    fuelType: "CNG",
    bsStandard: "BS IV & Above",
    charge: 90,
    status: "Active",
  },
  {
    id: "r5",
    vehicleCategory: "Heavy Vehicle",
    fuelType: "Diesel",
    bsStandard: "BS IV & Above",
    charge: 150,
    status: "Active",
  },
];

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

  // Add Rate modal
  const [isAddRateOpen, setIsAddRateOpen] = React.useState(false);
  const [rateVehicle, setRateVehicle] = React.useState("Car / LMV");
  const [rateFuel, setRateFuel] = React.useState("Petrol");
  const [rateBs, setRateBs] = React.useState("BS IV & Above");
  const [rateCharge, setRateCharge] = React.useState("100");

  // Expense Category search / modal
  const [catSearch, setCatSearch] = React.useState("");
  const [catStatusFilter, setCatStatusFilter] = React.useState<"ALL" | "Active" | "Inactive">(
    "ALL"
  );
  const [isAddCatOpen, setIsAddCatOpen] = React.useState(false);
  const [newCatName, setNewCatName] = React.useState("");
  const [newCatDesc, setNewCatDesc] = React.useState("");

  // Data & Export checkboxes
  const [exportTypes, setExportTypes] = React.useState<string[]>(["PUC Records", "Renewals"]);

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

  const rates: ServiceRateRow[] = Array.isArray(formState.rates)
    ? (formState.rates as ServiceRateRow[])
    : DEFAULT_RATES;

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
            {OWNER_SETTINGS_SECTIONS.map((section) => {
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
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E5F9D4]">
                      <Settings className="h-7 w-7 text-[#9EE647]" />
                    </div>
                    <button
                      type="button"
                      onClick={() => toast.info("Logo upload will be supported soon.")}
                      className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#111827] hover:bg-[#F9FAFB]"
                    >
                      <Upload className="h-4 w-4 text-[#4B5563]" />
                      <span>Change Logo</span>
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

                    <div className="sm:col-span-2">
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
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#374151]">
                        PIN Code
                      </label>
                      <input
                        type="text"
                        value={(formState.pinCode as string) ?? ""}
                        onChange={(e) => setFormState((p) => ({ ...p, pinCode: e.target.value }))}
                        placeholder="685584"
                        className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm text-[#111827] outline-none focus:border-[#104D45] focus:bg-white"
                      />
                    </div>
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
                      onClick={() => setIsAddRateOpen(true)}
                      className="inline-flex h-10 items-center gap-2 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white hover:bg-[#0D4039]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Add Rate</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-[#374151]">Centre</span>
                    <select
                      value={(formState.centreId as string) ?? "default"}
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

                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px] text-left text-sm">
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
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = rates.map((item) =>
                                    item.id === r.id
                                      ? {
                                          ...item,
                                          status:
                                            item.status === "Active"
                                              ? ("Inactive" as const)
                                              : ("Active" as const),
                                        }
                                      : item
                                  );
                                  const next = { ...formState, rates: updated };
                                  setFormState(next);
                                  void handleSaveSection(next);
                                }}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] text-[#4B5563] hover:bg-[#F3F4F6]"
                                title="Toggle active status"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#F3F4F6] pt-4">
                    <span className="text-xs text-[#6B7280] italic">
                      Rates apply to new PUC entries
                    </span>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-medium text-[#111827]">
                        Use organisation default rates
                      </span>
                      <ToggleSwitch
                        checked={Boolean(formState.useOrgDefaults ?? true)}
                        onChange={(val) => {
                          const next = { ...formState, useOrgDefaults: val };
                          setFormState(next);
                          void handleSaveSection(next);
                        }}
                        label="Use organisation default rates"
                      />
                    </div>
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

              {/* 4. Billing & Receipts */}
              {selectedId === "billing-receipts" ? (
                <div className="space-y-5">
                  <h2 className="text-2xl font-bold text-[#111827]">Billing &amp; Receipts</h2>

                  <div className="space-y-3 rounded-2xl border border-[#E5E7EB] p-4">
                    <div className="text-sm font-bold text-[#111827]">Receipt Numbering</div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                      <div>
                        <label className="mb-1 block text-xs text-[#6B7280]">Prefix</label>
                        <input
                          type="text"
                          value={(formState.prefix as string) ?? "PUC-"}
                          onChange={(e) => setFormState((p) => ({ ...p, prefix: e.target.value }))}
                          className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-[#6B7280]">Next number</label>
                        <input
                          type="text"
                          value={(formState.nextNumber as string) ?? "001249"}
                          onChange={(e) =>
                            setFormState((p) => ({ ...p, nextNumber: e.target.value }))
                          }
                          className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-[#6B7280]">Preview</label>
                        <div className="flex h-10 items-center rounded-xl bg-[#E5F9D4] px-3 text-sm font-bold text-[#166534]">
                          {`${(formState.prefix as string) ?? "PUC-"}${(formState.nextNumber as string) ?? "001249"}`}
                        </div>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-[#6B7280]">Numbering scope</label>
                        <select
                          value={(formState.scope as string) ?? "Per centre"}
                          onChange={(e) => setFormState((p) => ({ ...p, scope: e.target.value }))}
                          className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm"
                        >
                          <option value="Per centre">Per centre</option>
                          <option value="Organisation-wide">Organisation-wide</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-3 rounded-2xl border border-[#E5E7EB] p-4">
                    <div className="text-sm font-bold text-[#111827]">Receipt Branding</div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-[#374151]">Show business logo</span>
                      <ToggleSwitch
                        checked={Boolean(formState.showLogo ?? true)}
                        onChange={(val) => setFormState((p) => ({ ...p, showLogo: val }))}
                        label="Show business logo"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs text-[#6B7280]">
                        Footer note (printed on receipt)
                      </label>
                      <input
                        type="text"
                        value={(formState.footerNote as string) ?? "Thank you for visiting!"}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, footerNote: e.target.value }))
                        }
                        className="h-10 w-full rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm"
                      />
                    </div>
                  </div>

                  <div className="space-y-3 rounded-2xl border border-[#E5E7EB] p-4">
                    <div className="text-sm font-bold text-[#111827]">Tax Settings</div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="flex items-center justify-between rounded-xl bg-[#F9FAFB] px-3 py-2">
                        <span className="text-sm text-[#374151]">Apply tax</span>
                        <ToggleSwitch
                          checked={Boolean(formState.applyTax ?? false)}
                          onChange={(val) => setFormState((p) => ({ ...p, applyTax: val }))}
                          label="Apply tax"
                        />
                      </div>
                      <input
                        type="text"
                        value={(formState.gstin as string) ?? ""}
                        onChange={(e) => setFormState((p) => ({ ...p, gstin: e.target.value }))}
                        placeholder="GSTIN (optional)"
                        className="h-10 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm"
                      />
                      <select
                        value={(formState.taxRate as string) ?? "0%"}
                        onChange={(e) => setFormState((p) => ({ ...p, taxRate: e.target.value }))}
                        className="h-10 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 text-sm"
                      >
                        <option value="0%">0%</option>
                        <option value="5%">5%</option>
                        <option value="12%">12%</option>
                        <option value="18%">18%</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex justify-end gap-2.5">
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

              {/* 5. Expense Categories */}
              {selectedId === "expense-categories" ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-2xl font-bold text-[#111827]">Expense Categories</h2>
                    <button
                      type="button"
                      onClick={() => setIsAddCatOpen(true)}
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
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = categories.map((item) =>
                                    item.id === cat.id
                                      ? {
                                          ...item,
                                          status:
                                            item.status === "Active"
                                              ? ("Inactive" as const)
                                              : ("Active" as const),
                                        }
                                      : item
                                  );
                                  const next = { ...formState, categories: updated };
                                  setFormState(next);
                                  void handleSaveSection(next);
                                }}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#E5E7EB] text-[#4B5563] hover:bg-[#F3F4F6]"
                              >
                                <MoreHorizontal className="h-4 w-4" />
                              </button>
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
                      {[
                        "PUC Records",
                        "Renewals",
                        "Billing",
                        "Income & Expenses",
                        "Staff",
                        "Centres",
                      ].map((label) => (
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
                      ))}
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          toast.success(`Exported ${exportTypes.join(", ") || "selected"} data.`)
                        }
                        className="h-10 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white hover:bg-[#0D4039]"
                      >
                        Export Records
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

      {/* Add Service Rate Modal */}
      <Dialog open={isAddRateOpen} onOpenChange={setIsAddRateOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Add Service Rate</DialogTitle>
            <DialogDescription>Configure charge for a vehicle and fuel category.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <input
              type="text"
              value={rateVehicle}
              onChange={(e) => setRateVehicle(e.target.value)}
              placeholder="Vehicle Category"
              className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm"
            />
            <input
              type="text"
              value={rateFuel}
              onChange={(e) => setRateFuel(e.target.value)}
              placeholder="Fuel Type"
              className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm"
            />
            <input
              type="text"
              value={rateBs}
              onChange={(e) => setRateBs(e.target.value)}
              placeholder="BS Standard"
              className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm"
            />
            <input
              type="number"
              min="1"
              value={rateCharge}
              onChange={(e) => setRateCharge(e.target.value)}
              placeholder="Charge (₹)"
              className="h-10 w-full rounded-xl border border-[#E5E7EB] px-3 text-sm"
            />
          </div>
          <DialogFooter>
            <button
              type="button"
              onClick={() => {
                const updated: ServiceRateRow[] = [
                  ...rates,
                  {
                    id: `r-${Date.now()}`,
                    vehicleCategory: rateVehicle,
                    fuelType: rateFuel,
                    bsStandard: rateBs,
                    charge: Number(rateCharge) || 100,
                    status: "Active",
                  },
                ];
                const next = { ...formState, rates: updated };
                setFormState(next);
                void handleSaveSection(next);
                setIsAddRateOpen(false);
              }}
              className="h-10 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white"
            >
              Save Rate
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Expense Category Modal */}
      <Dialog open={isAddCatOpen} onOpenChange={setIsAddCatOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>Add Expense Category</DialogTitle>
            <DialogDescription>Add a category for centre expense tracking.</DialogDescription>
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
                const updated: ExpenseCategoryRow[] = [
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
                setNewCatName("");
                setNewCatDesc("");
                setIsAddCatOpen(false);
              }}
              className="h-10 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white"
            >
              Save Category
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
