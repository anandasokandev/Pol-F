"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { authService } from "@/features/auth/services/auth.service";
import type { LoginPayload } from "@/features/auth/types/auth.types";
import { sanitizeRedirectPath } from "@/lib/utils";

export const authKeys = {
  all: ["auth"] as const,
  session: () => [...authKeys.all, "session"] as const,
};

export function useSession() {
  return useQuery({
    queryKey: authKeys.session(),
    queryFn: authService.getSession,
    retry: false,
    staleTime: 60_000,
  });
}

export function useLogin(redirectTo?: string | null) {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: (payload: LoginPayload) => authService.login(payload),
    onSuccess: (user) => {
      queryClient.setQueryData(authKeys.session(), user);
      toast.success("Signed in successfully.");
      const fallbackRoute = user.is_superadmin ? "/superadmin" : "/desk";
      const sanitized = sanitizeRedirectPath(redirectTo, fallbackRoute);
      const targetRoute =
        !user.is_superadmin && sanitized.startsWith("/superadmin")
          ? "/desk"
          : user.is_superadmin && sanitized.startsWith("/desk")
            ? "/superadmin"
            : sanitized;
      router.replace(targetRoute);
      router.refresh();
    },
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: authService.logout,
    onSuccess: () => {
      queryClient.clear();
      toast.success("You have been signed out.");
      router.replace("/login");
      router.refresh();
    },
    onError: () => {
      queryClient.clear();
      router.replace("/login");
    },
  });
}

export function useIsSuperAdmin(): boolean {
  const { data: user } = useSession();
  return Boolean(user?.is_superadmin);
}
