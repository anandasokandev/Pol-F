export type PucRecordStatus = "Passed" | "Failed";

export interface OwnerCentreOption {
  id: string;
  code: string;
  name: string;
  district: string;
  status: string;
}

export interface OwnerActivityPoint {
  month: string;
  tests: number;
  revenue: number;
}

export interface PucRecordResponse {
  id: string;
  centre_id: string;
  centre_name: string;
  customer_name: string;
  customer_phone: string;
  rc_number: string;
  vehicle_type: string;
  bs_norm: string;
  fuel_type: string | null;
  certificate_number: string | null;
  test_fee: number;
  payment_mode?: "Cash" | "UPI" | "Card" | "Split";
  cash_amount?: number;
  online_amount?: number;
  status: PucRecordStatus;
  tested_at: string;
  valid_until: string | null;
  notes: string | null;
  created_by_name?: string | null;
}

export interface OwnerOverviewResponse {
  organisation_id: string;
  organisation_name: string;
  centres: OwnerCentreOption[];
  tests_count: number;
  pass_rate_pct: number;
  collections_total: number;
  renewals_due_count: number;
  surplus_total: number;
  activity_series: OwnerActivityPoint[];
  recent_records: PucRecordResponse[];
}

export interface PucRecordCreatePayload {
  customer_name: string;
  customer_phone: string;
  rc_number: string;
  bs_norm: string;
  vehicle_type: string;
  centre_id: string;
  fuel_type?: string | null;
  certificate_number?: string | null;
  test_fee: number;
  payment_mode?: "Cash" | "UPI" | "Card" | "Split";
  cash_amount?: number;
  online_amount?: number;
  status: PucRecordStatus;
  valid_until?: string | null;
  notes?: string | null;
}

export interface PucRecordListParams {
  search?: string;
  centre_id?: string;
  status?: "ALL" | PucRecordStatus;
  date_range?: string;
  page?: number;
  page_size?: number;
}

export interface PucRecordListResponse {
  items: PucRecordResponse[];
  centres: OwnerCentreOption[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface OwnerCentreDetail {
  id: string;
  code: string;
  name: string;
  district: string;
  address: string;
  phone: string;
  status: string;
  staff_count: number;
  puc_records_count: number;
  created_at: string;
}

export interface OwnerCentreListResponse {
  items: OwnerCentreDetail[];
  total_count: number;
  active_count: number;
  inactive_count: number;
}

export interface OwnerCentreCreatePayload {
  name: string;
  code?: string | null;
  district: string;
  address: string;
  phone: string;
}

export interface OwnerCentreUpdatePayload {
  name: string;
  district: string;
  address: string;
  phone: string;
}

export interface OwnerStaffCentreBadge {
  id: string;
  name: string;
}

export interface OwnerStaffMember {
  id: string;
  name: string;
  phone: string;
  role: string;
  assigned_centres: OwnerStaffCentreBadge[];
  all_centres: boolean;
  can_renew_insurance?: boolean;
  status: string;
  last_active_at: string | null;
}

export interface OwnerStaffListResponse {
  items: OwnerStaffMember[];
  centres: OwnerCentreOption[];
  total_count: number;
  active_count: number;
  invited_count: number;
  inactive_count: number;
}

export interface OwnerStaffCreatePayload {
  name: string;
  phone: string;
  role: "Manager" | "Operator";
  centre_ids: string[];
  password?: string | null;
  invite?: boolean;
  can_renew_insurance?: boolean;
}

export interface OwnerStaffUpdatePayload {
  name: string;
  phone: string;
  role: "Manager" | "Operator";
  centre_ids: string[];
  can_renew_insurance?: boolean;
}

export interface OwnerIncomeExpensePoint {
  label: string;
  income: number;
  expenses: number;
}

export interface OwnerVehicleCategorySlice {
  category: string;
  count: number;
  percentage: number;
}

export interface OwnerCentrePerformanceRow {
  centre_id: string;
  centre_name: string;
  tests: number;
  pass_rate_pct: number;
  collections: number;
  expenses: number;
  cash_surplus: number;
  renewal_rate_pct: number;
}

export interface OwnerReportsResponse {
  centres: OwnerCentreOption[];
  puc_tests: number;
  pass_rate_pct: number;
  collections_total: number;
  expenses_total: number;
  net_cash_surplus: number;
  renewal_conversion_pct: number;
  income_expense_series: OwnerIncomeExpensePoint[];
  vehicle_categories: OwnerVehicleCategorySlice[];
  centre_performance: OwnerCentrePerformanceRow[];
}

export interface FinanceTransaction {
  id: string;
  centre_id: string;
  centre_name: string;
  tx_type: "Income" | "Expense";
  category: string;
  description: string;
  payment_mode: "Cash" | "UPI" | "Card";
  amount: number;
  occurred_at: string;
  notes: string | null;
  is_auto_puc: boolean;
}

export interface DailyClosingSummary {
  centre_id: string;
  centre_name: string;
  closing_date: string;
  opening_balance: number;
  cash_collections: number;
  cash_expenses: number;
  expected_closing: number;
  actual_closing: number | null;
  difference: number | null;
  upi_collections: number;
  card_collections: number;
  remarks: string | null;
  is_closed: boolean;
  closed_at: string | null;
}

export interface OwnerFinanceOverviewResponse {
  centres: OwnerCentreOption[];
  total_income: number;
  total_expenses: number;
  net_cash_surplus: number;
  transactions: FinanceTransaction[];
  daily_closing: DailyClosingSummary | null;
}

export interface FinanceTransactionCreatePayload {
  centre_id: string;
  tx_type: "Income" | "Expense";
  category: string;
  description: string;
  payment_mode: "Cash" | "UPI" | "Card";
  amount: number;
  notes?: string | null;
}

export interface DailyClosingConfirmPayload {
  centre_id: string;
  closing_date: string;
  opening_balance: number;
  actual_closing: number;
  remarks?: string | null;
}

export type CustomerType = "Individual" | "Business";
export type ReminderConsent = "Opted in" | "Not set" | "Opted out";

export interface CustomerItem {
  id: string;
  centre_id: string | null;
  centre_name: string | null;
  name: string;
  phone: string;
  location: string | null;
  customer_type: CustomerType;
  reminder_consent: ReminderConsent;
  linked_vehicles_count: number;
  primary_rc: string | null;
  linked_rc_numbers: string | null;
  last_puc_test_at: string | null;
  notes: string | null;
}

export interface CustomerListParams {
  search?: string;
  customer_type?: "ALL" | CustomerType;
  centre_id?: string;
  consent?: "ALL" | ReminderConsent;
  page?: number;
  page_size?: number;
}

export interface CustomerListResponse {
  items: CustomerItem[];
  centres: OwnerCentreOption[];
  all_count: number;
  individual_count: number;
  business_count: number;
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface CustomerCreatePayload {
  centre_id?: string | null;
  name: string;
  phone: string;
  location?: string | null;
  customer_type: CustomerType;
  reminder_consent: ReminderConsent;
  linked_rc_numbers?: string | null;
  notes?: string | null;
}

export type CustomerUpdatePayload = CustomerCreatePayload;

export type RenewalBucket = "due_today" | "next_7_days" | "next_30_days" | "expired" | "renewed";
export type RenewalFollowupStatus = "Pending" | "Contacted" | "No response" | "Renewed";

export interface RenewalItem {
  id: string;
  centre_id: string;
  centre_name: string;
  rc_number: string;
  customer_name: string;
  customer_phone: string;
  vehicle_type: string;
  expiry_date: string | null;
  followup_status: RenewalFollowupStatus;
  notes?: string | null;
  next_followup_at?: string | null;
}

export interface RenewalListParams {
  bucket?: RenewalBucket;
  search?: string;
  centre_id?: string;
  vehicle_type?: string;
  followup_status?: "ALL" | RenewalFollowupStatus;
  page?: number;
  page_size?: number;
}

export interface RenewalListResponse {
  items: RenewalItem[];
  centres: OwnerCentreOption[];
  due_today_count: number;
  next_7_days_count: number;
  next_30_days_count: number;
  expired_count: number;
  renewed_count: number;
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface OwnerSettingSection {
  section_key: string;
  data: Record<string, unknown>;
}

export interface OwnerSubscriptionInfo {
  plan_name: string;
  status: string;
  billing_cycle: string;
  expires_at: string | null;
  centres_used: number;
  centres_limit: number;
  staff_used: number;
  staff_limit: number;
}

export interface OwnerSettingsBundleResponse {
  organisation_name: string;
  centres: OwnerCentreOption[];
  sections: OwnerSettingSection[];
  subscription: OwnerSubscriptionInfo | null;
}

export interface OwnerProfileUpdatePayload {
  name: string;
  phone: string;
  email?: string | null;
}

export interface PucLinkedVehicleOption {
  rc_number: string;
  vehicle_type: string;
  bs_norm: string;
  fuel_type: string | null;
  centre_id: string | null;
  test_fee: number | null;
}

export interface PucPhoneLookupResponse {
  found: boolean;
  customer_name: string | null;
  customer_phone: string | null;
  vehicles: PucLinkedVehicleOption[];
}

export interface PucOcrExtractResponse {
  rc_number: string | null;
  customer_name: string | null;
  customer_phone: string | null;
  bs_norm: string | null;
  vehicle_type: string | null;
  fuel_type: string | null;
  certificate_number: string | null;
  test_fee: number | null;
  valid_until: string | null;
  status: PucRecordStatus | null;
  raw_text: string;
}

export interface InsuranceConversionPoint {
  month: string;
  enquiries: number;
  converted: number;
}

export type InsuranceEnquiryStatus =
  "New" | "Contacted" | "Quote Shared" | "Follow-up" | "Converted" | "Closed" | "Open" | "Lost";

export interface InsuranceActivityItem {
  id: string;
  kind: "call" | "whatsapp" | "note" | "quote" | string;
  actor: string;
  message: string;
  created_at: string;
}

export interface InsuranceQuotationItem {
  id: string;
  filename: string;
  file_url: string;
  uploaded_at: string;
}

export interface InsuranceEnquiry {
  id: string;
  code: string;
  centre_id: string;
  centre_name: string;
  customer_name: string;
  customer_phone: string;
  rc_number: string;
  enquiry_type: string;
  source: string;
  vehicle_type: string | null;
  fuel_type: string | null;
  assigned_to: string | null;
  followup_at: string | null;
  status: InsuranceEnquiryStatus;
  lost_reason: string | null;
  is_overdue: boolean;
  notes: string | null;
  has_linked_customer: boolean;
  has_linked_vehicle: boolean;
  activities: InsuranceActivityItem[];
  quotations: InsuranceQuotationItem[];
  created_at: string;
}

export interface InsurancePolicy {
  id: string;
  centre_id: string;
  centre_name: string;
  customer_name: string;
  customer_phone: string;
  rc_number: string;
  insurer: string;
  policy_number: string | null;
  policy_type: string;
  premium_amount: number;
  commission_pct: number;
  commission_amount: number;
  expiry_date: string;
  od_expiry_date: string | null;
  tp_expiry_date: string | null;
  document_url: string | null;
  document_name: string | null;
  status: string;
  notes: string | null;
}

export interface InsuranceAlertItem {
  id: string;
  severity: "critical" | "warning" | "info";
  title: string;
  detail: string;
  target_tab: "Enquiries" | "Renewals";
  staff_name?: string | null;
}

export interface InsuranceDailySummary {
  calls_today: number;
  whatsapp_today: number;
  quotes_today: number;
  converted_today: number;
  new_enquiries_today: number;
  overdue_now: number;
}

export interface InsuranceLostReasonPoint {
  reason: string;
  count: number;
  premium_lost: number;
}

export interface InsuranceAiQueryResponse {
  answer: string;
  engine: "gemini" | "smart_engine";
  highlights: string[];
}

export interface InsuranceOverviewResponse {
  centres: OwnerCentreOption[];
  staff_names: string[];
  open_enquiries_count: number;
  new_enquiries_this_week: number;
  followups_today_count: number;
  overdue_followups_count: number;
  active_policies_count: number;
  upcoming_renewals_count: number;
  total_commission_earned: number;
  alerts: InsuranceAlertItem[];
  daily_summary: InsuranceDailySummary | null;
  lost_reason_breakdown: InsuranceLostReasonPoint[];
  conversion_series: InsuranceConversionPoint[];
  pending_followups: InsuranceEnquiry[];
  upcoming_renewals: InsurancePolicy[];
  enquiries: InsuranceEnquiry[];
  policies: InsurancePolicy[];
}

export interface InsuranceEnquiryCreatePayload {
  centre_id: string;
  customer_name: string;
  customer_phone: string;
  rc_number: string;
  enquiry_type?: string;
  source?: string;
  vehicle_type?: string | null;
  fuel_type?: string | null;
  assigned_to?: string | null;
  followup_at?: string | null;
  notes?: string | null;
}

export interface InsuranceEnquiryUpdatePayload {
  status?: InsuranceEnquiryStatus;
  assigned_to?: string | null;
  followup_at?: string | null;
  lost_reason?: string | null;
  remark?: string | null;
}

export interface InsuranceActivityCreatePayload {
  kind: "call" | "whatsapp" | "note" | "quote";
  message: string;
  actor?: string | null;
}

export interface InsurancePolicyCreatePayload {
  centre_id: string;
  customer_name: string;
  customer_phone: string;
  rc_number: string;
  insurer: string;
  policy_number?: string | null;
  policy_type: string;
  premium_amount: number;
  commission_pct?: number;
  commission_amount?: number;
  expiry_date: string;
  od_expiry_date?: string | null;
  tp_expiry_date?: string | null;
  notes?: string | null;
}

export interface InsurancePolicyUpdatePayload {
  insurer?: string;
  policy_number?: string | null;
  policy_type?: string;
  premium_amount?: number;
  commission_pct?: number;
  commission_amount?: number;
  expiry_date?: string;
  od_expiry_date?: string | null;
  tp_expiry_date?: string | null;
  status?: "Active" | "Cancelled";
  notes?: string | null;
}

export interface PolicyOcrExtractResponse {
  rc_number: string | null;
  customer_name: string | null;
  insurer: string | null;
  policy_number: string | null;
  policy_type: string | null;
  premium_amount: number | null;
  od_expiry_date: string | null;
  tp_expiry_date: string | null;
  raw_text: string;
}

export interface OwnerLogoUploadResponse {
  logo_url: string;
}

export interface PincodePostOfficeItem {
  name: string;
  block: string | null;
  district: string;
  state: string;
}

export interface PincodeLookupResponse {
  pincode: string;
  city: string;
  state: string;
  post_offices: PincodePostOfficeItem[];
}

export interface AdminContactInfo {
  name: string;
  phone: string;
  email: string | null;
}

export interface OwnerSubscriptionStatus {
  organisation_id: string | null;
  organisation_name: string | null;
  has_active_subscription: boolean;
  is_expiring_soon: boolean;
  days_remaining: number | null;
  status: string;
  plan_name: string | null;
  pricing_model: "Flat" | "Per-Centre";
  monthly_price: number;
  yearly_price: number;
  centres_count: number;
  calculated_monthly_amount: number;
  calculated_yearly_amount: number;
  billing_cycle: string | null;
  expires_at: string | null;
  is_owner: boolean;
  insurance_enabled?: boolean;
  admin_contact: AdminContactInfo;
}
