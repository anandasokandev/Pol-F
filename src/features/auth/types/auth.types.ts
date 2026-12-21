export interface AuthUser {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  is_superadmin: boolean;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface LoginPayload {
  phone: string;
  password: string;
  remember_me?: boolean;
}
