import type {
  CentreCreatePayload,
  CentreDetail,
  CentreListResponse,
  CentreSummary,
  OrganisationCreatePayload,
  OrganisationListResponse,
  OrganisationSummary,
  OverviewResponse,
  PlanCreatePayload,
  PlanListResponse,
  PlanRecord,
  PlanUpdatePayload,
  PlatformSettingSection,
  ReportsResponse,
  SetOrganisationPasswordPayload,
  SubscriptionDetail,
  SubscriptionListResponse,
} from "@/features/superadmin/types/superadmin.types";
import { apiClient } from "@/lib/api-client";
import type { SuccessResponse } from "@/types/api";

export const superAdminService = {
  async getOverview(signal?: AbortSignal): Promise<OverviewResponse> {
    const res = await apiClient.get<SuccessResponse<OverviewResponse>>("/superadmin/overview", {
      signal,
    });
    return res.data.data;
  },

  async getReports(plan?: string, signal?: AbortSignal): Promise<ReportsResponse> {
    const res = await apiClient.get<SuccessResponse<ReportsResponse>>("/superadmin/reports", {
      params: plan && plan !== "All Plans" ? { plan } : undefined,
      signal,
    });
    return res.data.data;
  },

  async listOrganisations(
    params: { page?: number; page_size?: number; search?: string; status?: string; plan?: string },
    signal?: AbortSignal
  ): Promise<OrganisationListResponse> {
    const res = await apiClient.get<OrganisationListResponse>("/superadmin/organisations", {
      params,
      signal,
    });
    return res.data;
  },

  async createOrganisation(payload: OrganisationCreatePayload): Promise<OrganisationSummary> {
    const res = await apiClient.post<SuccessResponse<OrganisationSummary>>(
      "/superadmin/organisations",
      payload
    );
    return res.data.data;
  },

  async updateOrganisation(
    id: string,
    payload: {
      name?: string;
      owner_name?: string;
      owner_phone?: string;
      owner_email?: string | null;
    }
  ): Promise<OrganisationSummary> {
    const res = await apiClient.patch<SuccessResponse<OrganisationSummary>>(
      `/superadmin/organisations/${id}`,
      payload
    );
    return res.data.data;
  },

  async suspendOrganisation(id: string): Promise<OrganisationSummary> {
    const res = await apiClient.post<SuccessResponse<OrganisationSummary>>(
      `/superadmin/organisations/${id}/suspend`
    );
    return res.data.data;
  },

  async reactivateOrganisation(id: string): Promise<OrganisationSummary> {
    const res = await apiClient.post<SuccessResponse<OrganisationSummary>>(
      `/superadmin/organisations/${id}/reactivate`
    );
    return res.data.data;
  },

  async setOrganisationPassword(
    id: string,
    payload: SetOrganisationPasswordPayload
  ): Promise<OrganisationSummary> {
    const res = await apiClient.post<SuccessResponse<OrganisationSummary>>(
      `/superadmin/organisations/${id}/set-password`,
      payload
    );
    return res.data.data;
  },

  async listCentres(
    params: {
      page?: number;
      page_size?: number;
      search?: string;
      status?: string;
      organisation?: string;
      district?: string;
    },
    signal?: AbortSignal
  ): Promise<CentreListResponse> {
    const res = await apiClient.get<CentreListResponse>("/superadmin/centres", {
      params,
      signal,
    });
    return res.data;
  },

  async getCentre(code: string, signal?: AbortSignal): Promise<CentreDetail> {
    const res = await apiClient.get<SuccessResponse<CentreDetail>>(`/superadmin/centres/${code}`, {
      signal,
    });
    return res.data.data;
  },

  async createCentre(payload: CentreCreatePayload): Promise<CentreSummary> {
    const res = await apiClient.post<SuccessResponse<CentreSummary>>(
      "/superadmin/centres",
      payload
    );
    return res.data.data;
  },

  async updateCentre(
    id: string,
    payload: {
      name?: string;
      district?: string;
      address?: string;
      phone?: string;
      insurance_enabled?: boolean;
    }
  ): Promise<CentreSummary> {
    const res = await apiClient.patch<SuccessResponse<CentreSummary>>(
      `/superadmin/centres/${id}`,
      payload
    );
    return res.data.data;
  },

  async restrictCentre(code: string): Promise<CentreSummary> {
    const res = await apiClient.post<SuccessResponse<CentreSummary>>(
      `/superadmin/centres/${code}/restrict`
    );
    return res.data.data;
  },

  async restoreCentre(code: string): Promise<CentreSummary> {
    const res = await apiClient.post<SuccessResponse<CentreSummary>>(
      `/superadmin/centres/${code}/restore`
    );
    return res.data.data;
  },

  async listSubscriptions(
    params: {
      page?: number;
      page_size?: number;
      search?: string;
      status?: string;
      plan?: string;
      billing_cycle?: string;
    },
    signal?: AbortSignal
  ): Promise<SubscriptionListResponse> {
    const res = await apiClient.get<SubscriptionListResponse>("/superadmin/subscriptions", {
      params,
      signal,
    });
    return res.data;
  },

  async getSubscription(id: string, signal?: AbortSignal): Promise<SubscriptionDetail> {
    const res = await apiClient.get<SuccessResponse<SubscriptionDetail>>(
      `/superadmin/subscriptions/${id}`,
      { signal }
    );
    return res.data.data;
  },

  async renewSubscription(id: string): Promise<SubscriptionDetail> {
    const res = await apiClient.post<SuccessResponse<SubscriptionDetail>>(
      `/superadmin/subscriptions/${id}/renew`
    );
    return res.data.data;
  },

  async cancelSubscription(id: string): Promise<SubscriptionDetail> {
    const res = await apiClient.post<SuccessResponse<SubscriptionDetail>>(
      `/superadmin/subscriptions/${id}/cancel`
    );
    return res.data.data;
  },

  async extendSubscription(id: string, days: number): Promise<SubscriptionDetail> {
    const res = await apiClient.post<SuccessResponse<SubscriptionDetail>>(
      `/superadmin/subscriptions/${id}/extend`,
      { days }
    );
    return res.data.data;
  },

  async changeSubscriptionPlan(
    id: string,
    payload: {
      plan_id: string;
      billing_cycle?: "Monthly" | "Yearly";
      purchased_centres?: number;
      payment_amount?: number;
      payment_reference?: string;
      refund_difference?: boolean;
    }
  ): Promise<SubscriptionDetail> {
    const res = await apiClient.post<SuccessResponse<SubscriptionDetail>>(
      `/superadmin/subscriptions/${id}/change-plan`,
      payload
    );
    return res.data.data;
  },

  async listPlans(
    params: { search?: string; status?: string; billing_cycle?: string },
    signal?: AbortSignal
  ): Promise<PlanListResponse> {
    const res = await apiClient.get<PlanListResponse>("/superadmin/plans", {
      params,
      signal,
    });
    return res.data;
  },

  async getPlan(id: string, signal?: AbortSignal): Promise<PlanRecord> {
    const res = await apiClient.get<SuccessResponse<PlanRecord>>(`/superadmin/plans/${id}`, {
      signal,
    });
    return res.data.data;
  },

  async createPlan(payload: PlanCreatePayload): Promise<PlanRecord> {
    const res = await apiClient.post<SuccessResponse<PlanRecord>>("/superadmin/plans", payload);
    return res.data.data;
  },

  async updatePlan(id: string, payload: PlanUpdatePayload): Promise<PlanRecord> {
    const res = await apiClient.patch<SuccessResponse<PlanRecord>>(
      `/superadmin/plans/${id}`,
      payload
    );
    return res.data.data;
  },

  async archivePlan(id: string): Promise<PlanRecord> {
    const res = await apiClient.post<SuccessResponse<PlanRecord>>(
      `/superadmin/plans/${id}/archive`
    );
    return res.data.data;
  },

  async restorePlan(id: string): Promise<PlanRecord> {
    const res = await apiClient.post<SuccessResponse<PlanRecord>>(
      `/superadmin/plans/${id}/restore`
    );
    return res.data.data;
  },

  async listSettings(signal?: AbortSignal): Promise<PlatformSettingSection[]> {
    const res = await apiClient.get<SuccessResponse<PlatformSettingSection[]>>(
      "/superadmin/settings",
      { signal }
    );
    return res.data.data;
  },

  async createSubscription(payload: {
    organisation_id: string;
    plan_id: string;
    billing_cycle?: "Monthly" | "Yearly";
    duration_days?: number;
    grace_period_days?: number;
    is_trial?: boolean;
    purchased_centres?: number;
  }): Promise<SubscriptionDetail> {
    const res = await apiClient.post<SuccessResponse<SubscriptionDetail>>(
      "/superadmin/subscriptions",
      payload
    );
    return res.data.data;
  },

  async recordSubscriptionPayment(
    id: string,
    payload: { amount: number; reference: string }
  ): Promise<SubscriptionDetail> {
    const res = await apiClient.post<SuccessResponse<SubscriptionDetail>>(
      `/superadmin/subscriptions/${id}/record-payment`,
      payload
    );
    return res.data.data;
  },

  async saveSetting(
    sectionKey: string,
    data: Record<string, unknown>
  ): Promise<PlatformSettingSection> {
    const res = await apiClient.put<SuccessResponse<PlatformSettingSection>>(
      `/superadmin/settings/${sectionKey}`,
      { data }
    );
    return res.data.data;
  },
};
