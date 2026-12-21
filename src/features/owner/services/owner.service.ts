import type {
  BillCollectPayload,
  BillCreatePayload,
  BillItem,
  BillListParams,
  BillListResponse,
  CustomerCreatePayload,
  CustomerItem,
  CustomerListParams,
  CustomerListResponse,
  CustomerUpdatePayload,
  DailyClosingConfirmPayload,
  DailyClosingSummary,
  FinanceTransaction,
  FinanceTransactionCreatePayload,
  OwnerCentreCreatePayload,
  OwnerCentreDetail,
  OwnerCentreListResponse,
  OwnerCentreUpdatePayload,
  OwnerFinanceOverviewResponse,
  OwnerOverviewResponse,
  OwnerProfileUpdatePayload,
  OwnerReportsResponse,
  OwnerSettingSection,
  OwnerSettingsBundleResponse,
  OwnerStaffCreatePayload,
  OwnerStaffListResponse,
  OwnerStaffMember,
  OwnerStaffUpdatePayload,
  PucRecordCreatePayload,
  PucRecordListParams,
  PucRecordListResponse,
  PucRecordResponse,
  RenewalFollowupStatus,
  RenewalItem,
  RenewalListParams,
  RenewalListResponse,
} from "@/features/owner/types/owner.types";
import { apiClient } from "@/lib/api-client";
import type { SuccessResponse } from "@/types/api";

export const ownerService = {
  async getOverview(
    params?: { centreId?: string; period?: string },
    signal?: AbortSignal
  ): Promise<OwnerOverviewResponse> {
    const res = await apiClient.get<SuccessResponse<OwnerOverviewResponse>>("/owner/overview", {
      params: {
        ...(params?.centreId && params.centreId !== "all" ? { centre_id: params.centreId } : {}),
        ...(params?.period ? { period: params.period } : {}),
      },
      signal,
    });
    return res.data.data;
  },

  async createPucRecord(payload: PucRecordCreatePayload): Promise<PucRecordResponse> {
    const res = await apiClient.post<SuccessResponse<PucRecordResponse>>(
      "/owner/puc-records",
      payload
    );
    return res.data.data;
  },

  async listPucRecords(
    params: PucRecordListParams,
    signal?: AbortSignal
  ): Promise<PucRecordListResponse> {
    const res = await apiClient.get<SuccessResponse<PucRecordListResponse>>("/owner/puc-records", {
      params: {
        ...(params.search?.trim() ? { search: params.search.trim() } : {}),
        ...(params.centre_id && params.centre_id !== "all" ? { centre_id: params.centre_id } : {}),
        ...(params.status && params.status !== "ALL" ? { status: params.status } : {}),
        ...(params.date_range && params.date_range !== "all"
          ? { date_range: params.date_range }
          : {}),
        page: params.page ?? 1,
        page_size: params.page_size ?? 10,
      },
      signal,
    });
    return res.data.data;
  },

  async deletePucRecord(recordId: string): Promise<void> {
    await apiClient.delete(`/owner/puc-records/${recordId}`);
  },

  async listCentres(
    params: { search?: string; status?: string },
    signal?: AbortSignal
  ): Promise<OwnerCentreListResponse> {
    const res = await apiClient.get<SuccessResponse<OwnerCentreListResponse>>("/owner/centres", {
      params: {
        ...(params.search?.trim() ? { search: params.search.trim() } : {}),
        ...(params.status && params.status !== "ALL" ? { status: params.status } : {}),
      },
      signal,
    });
    return res.data.data;
  },

  async createCentre(payload: OwnerCentreCreatePayload): Promise<OwnerCentreDetail> {
    const res = await apiClient.post<SuccessResponse<OwnerCentreDetail>>("/owner/centres", payload);
    return res.data.data;
  },

  async updateCentre(
    centreId: string,
    payload: OwnerCentreUpdatePayload
  ): Promise<OwnerCentreDetail> {
    const res = await apiClient.patch<SuccessResponse<OwnerCentreDetail>>(
      `/owner/centres/${centreId}`,
      payload
    );
    return res.data.data;
  },

  async updateCentreStatus(
    centreId: string,
    status: "Active" | "Inactive"
  ): Promise<OwnerCentreDetail> {
    const res = await apiClient.patch<SuccessResponse<OwnerCentreDetail>>(
      `/owner/centres/${centreId}/status`,
      { status }
    );
    return res.data.data;
  },

  async listStaff(
    params: { search?: string; role?: string; centre_id?: string; status?: string },
    signal?: AbortSignal
  ): Promise<OwnerStaffListResponse> {
    const res = await apiClient.get<SuccessResponse<OwnerStaffListResponse>>("/owner/staff", {
      params: {
        ...(params.search?.trim() ? { search: params.search.trim() } : {}),
        ...(params.role && params.role !== "ALL" ? { role: params.role } : {}),
        ...(params.centre_id && params.centre_id !== "all" ? { centre_id: params.centre_id } : {}),
        ...(params.status && params.status !== "ALL" ? { status: params.status } : {}),
      },
      signal,
    });
    return res.data.data;
  },

  async createStaff(payload: OwnerStaffCreatePayload): Promise<OwnerStaffMember> {
    const res = await apiClient.post<SuccessResponse<OwnerStaffMember>>("/owner/staff", payload);
    return res.data.data;
  },

  async updateStaff(
    staffUserId: string,
    payload: OwnerStaffUpdatePayload
  ): Promise<OwnerStaffMember> {
    const res = await apiClient.patch<SuccessResponse<OwnerStaffMember>>(
      `/owner/staff/${staffUserId}`,
      payload
    );
    return res.data.data;
  },

  async updateStaffStatus(
    staffUserId: string,
    status: "Active" | "Inactive"
  ): Promise<OwnerStaffMember> {
    const res = await apiClient.patch<SuccessResponse<OwnerStaffMember>>(
      `/owner/staff/${staffUserId}/status`,
      { status }
    );
    return res.data.data;
  },

  async getReports(
    params: { centre_id?: string; date_range?: string; group_by?: string },
    signal?: AbortSignal
  ): Promise<OwnerReportsResponse> {
    const res = await apiClient.get<SuccessResponse<OwnerReportsResponse>>("/owner/reports", {
      params: {
        ...(params.centre_id && params.centre_id !== "all" ? { centre_id: params.centre_id } : {}),
        ...(params.date_range && params.date_range !== "all"
          ? { date_range: params.date_range }
          : {}),
        ...(params.group_by ? { group_by: params.group_by } : {}),
      },
      signal,
    });
    return res.data.data;
  },

  async getFinanceOverview(
    params: { centre_id?: string; closing_date?: string },
    signal?: AbortSignal
  ): Promise<OwnerFinanceOverviewResponse> {
    const res = await apiClient.get<SuccessResponse<OwnerFinanceOverviewResponse>>(
      "/owner/finance",
      {
        params: {
          ...(params.centre_id && params.centre_id !== "all"
            ? { centre_id: params.centre_id }
            : {}),
          ...(params.closing_date ? { closing_date: params.closing_date } : {}),
        },
        signal,
      }
    );
    return res.data.data;
  },

  async createFinanceTransaction(
    payload: FinanceTransactionCreatePayload
  ): Promise<FinanceTransaction> {
    const res = await apiClient.post<SuccessResponse<FinanceTransaction>>(
      "/owner/finance/transactions",
      payload
    );
    return res.data.data;
  },

  async deleteFinanceTransaction(txId: string): Promise<void> {
    await apiClient.delete(`/owner/finance/transactions/${txId}`);
  },

  async confirmDailyClosing(payload: DailyClosingConfirmPayload): Promise<DailyClosingSummary> {
    const res = await apiClient.post<SuccessResponse<DailyClosingSummary>>(
      "/owner/finance/daily-closing",
      payload
    );
    return res.data.data;
  },

  async listBills(params: BillListParams, signal?: AbortSignal): Promise<BillListResponse> {
    const res = await apiClient.get<SuccessResponse<BillListResponse>>("/owner/bills", {
      params: {
        ...(params.search?.trim() ? { search: params.search.trim() } : {}),
        ...(params.centre_id && params.centre_id !== "all" ? { centre_id: params.centre_id } : {}),
        ...(params.status && params.status !== "ALL" ? { status: params.status } : {}),
        ...(params.payment_mode && params.payment_mode !== "ALL"
          ? { payment_mode: params.payment_mode }
          : {}),
        ...(params.date_range && params.date_range !== "all"
          ? { date_range: params.date_range }
          : {}),
        page: params.page ?? 1,
        page_size: params.page_size ?? 10,
      },
      signal,
    });
    return res.data.data;
  },

  async createBill(payload: BillCreatePayload): Promise<BillItem> {
    const res = await apiClient.post<SuccessResponse<BillItem>>("/owner/bills", payload);
    return res.data.data;
  },

  async collectBill(billId: string, payload: BillCollectPayload): Promise<BillItem> {
    const res = await apiClient.post<SuccessResponse<BillItem>>(
      `/owner/bills/${billId}/collect`,
      payload
    );
    return res.data.data;
  },

  async voidBill(billId: string): Promise<BillItem> {
    const res = await apiClient.patch<SuccessResponse<BillItem>>(`/owner/bills/${billId}/void`);
    return res.data.data;
  },

  async listCustomers(
    params: CustomerListParams,
    signal?: AbortSignal
  ): Promise<CustomerListResponse> {
    const res = await apiClient.get<SuccessResponse<CustomerListResponse>>("/owner/customers", {
      params: {
        ...(params.search?.trim() ? { search: params.search.trim() } : {}),
        ...(params.customer_type && params.customer_type !== "ALL"
          ? { customer_type: params.customer_type }
          : {}),
        ...(params.centre_id && params.centre_id !== "all" ? { centre_id: params.centre_id } : {}),
        ...(params.consent && params.consent !== "ALL" ? { consent: params.consent } : {}),
        page: params.page ?? 1,
        page_size: params.page_size ?? 10,
      },
      signal,
    });
    return res.data.data;
  },

  async createCustomer(payload: CustomerCreatePayload): Promise<CustomerItem> {
    const res = await apiClient.post<SuccessResponse<CustomerItem>>("/owner/customers", payload);
    return res.data.data;
  },

  async updateCustomer(customerId: string, payload: CustomerUpdatePayload): Promise<CustomerItem> {
    const res = await apiClient.patch<SuccessResponse<CustomerItem>>(
      `/owner/customers/${customerId}`,
      payload
    );
    return res.data.data;
  },

  async listRenewals(
    params: RenewalListParams,
    signal?: AbortSignal
  ): Promise<RenewalListResponse> {
    const res = await apiClient.get<SuccessResponse<RenewalListResponse>>("/owner/renewals", {
      params: {
        bucket: params.bucket ?? "due_today",
        ...(params.search?.trim() ? { search: params.search.trim() } : {}),
        ...(params.centre_id && params.centre_id !== "all" ? { centre_id: params.centre_id } : {}),
        ...(params.vehicle_type && params.vehicle_type !== "ALL"
          ? { vehicle_type: params.vehicle_type }
          : {}),
        ...(params.followup_status && params.followup_status !== "ALL"
          ? { followup_status: params.followup_status }
          : {}),
        page: params.page ?? 1,
        page_size: params.page_size ?? 10,
      },
      signal,
    });
    return res.data.data;
  },

  async updateRenewalFollowup(
    recordId: string,
    followupStatus: RenewalFollowupStatus
  ): Promise<RenewalItem> {
    const res = await apiClient.patch<SuccessResponse<RenewalItem>>(
      `/owner/renewals/${recordId}/followup`,
      { followup_status: followupStatus }
    );
    return res.data.data;
  },

  async getSettingsBundle(signal?: AbortSignal): Promise<OwnerSettingsBundleResponse> {
    const res = await apiClient.get<SuccessResponse<OwnerSettingsBundleResponse>>(
      "/owner/settings",
      { signal }
    );
    return res.data.data;
  },

  async saveSettingSection(
    sectionKey: string,
    data: Record<string, unknown>
  ): Promise<OwnerSettingSection> {
    const res = await apiClient.put<SuccessResponse<OwnerSettingSection>>(
      `/owner/settings/${sectionKey}`,
      { data }
    );
    return res.data.data;
  },

  async updateProfile(payload: OwnerProfileUpdatePayload): Promise<OwnerProfileUpdatePayload> {
    const res = await apiClient.patch<SuccessResponse<OwnerProfileUpdatePayload>>(
      "/owner/settings/profile",
      payload
    );
    return res.data.data;
  },
};
