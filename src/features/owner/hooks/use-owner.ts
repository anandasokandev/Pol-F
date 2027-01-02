"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ownerService } from "@/features/owner/services/owner.service";
import type {
  CustomerCreatePayload,
  CustomerListParams,
  CustomerUpdatePayload,
  DailyClosingConfirmPayload,
  FinanceTransactionCreatePayload,
  InsuranceActivityCreatePayload,
  InsuranceEnquiryCreatePayload,
  InsuranceEnquiryUpdatePayload,
  InsurancePolicyCreatePayload,
  InsurancePolicyUpdatePayload,
  OwnerCentreCreatePayload,
  OwnerCentreUpdatePayload,
  OwnerProfileUpdatePayload,
  OwnerStaffCreatePayload,
  OwnerStaffUpdatePayload,
  PucRecordCreatePayload,
  PucRecordListParams,
  RenewalFollowupStatus,
  RenewalListParams,
} from "@/features/owner/types/owner.types";

export const ownerKeys = {
  all: ["owner"] as const,
  subscriptionStatus: () => [...ownerKeys.all, "subscription-status"] as const,
  overview: (centreId?: string, period?: string, dateFrom?: string, dateTo?: string) =>
    [
      ...ownerKeys.all,
      "overview",
      centreId ?? "all",
      period ?? "this_month",
      dateFrom ?? "",
      dateTo ?? "",
    ] as const,
  records: (params: PucRecordListParams) => [...ownerKeys.all, "records", params] as const,
  centres: (params: { search?: string; status?: string }) =>
    [...ownerKeys.all, "centres", params] as const,
  staff: (params: { search?: string; role?: string; centre_id?: string; status?: string }) =>
    [...ownerKeys.all, "staff", params] as const,
  reports: (params: { centre_id?: string; date_range?: string; group_by?: string }) =>
    [...ownerKeys.all, "reports", params] as const,
  finance: (params: { centre_id?: string; closing_date?: string }) =>
    [...ownerKeys.all, "finance", params] as const,
  customers: (params: CustomerListParams) => [...ownerKeys.all, "customers", params] as const,
  renewals: (params: RenewalListParams) => [...ownerKeys.all, "renewals", params] as const,
  settings: () => [...ownerKeys.all, "settings"] as const,
  phoneLookup: (digits: string) => [...ownerKeys.all, "phone-lookup", digits] as const,
  insurance: (centreId?: string) => [...ownerKeys.all, "insurance", centreId ?? "all"] as const,
};

export function useOwnerOverview(
  centreId?: string,
  period?: string,
  dateFrom?: string,
  dateTo?: string
) {
  return useQuery({
    queryKey: ownerKeys.overview(centreId, period, dateFrom, dateTo),
    queryFn: ({ signal }) =>
      ownerService.getOverview({ centreId, period, dateFrom, dateTo }, signal),
  });
}

export function useCreatePucRecord() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: PucRecordCreatePayload) => ownerService.createPucRecord(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.all });
      toast.success("PUC record saved successfully.");
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error && err.message ? err.message : "Failed to save PUC record.";
      toast.error(message);
    },
  });
}

export function usePucRecords(params: PucRecordListParams, enabled = true) {
  return useQuery({
    queryKey: ownerKeys.records(params),
    queryFn: ({ signal }) => ownerService.listPucRecords(params, signal),
    enabled,
  });
}

export function useDeletePucRecord() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (recordId: string) => ownerService.deletePucRecord(recordId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.all });
      toast.success("PUC record deleted.");
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error && err.message ? err.message : "Failed to delete PUC record.";
      toast.error(message);
    },
  });
}

export function useOwnerCentres(params: { search?: string; status?: string }) {
  return useQuery({
    queryKey: ownerKeys.centres(params),
    queryFn: ({ signal }) => ownerService.listCentres(params, signal),
  });
}

export function useCreateOwnerCentre() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: OwnerCentreCreatePayload) => ownerService.createCentre(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.all });
      toast.success("Centre created successfully.");
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error && err.message ? err.message : "Failed to create centre.";
      toast.error(message);
    },
  });
}

export function useUpdateOwnerCentre() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ centreId, payload }: { centreId: string; payload: OwnerCentreUpdatePayload }) =>
      ownerService.updateCentre(centreId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.all });
      toast.success("Centre updated successfully.");
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error && err.message ? err.message : "Failed to update centre.";
      toast.error(message);
    },
  });
}

export function useUpdateOwnerCentreStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ centreId, status }: { centreId: string; status: "Active" | "Inactive" }) =>
      ownerService.updateCentreStatus(centreId, status),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.all });
      toast.success(updated.status === "Active" ? "Centre activated." : "Centre deactivated.");
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error && err.message ? err.message : "Failed to update centre status.";
      toast.error(message);
    },
  });
}

export function useOwnerStaff(params: {
  search?: string;
  role?: string;
  centre_id?: string;
  status?: string;
}) {
  return useQuery({
    queryKey: ownerKeys.staff(params),
    queryFn: ({ signal }) => ownerService.listStaff(params, signal),
  });
}

export function useCreateOwnerStaff() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: OwnerStaffCreatePayload) => ownerService.createStaff(payload),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.all });
      toast.success(
        created.status === "Invited"
          ? "Staff invitation recorded."
          : "Staff member added successfully."
      );
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error && err.message ? err.message : "Failed to add staff member.";
      toast.error(message);
    },
  });
}

export function useUpdateOwnerStaff() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      staffUserId,
      payload,
    }: {
      staffUserId: string;
      payload: OwnerStaffUpdatePayload;
    }) => ownerService.updateStaff(staffUserId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.all });
      toast.success("Staff member updated successfully.");
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error && err.message ? err.message : "Failed to update staff member.";
      toast.error(message);
    },
  });
}

export function useUpdateOwnerStaffStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ staffUserId, status }: { staffUserId: string; status: "Active" | "Inactive" }) =>
      ownerService.updateStaffStatus(staffUserId, status),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.all });
      toast.success(
        updated.status === "Active" ? "Staff account activated." : "Staff account deactivated."
      );
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error && err.message ? err.message : "Failed to update staff status.";
      toast.error(message);
    },
  });
}

export function useOwnerReports(params: {
  centre_id?: string;
  date_range?: string;
  group_by?: string;
}) {
  return useQuery({
    queryKey: ownerKeys.reports(params),
    queryFn: ({ signal }) => ownerService.getReports(params, signal),
  });
}

export function useOwnerFinance(params: { centre_id?: string; closing_date?: string }) {
  return useQuery({
    queryKey: ownerKeys.finance(params),
    queryFn: ({ signal }) => ownerService.getFinanceOverview(params, signal),
  });
}

export function useCreateFinanceTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: FinanceTransactionCreatePayload) =>
      ownerService.createFinanceTransaction(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.all });
      toast.success("Transaction saved.");
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error && err.message ? err.message : "Failed to save transaction.";
      toast.error(message);
    },
  });
}

export function useDeleteFinanceTransaction() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (txId: string) => ownerService.deleteFinanceTransaction(txId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.all });
      toast.success("Transaction deleted.");
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error && err.message ? err.message : "Failed to delete transaction.";
      toast.error(message);
    },
  });
}

export function useConfirmDailyClosing() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: DailyClosingConfirmPayload) => ownerService.confirmDailyClosing(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.all });
      toast.success("Daily closing confirmed.");
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error && err.message ? err.message : "Failed to confirm daily closing.";
      toast.error(message);
    },
  });
}

export function useOwnerCustomers(params: CustomerListParams) {
  return useQuery({
    queryKey: ownerKeys.customers(params),
    queryFn: ({ signal }) => ownerService.listCustomers(params, signal),
  });
}

export function useCreateCustomer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CustomerCreatePayload) => ownerService.createCustomer(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.all });
      toast.success("Customer added successfully.");
    },
    onError: (err: unknown) => {
      const message = err instanceof Error && err.message ? err.message : "Failed to add customer.";
      toast.error(message);
    },
  });
}

export function useUpdateCustomer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ customerId, payload }: { customerId: string; payload: CustomerUpdatePayload }) =>
      ownerService.updateCustomer(customerId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.all });
      toast.success("Customer updated successfully.");
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error && err.message ? err.message : "Failed to update customer.";
      toast.error(message);
    },
  });
}

export function useOwnerRenewals(params: RenewalListParams) {
  return useQuery({
    queryKey: ownerKeys.renewals(params),
    queryFn: ({ signal }) => ownerService.listRenewals(params, signal),
  });
}

export function useUpdateRenewalFollowup() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      recordId,
      followupStatus,
      notes,
      next_followup_at,
    }: {
      recordId: string;
      followupStatus?: RenewalFollowupStatus;
      notes?: string | null;
      next_followup_at?: string | null;
    }) =>
      ownerService.updateRenewalFollowup(recordId, {
        ...(followupStatus !== undefined ? { followup_status: followupStatus } : {}),
        ...(notes !== undefined ? { notes } : {}),
        ...(next_followup_at !== undefined ? { next_followup_at } : {}),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.all });
      toast.success("Follow-up status updated.");
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error && err.message ? err.message : "Failed to update follow-up status.";
      toast.error(message);
    },
  });
}

export function useOwnerSettings() {
  return useQuery({
    queryKey: ownerKeys.settings(),
    queryFn: ({ signal }) => ownerService.getSettingsBundle(signal),
  });
}

export function useSaveOwnerSetting() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ sectionKey, data }: { sectionKey: string; data: Record<string, unknown> }) =>
      ownerService.saveSettingSection(sectionKey, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.settings() });
      toast.success("Settings saved successfully.");
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error && err.message ? err.message : "Failed to save settings.";
      toast.error(message);
    },
  });
}

export function useUpdateOwnerProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: OwnerProfileUpdatePayload) => ownerService.updateProfile(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["auth"] });
      toast.success("Profile updated successfully.");
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error && err.message ? err.message : "Failed to update profile.";
      toast.error(message);
    },
  });
}

export function usePucPhoneLookup(phone: string) {
  const digits = phone.replace(/\D/g, "");
  const last10 = digits.length >= 10 ? digits.slice(-10) : "";

  return useQuery({
    queryKey: ownerKeys.phoneLookup(last10),
    queryFn: ({ signal }) => ownerService.lookupPucByPhone(last10, signal),
    enabled: last10.length === 10,
    staleTime: 30_000,
  });
}

export function useExtractPucOcr() {
  return useMutation({
    mutationFn: (file: File) => ownerService.extractPucCertificate(file),
    onError: (err: unknown) => {
      const message =
        err instanceof Error && err.message ? err.message : "Failed to extract certificate.";
      toast.error(message);
    },
  });
}

export function useOwnerInsurance(centreId?: string) {
  return useQuery({
    queryKey: ownerKeys.insurance(centreId),
    queryFn: ({ signal }) => ownerService.getInsuranceOverview({ centre_id: centreId }, signal),
  });
}

export function useCreateInsuranceEnquiry() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: InsuranceEnquiryCreatePayload) =>
      ownerService.createInsuranceEnquiry(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.all });
      toast.success("Insurance enquiry saved.");
    },
    onError: (err: unknown) => {
      const message = err instanceof Error && err.message ? err.message : "Failed to save enquiry.";
      toast.error(message);
    },
  });
}

export function useUpdateInsuranceEnquiryStatus() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      enquiryId,
      ...payload
    }: { enquiryId: string } & InsuranceEnquiryUpdatePayload) =>
      ownerService.updateInsuranceEnquiryStatus(enquiryId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.all });
      toast.success("Enquiry updated.");
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error && err.message ? err.message : "Failed to update enquiry.";
      toast.error(message);
    },
  });
}

export function useAddEnquiryActivity() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      enquiryId,
      payload,
    }: {
      enquiryId: string;
      payload: InsuranceActivityCreatePayload;
    }) => ownerService.addEnquiryActivity(enquiryId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.all });
      toast.success("Activity recorded.");
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error && err.message ? err.message : "Failed to record activity.";
      toast.error(message);
    },
  });
}

export function useUploadEnquiryQuotation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ enquiryId, file }: { enquiryId: string; file: File }) =>
      ownerService.uploadEnquiryQuotation(enquiryId, file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.all });
      toast.success("Quotation attached.");
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error && err.message ? err.message : "Failed to attach quotation.";
      toast.error(message);
    },
  });
}

export function useCreateInsurancePolicy() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: InsurancePolicyCreatePayload) =>
      ownerService.createInsurancePolicy(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.all });
      toast.success("Insurance policy saved.");
    },
    onError: (err: unknown) => {
      const message = err instanceof Error && err.message ? err.message : "Failed to save policy.";
      toast.error(message);
    },
  });
}

export function useUpdateInsurancePolicy() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      policyId,
      payload,
    }: {
      policyId: string;
      payload: InsurancePolicyUpdatePayload;
    }) => ownerService.updateInsurancePolicy(policyId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.all });
      toast.success("Policy updated.");
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error && err.message ? err.message : "Failed to update policy.";
      toast.error(message);
    },
  });
}

export function useUploadPolicyDocument() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ policyId, file }: { policyId: string; file: File }) =>
      ownerService.uploadPolicyDocument(policyId, file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.all });
      toast.success("Policy document uploaded.");
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error && err.message ? err.message : "Failed to upload policy document.";
      toast.error(message);
    },
  });
}

export function useExtractPolicyOcr() {
  return useMutation({
    mutationFn: (file: File) => ownerService.extractPolicyOcr(file),
    onError: (err: unknown) => {
      const message =
        err instanceof Error && err.message ? err.message : "Failed to scan policy document.";
      toast.error(message);
    },
  });
}

export function useBulkAssignInsuranceRenewals() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { policy_ids: string[]; assigned_to?: string; staff_names?: string[] }) =>
      ownerService.bulkAssignInsuranceRenewals(payload),
    onSuccess: (data) => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.all });
      toast.success(`Assigned ${data.assigned_count} renewal(s) successfully.`);
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error && err.message ? err.message : "Failed to assign renewals.";
      toast.error(message);
    },
  });
}

export function useAskInsuranceAi() {
  return useMutation({
    mutationFn: (payload: { question: string; centre_id?: string | null }) =>
      ownerService.askInsuranceAi(payload),
    onError: (err: unknown) => {
      const message =
        err instanceof Error && err.message ? err.message : "Unable to get AI response right now.";
      toast.error(message);
    },
  });
}

export function useOwnerSubscriptionStatus(enabled = true) {
  return useQuery({
    queryKey: ownerKeys.subscriptionStatus(),
    queryFn: ({ signal }) => ownerService.getSubscriptionStatus(signal),
    enabled,
    staleTime: 60_000,
  });
}

export function useUploadBusinessLogo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (file: File) => ownerService.uploadBusinessLogo(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.settings() });
      toast.success("Business logo uploaded.");
    },
    onError: (err: unknown) => {
      const message = err instanceof Error && err.message ? err.message : "Failed to upload logo.";
      toast.error(message);
    },
  });
}
