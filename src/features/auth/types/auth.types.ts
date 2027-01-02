export interface AuthUser {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  is_superadmin: boolean;
  is_active: boolean;
  desk_role?: "Owner" | "Manager" | "Operator" | null;
  assigned_centre_ids?: string[];
  can_renew_insurance?: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface LoginPayload {
  phone: string;
  password: string;
  remember_me?: boolean;
}
