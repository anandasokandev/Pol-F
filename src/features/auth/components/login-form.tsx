"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import Link from "next/link";
import { useForm } from "react-hook-form";

import { PasswordInput } from "@/components/shared/password-input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useLogin } from "@/features/auth/hooks/use-auth";
import { type LoginFormValues, loginSchema } from "@/features/auth/schemas/auth.schemas";
import { applyBackendValidationErrors, normalizeApiError } from "@/lib/api-error";

interface LoginFormProps {
  redirectTo?: string | null;
}

export function LoginForm({ redirectTo }: LoginFormProps) {
  const loginMutation = useLogin(redirectTo);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      phone: "",
      password: "",
      remember_me: false,
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    try {
      await loginMutation.mutateAsync(values);
    } catch (err) {
      const mapped = applyBackendValidationErrors(err, setError);
      if (!mapped) {
        const normalized = normalizeApiError(err);
        setError("root", { message: normalized.message });
      }
    }
  };

  const pending = isSubmitting || loginMutation.isPending;

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      {errors.root?.message ? (
        <div
          role="alert"
          className="border-destructive/40 bg-destructive/10 text-destructive rounded-lg border px-3 py-2 text-sm"
        >
          {errors.root.message}
        </div>
      ) : null}

      <div className="space-y-2">
        <Label htmlFor="phone" className="text-sm font-semibold text-[#111827]">
          Phone number
        </Label>
        <div className="flex h-11 w-full items-center overflow-hidden rounded-lg border border-[#D1D5DB] bg-white focus-within:border-[#0B463F] focus-within:ring-2 focus-within:ring-[#0B463F]/20">
          <span className="flex h-full items-center border-r border-[#E5E7EB] px-3.5 text-sm font-medium text-[#111827] select-none">
            +91
          </span>
          <input
            id="phone"
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            placeholder="Enter phone number"
            aria-invalid={Boolean(errors.phone)}
            className="h-full w-full bg-transparent px-3.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:outline-none"
            {...register("phone")}
          />
        </div>
        {errors.phone ? <p className="text-destructive text-xs">{errors.phone.message}</p> : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="password" className="text-sm font-semibold text-[#111827]">
          Password
        </Label>
        <PasswordInput
          id="password"
          autoComplete="current-password"
          placeholder="Enter password"
          aria-invalid={Boolean(errors.password)}
          className="h-11 rounded-lg border-[#D1D5DB] bg-white text-[#111827] placeholder:text-[#9CA3AF] focus-visible:border-[#0B463F] focus-visible:ring-[#0B463F]/20"
          {...register("password")}
        />
        {errors.password ? (
          <p className="text-destructive text-xs">{errors.password.message}</p>
        ) : null}
      </div>

      <div className="flex items-center justify-between text-sm">
        <label className="flex cursor-pointer items-center gap-2 text-[#374151] select-none">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-[#D1D5DB] accent-[#0B463F]"
            {...register("remember_me")}
          />
          <span>Remember me</span>
        </label>
        <Link
          href="/forgot-password"
          className="font-semibold text-[#0B463F] hover:text-[#083832] hover:underline"
        >
          Forgot password?
        </Link>
      </div>

      <Button
        type="submit"
        disabled={pending}
        className="h-11 w-full rounded-lg bg-[#0B463F] text-sm font-semibold text-white hover:bg-[#083832]"
      >
        {pending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Signing in...</span>
          </>
        ) : (
          <span>Sign in</span>
        )}
      </Button>

      <p className="pt-1 text-center text-sm text-[#4B5563]">
        New to PUCdesk?{" "}
        <Link href="/register" className="font-semibold text-[#0B463F] hover:underline">
          Register
        </Link>
      </p>
    </form>
  );
}
