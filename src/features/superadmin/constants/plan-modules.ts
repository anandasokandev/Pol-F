import type { PlanModule } from "@/features/superadmin/types/superadmin.types";

export const DEFAULT_PLAN_MODULES: PlanModule[] = [
  {
    id: "puc_testing",
    name: "PUC Testing & Certificates",
    description: "Core pollution test entry, certificates, and register",
    enabled: true,
  },
  {
    id: "customers",
    name: "Customer & Vehicle CRM",
    description: "Customer directory and vehicle history tracking",
    enabled: true,
  },
  {
    id: "renewals",
    name: "Renewals & Follow-ups",
    description: "Automated expiry tracking and renewal reminders",
    enabled: true,
  },
  {
    id: "finance",
    name: "Finance & Billing",
    description: "Cashbook, daily collections, and invoices",
    enabled: true,
  },
  {
    id: "reports",
    name: "Reports & Analytics",
    description: "Centre-wise performance and revenue reports",
    enabled: true,
  },
  {
    id: "insurance",
    name: "Insurance Module",
    description: "Motor insurance enquiries, policies, and renewals",
    enabled: false,
  },
];
