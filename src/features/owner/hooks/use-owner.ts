"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ownerService } from "@/features/owner/services/owner.service";
import type {
  BillCollectPayload,
  BillCreatePayload,
  BillListParams,
  CustomerCreatePayload,
  CustomerListParams,
  CustomerUpdatePayload,
  DailyClosingConfirmPayload,
  FinanceTransactionCreatePayload,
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
  overview: (centreId?: string, period?: string) =>
    [...ownerKeys.all, "overview", centreId ?? "all", period ?? "this_month"] as const,
  records: (params: PucRecordListParams) => [...ownerKeys.all, "records", params] as const,
  centres: (params: { search?: string; status?: string }) =>
    [...ownerKeys.all, "centres", params] as const,
  staff: (params: { search?: string; role?: string; centre_id?: string; status?: string }) =>
    [...ownerKeys.all, "staff", params] as const,
  reports: (params: { centre_id?: string; date_range?: string; group_by?: string }) =>
    [...ownerKeys.all, "reports", params] as const,
  finance: (params: { centre_id?: string; closing_date?: string }) =>
    [...ownerKeys.all, "finance", params] as const,
  bills: (params: BillListParams) => [...ownerKeys.all, "bills", params] as const,
  customers: (params: CustomerListParams) => [...ownerKeys.all, "customers", params] as const,
  renewals: (params: RenewalListParams) => [...ownerKeys.all, "renewals", params] as const,
  settings: () => [...ownerKeys.all, "settings"] as const,
};

export function useOwnerOverview(centreId?: string, period?: string) {
  return useQuery({
    queryKey: ownerKeys.overview(centreId, period),
    queryFn: ({ signal }) => ownerService.getOverview({ centreId, period }, signal),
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

export function usePucRecords(params: PucRecordListParams) {
  return useQuery({
    queryKey: ownerKeys.records(params),
    queryFn: ({ signal }) => ownerService.listPucRecords(params, signal),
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

export function useOwnerBills(params: BillListParams) {
  return useQuery({
    queryKey: ownerKeys.bills(params),
    queryFn: ({ signal }) => ownerService.listBills(params, signal),
  });
}

export function useCreateBill() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: BillCreatePayload) => ownerService.createBill(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.all });
      toast.success("Bill created successfully.");
    },
    onError: (err: unknown) => {
      const message = err instanceof Error && err.message ? err.message : "Failed to create bill.";
      toast.error(message);
    },
  });
}

export function useCollectBill() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ billId, payload }: { billId: string; payload: BillCollectPayload }) =>
      ownerService.collectBill(billId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.all });
      toast.success("Payment collected.");
    },
    onError: (err: unknown) => {
      const message =
        err instanceof Error && err.message ? err.message : "Failed to collect payment.";
      toast.error(message);
    },
  });
}

export function useVoidBill() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (billId: string) => ownerService.voidBill(billId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ownerKeys.all });
      toast.success("Bill voided.");
    },
    onError: (err: unknown) => {
      const message = err instanceof Error && err.message ? err.message : "Failed to void bill.";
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
    }: {
      recordId: string;
      followupStatus: RenewalFollowupStatus;
    }) => ownerService.updateRenewalFollowup(recordId, followupStatus),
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
