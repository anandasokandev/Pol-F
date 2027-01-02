"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { superAdminService } from "@/features/superadmin/services/superadmin.service";
import type {
  CentreCreatePayload,
  OrganisationCreatePayload,
  PlanCreatePayload,
  PlanUpdatePayload,
  SetOrganisationPasswordPayload,
} from "@/features/superadmin/types/superadmin.types";

export const superAdminKeys = {
  all: ["superadmin"] as const,
  overview: () => [...superAdminKeys.all, "overview"] as const,
  reports: (plan?: string) => [...superAdminKeys.all, "reports", plan ?? "All Plans"] as const,
  organisations: (params: Record<string, unknown>) =>
    [...superAdminKeys.all, "organisations", params] as const,
  centres: (params: Record<string, unknown>) => [...superAdminKeys.all, "centres", params] as const,
  centreDetail: (code: string) => [...superAdminKeys.all, "centre", code] as const,
  subscriptions: (params: Record<string, unknown>) =>
    [...superAdminKeys.all, "subscriptions", params] as const,
  subscriptionDetail: (id: string) => [...superAdminKeys.all, "subscription", id] as const,
  plans: (params: Record<string, unknown>) => [...superAdminKeys.all, "plans", params] as const,
  planDetail: (id: string) => [...superAdminKeys.all, "plan", id] as const,
  settings: () => [...superAdminKeys.all, "settings"] as const,
};

export function useSuperAdminOverview() {
  return useQuery({
    queryKey: superAdminKeys.overview(),
    queryFn: ({ signal }) => superAdminService.getOverview(signal),
  });
}

export function useSuperAdminReports(plan?: string) {
  return useQuery({
    queryKey: superAdminKeys.reports(plan),
    queryFn: ({ signal }) => superAdminService.getReports(plan, signal),
  });
}

export function useOrganisations(params: {
  page?: number;
  page_size?: number;
  search?: string;
  status?: string;
  plan?: string;
}) {
  return useQuery({
    queryKey: superAdminKeys.organisations(params),
    queryFn: ({ signal }) => superAdminService.listOrganisations(params, signal),
  });
}

export function useCreateOrganisation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: OrganisationCreatePayload) =>
      superAdminService.createOrganisation(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: superAdminKeys.all });
      toast.success("Organisation created.");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useUpdateOrganisation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: {
        name?: string;
        owner_name?: string;
        owner_phone?: string;
        owner_email?: string | null;
      };
    }) => superAdminService.updateOrganisation(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: superAdminKeys.all });
      toast.success("Organisation updated.");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useToggleOrganisationStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, suspend }: { id: string; suspend: boolean }) =>
      suspend
        ? superAdminService.suspendOrganisation(id)
        : superAdminService.reactivateOrganisation(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: superAdminKeys.all });
      toast.success("Organisation status updated.");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useSetOrganisationPassword() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: SetOrganisationPasswordPayload }) =>
      superAdminService.setOrganisationPassword(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: superAdminKeys.all });
      toast.success("Owner login password saved.");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useCentres(params: {
  page?: number;
  page_size?: number;
  search?: string;
  status?: string;
  organisation?: string;
  district?: string;
}) {
  return useQuery({
    queryKey: superAdminKeys.centres(params),
    queryFn: ({ signal }) => superAdminService.listCentres(params, signal),
  });
}

export function useCentreDetail(code: string) {
  return useQuery({
    queryKey: superAdminKeys.centreDetail(code),
    queryFn: ({ signal }) => superAdminService.getCentre(code, signal),
    enabled: Boolean(code),
  });
}

export function useCreateCentre() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CentreCreatePayload) => superAdminService.createCentre(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: superAdminKeys.all });
      toast.success("Centre created.");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useUpdateCentre() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: {
        name?: string;
        district?: string;
        address?: string;
        phone?: string;
        insurance_enabled?: boolean;
      };
    }) => superAdminService.updateCentre(id, payload),
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: superAdminKeys.all });
      toast.success(
        updated.insurance_enabled
          ? `Insurance enabled for ${updated.name}.`
          : `Insurance disabled for ${updated.name}.`
      );
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useToggleCentreAccess() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ code, restrict }: { code: string; restrict: boolean }) =>
      restrict ? superAdminService.restrictCentre(code) : superAdminService.restoreCentre(code),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: superAdminKeys.all });
      toast.success("Centre access updated.");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useSubscriptions(params: {
  page?: number;
  page_size?: number;
  search?: string;
  status?: string;
  plan?: string;
  billing_cycle?: string;
}) {
  return useQuery({
    queryKey: superAdminKeys.subscriptions(params),
    queryFn: ({ signal }) => superAdminService.listSubscriptions(params, signal),
  });
}

export function useSubscriptionDetail(id: string) {
  return useQuery({
    queryKey: superAdminKeys.subscriptionDetail(id),
    queryFn: ({ signal }) => superAdminService.getSubscription(id, signal),
    enabled: Boolean(id),
  });
}

export function useRenewSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => superAdminService.renewSubscription(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: superAdminKeys.all });
      toast.success("Subscription renewed.");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useCancelSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => superAdminService.cancelSubscription(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: superAdminKeys.all });
      toast.success("Subscription cancelled.");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useExtendSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, days }: { id: string; days: number }) =>
      superAdminService.extendSubscription(id, days),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: superAdminKeys.all });
      toast.success("Subscription validity extended.");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useChangeSubscriptionPlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: {
        plan_id: string;
        billing_cycle?: "Monthly" | "Yearly";
        purchased_centres?: number;
        payment_amount?: number;
        payment_reference?: string;
        refund_difference?: boolean;
      };
    }) => superAdminService.changeSubscriptionPlan(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: superAdminKeys.all });
      toast.success("Subscription plan updated.");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useCreateSubscription() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: {
      organisation_id: string;
      plan_id: string;
      billing_cycle?: "Monthly" | "Yearly";
      duration_days?: number;
      grace_period_days?: number;
      is_trial?: boolean;
      purchased_centres?: number;
    }) => superAdminService.createSubscription(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: superAdminKeys.all });
      toast.success("Subscription assigned.");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useRecordSubscriptionPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: { amount: number; reference: string } }) =>
      superAdminService.recordSubscriptionPayment(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: superAdminKeys.all });
      toast.success("Payment recorded.");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function usePlans(params: { search?: string; status?: string; billing_cycle?: string }) {
  return useQuery({
    queryKey: superAdminKeys.plans(params),
    queryFn: ({ signal }) => superAdminService.listPlans(params, signal),
  });
}

export function usePlanDetail(id: string) {
  return useQuery({
    queryKey: superAdminKeys.planDetail(id),
    queryFn: ({ signal }) => superAdminService.getPlan(id, signal),
    enabled: Boolean(id),
  });
}

export function useCreatePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: PlanCreatePayload) => superAdminService.createPlan(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: superAdminKeys.all });
      toast.success("Plan created.");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useUpdatePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: PlanUpdatePayload }) =>
      superAdminService.updatePlan(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: superAdminKeys.all });
      toast.success("Plan saved.");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useArchivePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => superAdminService.archivePlan(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: superAdminKeys.all });
      toast.success("Plan archived.");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function useRestorePlan() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => superAdminService.restorePlan(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: superAdminKeys.all });
      toast.success("Plan restored.");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}

export function usePlatformSettings() {
  return useQuery({
    queryKey: superAdminKeys.settings(),
    queryFn: ({ signal }) => superAdminService.listSettings(signal),
  });
}

export function useSavePlatformSetting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ sectionKey, data }: { sectionKey: string; data: Record<string, unknown> }) =>
      superAdminService.saveSetting(sectionKey, data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: superAdminKeys.settings() });
      toast.success("Settings saved.");
    },
    onError: (err: Error) => toast.error(err.message),
  });
}
