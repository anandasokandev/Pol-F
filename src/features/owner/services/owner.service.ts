import type {
  CustomerCreatePayload,
  CustomerItem,
  CustomerListParams,
  CustomerListResponse,
  CustomerUpdatePayload,
  DailyClosingConfirmPayload,
  DailyClosingSummary,
  FinanceTransaction,
  FinanceTransactionCreatePayload,
  InsuranceAiQueryResponse,
  InsuranceActivityCreatePayload,
  InsuranceEnquiry,
  InsuranceEnquiryCreatePayload,
  InsuranceEnquiryUpdatePayload,
  InsuranceOverviewResponse,
  InsurancePolicy,
  InsurancePolicyCreatePayload,
  InsurancePolicyUpdatePayload,
  OwnerCentreCreatePayload,
  OwnerCentreDetail,
  OwnerCentreListResponse,
  OwnerCentreUpdatePayload,
  OwnerFinanceOverviewResponse,
  OwnerLogoUploadResponse,
  OwnerOverviewResponse,
  OwnerProfileUpdatePayload,
  OwnerReportsResponse,
  OwnerSettingSection,
  OwnerSettingsBundleResponse,
  OwnerStaffCreatePayload,
  OwnerStaffListResponse,
  OwnerStaffMember,
  OwnerStaffUpdatePayload,
  OwnerSubscriptionStatus,
  PincodeLookupResponse,
  PolicyOcrExtractResponse,
  PucOcrExtractResponse,
  PucPhoneLookupResponse,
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
    params?: { centreId?: string; period?: string; dateFrom?: string; dateTo?: string },
    signal?: AbortSignal
  ): Promise<OwnerOverviewResponse> {
    const res = await apiClient.get<SuccessResponse<OwnerOverviewResponse>>("/owner/overview", {
      params: {
        ...(params?.centreId && params.centreId !== "all" ? { centre_id: params.centreId } : {}),
        ...(params?.period ? { period: params.period } : {}),
        ...(params?.period === "custom" && params?.dateFrom ? { date_from: params.dateFrom } : {}),
        ...(params?.period === "custom" && params?.dateTo ? { date_to: params.dateTo } : {}),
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
    payload: {
      followup_status?: RenewalFollowupStatus;
      notes?: string | null;
      next_followup_at?: string | null;
    }
  ): Promise<RenewalItem> {
    const res = await apiClient.patch<SuccessResponse<RenewalItem>>(
      `/owner/renewals/${recordId}/followup`,
      payload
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

  async uploadBusinessLogo(file: File): Promise<OwnerLogoUploadResponse> {
    const formData = new FormData();
    formData.append("file", file);
    const res = await apiClient.post<SuccessResponse<OwnerLogoUploadResponse>>(
      "/owner/settings/logo",
      formData,
      {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      }
    );
    return res.data.data;
  },

  async lookupPincode(pincode: string, signal?: AbortSignal): Promise<PincodeLookupResponse> {
    const res = await apiClient.get<SuccessResponse<PincodeLookupResponse>>(
      `/owner/pincode/${encodeURIComponent(pincode)}`,
      { signal }
    );
    return res.data.data;
  },

  async getSubscriptionStatus(signal?: AbortSignal): Promise<OwnerSubscriptionStatus> {
    const res = await apiClient.get<SuccessResponse<OwnerSubscriptionStatus>>(
      "/owner/subscription-status",
      { signal }
    );
    return res.data.data;
  },

  async lookupPucByPhone(phone: string, signal?: AbortSignal): Promise<PucPhoneLookupResponse> {
    const res = await apiClient.get<SuccessResponse<PucPhoneLookupResponse>>(
      "/owner/puc-records/lookup-by-phone",
      {
        params: { phone },
        signal,
      }
    );
    return res.data.data;
  },

  async extractPucCertificate(file: File): Promise<PucOcrExtractResponse> {
    const formData = new FormData();
    formData.append("file", file);
    const res = await apiClient.post<SuccessResponse<PucOcrExtractResponse>>(
      "/owner/puc-records/ocr",
      formData,
      {
        headers: { "Content-Type": undefined },
        timeout: 60_000,
      }
    );
    return res.data.data;
  },

  async getInsuranceOverview(
    params: { centre_id?: string },
    signal?: AbortSignal
  ): Promise<InsuranceOverviewResponse> {
    const res = await apiClient.get<SuccessResponse<InsuranceOverviewResponse>>(
      "/owner/insurance",
      {
        params: {
          ...(params.centre_id && params.centre_id !== "all"
            ? { centre_id: params.centre_id }
            : {}),
        },
        signal,
      }
    );
    return res.data.data;
  },

  async createInsuranceEnquiry(payload: InsuranceEnquiryCreatePayload): Promise<InsuranceEnquiry> {
    const res = await apiClient.post<SuccessResponse<InsuranceEnquiry>>(
      "/owner/insurance/enquiries",
      payload
    );
    return res.data.data;
  },

  async updateInsuranceEnquiryStatus(
    enquiryId: string,
    payload: InsuranceEnquiryUpdatePayload
  ): Promise<InsuranceEnquiry> {
    const res = await apiClient.patch<SuccessResponse<InsuranceEnquiry>>(
      `/owner/insurance/enquiries/${enquiryId}/status`,
      payload
    );
    return res.data.data;
  },

  async addEnquiryActivity(
    enquiryId: string,
    payload: InsuranceActivityCreatePayload
  ): Promise<InsuranceEnquiry> {
    const res = await apiClient.post<SuccessResponse<InsuranceEnquiry>>(
      `/owner/insurance/enquiries/${enquiryId}/activities`,
      payload
    );
    return res.data.data;
  },

  async uploadEnquiryQuotation(enquiryId: string, file: File): Promise<InsuranceEnquiry> {
    const formData = new FormData();
    formData.append("file", file);
    const res = await apiClient.post<SuccessResponse<InsuranceEnquiry>>(
      `/owner/insurance/enquiries/${enquiryId}/quotations`,
      formData,
      {
        headers: { "Content-Type": undefined },
      }
    );
    return res.data.data;
  },

  async createInsurancePolicy(payload: InsurancePolicyCreatePayload): Promise<InsurancePolicy> {
    const res = await apiClient.post<SuccessResponse<InsurancePolicy>>(
      "/owner/insurance/policies",
      payload
    );
    return res.data.data;
  },

  async updateInsurancePolicy(
    policyId: string,
    payload: InsurancePolicyUpdatePayload
  ): Promise<InsurancePolicy> {
    const res = await apiClient.patch<SuccessResponse<InsurancePolicy>>(
      `/owner/insurance/policies/${policyId}`,
      payload
    );
    return res.data.data;
  },

  async uploadPolicyDocument(policyId: string, file: File): Promise<InsurancePolicy> {
    const formData = new FormData();
    formData.append("file", file);
    const res = await apiClient.post<SuccessResponse<InsurancePolicy>>(
      `/owner/insurance/policies/${policyId}/document`,
      formData,
      {
        headers: { "Content-Type": undefined },
      }
    );
    return res.data.data;
  },

  async extractPolicyOcr(file: File): Promise<PolicyOcrExtractResponse> {
    const formData = new FormData();
    formData.append("file", file);
    const res = await apiClient.post<SuccessResponse<PolicyOcrExtractResponse>>(
      "/owner/insurance/policies/ocr",
      formData,
      {
        headers: { "Content-Type": undefined },
        timeout: 60_000,
      }
    );
    return res.data.data;
  },

  async bulkAssignInsuranceRenewals(payload: {
    policy_ids: string[];
    assigned_to?: string;
    staff_names?: string[];
  }): Promise<{ assigned_count: number }> {
    const res = await apiClient.post<SuccessResponse<{ assigned_count: number }>>(
      "/owner/insurance/renewals/bulk-assign",
      payload
    );
    return res.data.data;
  },

  async askInsuranceAi(payload: {
    question: string;
    centre_id?: string | null;
  }): Promise<InsuranceAiQueryResponse> {
    const res = await apiClient.post<SuccessResponse<InsuranceAiQueryResponse>>(
      "/owner/insurance/ai-query",
      payload
    );
    return res.data.data;
  },
};
