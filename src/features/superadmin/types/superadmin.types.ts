export interface PlanModule {
  id: string;
  name: string;
  description: string;
  enabled: boolean;
}

export type PlanStatus = "Active" | "Archived";
export type PlanPricingModel = "Flat" | "Per-Centre";

export interface PlanRecord {
  id: string;
  slug: string;
  name: string;
  pricing_model: PlanPricingModel;
  monthly_price: string | null;
  yearly_price: string | null;
  is_custom: boolean;
  trial_enabled: boolean;
  trial_days: number;
  max_centres: number;
  max_staff: number;
  ocr_scans_per_month: number;
  document_storage_gb: number;
  modules: PlanModule[];
  whatsapp_enabled: boolean;
  included_messages: number;
  extra_message_price: string;
  status: PlanStatus;
  subscribers_count: number;
  created_at: string;
  updated_at: string;
}

export interface PlanListResponse {
  data: PlanRecord[];
  counts: Record<string, number>;
}

export interface PlanUpdatePayload {
  name?: string;
  pricing_model?: PlanPricingModel;
  monthly_price?: number | null;
  yearly_price?: number | null;
  is_custom?: boolean;
  trial_enabled?: boolean;
  trial_days?: number;
  max_centres?: number;
  max_staff?: number;
  ocr_scans_per_month?: number;
  document_storage_gb?: number;
  modules?: PlanModule[];
  whatsapp_enabled?: boolean;
  included_messages?: number;
  extra_message_price?: number;
}

export interface PlanCreatePayload extends PlanUpdatePayload {
  name: string;
}

export type OrganisationStatus = "Active" | "Trial" | "Expired" | "Suspended";

export interface OrganisationSummary {
  id: string;
  code: string;
  name: string;
  owner_name: string;
  owner_phone: string;
  owner_email: string | null;
  owner_user_id: string | null;
  has_login_account: boolean;
  plan_name: string | null;
  subscription_id: string | null;
  subscription_code: string | null;
  subscription_status: string | null;
  has_active_subscription: boolean;
  billing_cycle: string | null;
  expires_at: string | null;
  pricing_model: PlanPricingModel;
  monthly_price: string | null;
  yearly_price: string | null;
  centres_used: number;
  centres_limit: number;
  purchased_centres?: number | null;
  status: OrganisationStatus;
  created_at: string;
}

export interface OrganisationListResponse {
  data: OrganisationSummary[];
  current_page: number;
  page_size: number;
  total_records: number;
  total_pages: number;
  counts: Record<string, number>;
}

export interface OrganisationCreatePayload {
  name: string;
  owner_name: string;
  owner_phone: string;
  owner_email?: string | null;
  owner_password: string;
  status?: OrganisationStatus;
  plan_id?: string;
  billing_cycle?: "Monthly" | "Yearly";
  is_trial?: boolean;
  purchased_centres?: number;
  payment_amount?: number;
  payment_reference?: string;
}

export interface SetOrganisationPasswordPayload {
  password: string;
  email?: string | null;
}

export type CentreStatus = "Active" | "Inactive" | "Restricted";

export interface CentreStaffMember {
  id: string;
  name: string;
  phone: string;
  role: string;
  last_active_at: string | null;
  is_active: boolean;
}

export interface CentreSummary {
  id: string;
  code: string;
  name: string;
  organisation_id: string;
  organisation_name: string;
  district: string;
  address: string;
  phone: string;
  staff_count: number;
  puc_records_count: number;
  last_active_at: string | null;
  status: CentreStatus;
  insurance_enabled: boolean;
  created_at: string;
}

export interface CentreDetail extends CentreSummary {
  weekly_records: { day: string; records: number }[];
  assigned_staff: CentreStaffMember[];
}

export interface CentreListResponse {
  data: CentreSummary[];
  current_page: number;
  page_size: number;
  total_records: number;
  total_pages: number;
  counts: Record<string, number>;
}

export interface CentreCreatePayload {
  name: string;
  organisation_id: string;
  district: string;
  address: string;
  phone: string;
  insurance_enabled?: boolean;
}

export type SubscriptionStatus = "Active" | "Trial" | "Expiring Soon" | "Expired" | "Cancelled";
export type PaymentVerificationStatus = "Verified" | "Pending" | "Not due";

export interface SubscriptionEventItem {
  id: string;
  event: string;
  amount: string | null;
  reference: string;
  status: string;
  created_at: string;
}

export interface SubscriptionSummary {
  id: string;
  code: string;
  organisation_id: string;
  organisation_name: string;
  plan_id: string;
  plan_name: string;
  billing_cycle: "Monthly" | "Yearly";
  started_at: string;
  expires_at: string;
  grace_period_days: number;
  access_after_expiry: string;
  payment_status: PaymentVerificationStatus;
  status: SubscriptionStatus;
  purchased_centres?: number | null;
}

export interface SubscriptionDetail extends SubscriptionSummary {
  centres_used: number;
  centres_limit: number;
  staff_used: number;
  staff_limit: number;
  ocr_used: number;
  ocr_limit: number;
  storage_used_gb: number;
  storage_limit_gb: number;
  history: SubscriptionEventItem[];
}

export interface SubscriptionListResponse {
  data: SubscriptionSummary[];
  current_page: number;
  page_size: number;
  total_records: number;
  total_pages: number;
  counts: Record<string, number>;
}

export interface GrowthPoint {
  month: string;
  new_orgs: number;
  new_centres: number;
  mrr: number;
  collections: number;
}

export interface OverviewResponse {
  total_organisations: number;
  active_centres: number;
  mrr: number;
  expiring_subscriptions: number;
  growth_series: GrowthPoint[];
  subscription_breakdown: { label: string; count: number }[];
  recent_organisations: OrganisationSummary[];
}

export interface PlanPerformanceRow {
  plan: string;
  active_subscribers: number;
  actual_collections: number;
  mrr: number;
  trial_conversion_pct: number;
  renewal_rate_pct: number;
  is_total: boolean;
}

export interface ReportsResponse {
  actual_collections: number;
  mrr: number;
  arr: number;
  refunds: number;
  trend_series: GrowthPoint[];
  plan_performance: PlanPerformanceRow[];
}

export interface PlatformSettingSection {
  section_key: string;
  data: Record<string, unknown>;
  updated_at: string | null;
}
