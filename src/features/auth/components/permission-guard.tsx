"use client";

import * as React from "react";

import { useIsSuperAdmin, useSession } from "@/features/auth/hooks/use-auth";

interface PermissionGuardProps {
  requireSuperAdmin?: boolean;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

export function PermissionGuard({
  requireSuperAdmin = false,
  fallback = null,
  children,
}: PermissionGuardProps) {
  const { isLoading } = useSession();
  const isSuperAdmin = useIsSuperAdmin();

  if (isLoading) {
    return null;
  }

  if (requireSuperAdmin && !isSuperAdmin) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
