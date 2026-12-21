"use client";

import {
  AlertTriangle,
  Building2,
  CreditCard,
  LogOut,
  Mail,
  Phone,
  RefreshCw,
  ShieldAlert,
  UserCheck,
} from "lucide-react";
import * as React from "react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLogout, useSession } from "@/features/auth/hooks/use-auth";
import { useOwnerSubscriptionStatus } from "@/features/owner/hooks/use-owner";
import { formatDate } from "@/lib/utils";

export function DeskSubscriptionGate({ children }: { children: React.ReactNode }) {
  const { data: user, isLoading: isSessionLoading } = useSession();
  const isDeskUser = Boolean(user && !user.is_superadmin);

  const subQuery = useOwnerSubscriptionStatus(isDeskUser);
  const logoutMutation = useLogout();

  const [showGatewayStep, setShowGatewayStep] = React.useState(false);
  const [selectedCycle, setSelectedCycle] = React.useState<"Monthly" | "Yearly">("Monthly");
  const [renewModalOpen, setRenewModalOpen] = React.useState(false);

  const sub = subQuery.data;

  // Blocking modal when subscription is missing or expired
  const isBlocked = Boolean(
    isDeskUser && !subQuery.isLoading && sub && !sub.has_active_subscription
  );
  const isExpiringSoon = Boolean(
    isDeskUser && !subQuery.isLoading && sub && sub.has_active_subscription && sub.is_expiring_soon
  );

  const renderGatewayPanel = (onBack?: () => void) => {
    if (!sub) return null;
    const payable =
      selectedCycle === "Yearly" ? sub.calculated_yearly_amount : sub.calculated_monthly_amount;
    const baseRate = selectedCycle === "Yearly" ? sub.yearly_price : sub.monthly_price;

    return (
      <div className="space-y-4">
        <div className="rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-4">
          <div className="mb-3 text-xs font-semibold tracking-wider text-[#6B7280] uppercase">
            Select Billing Cycle
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {(["Monthly", "Yearly"] as const).map((cycle) => {
              const active = selectedCycle === cycle;
              const amount =
                cycle === "Yearly" ? sub.calculated_yearly_amount : sub.calculated_monthly_amount;
              return (
                <button
                  key={cycle}
                  type="button"
                  onClick={() => setSelectedCycle(cycle)}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    active
                      ? "border-[#104D45] bg-[#E5F9D4]/60 text-[#111827]"
                      : "border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F3F4F6]"
                  }`}
                >
                  <div className="text-xs font-semibold">{cycle}</div>
                  <div className="mt-1 text-lg font-bold text-[#111827]">
                    ₹{amount.toLocaleString("en-IN")}
                  </div>
                </button>
              );
            })}
          </div>
          {sub.pricing_model === "Per-Centre" ? (
            <p className="mt-2.5 text-xs text-[#4B5563]">
              ₹{baseRate.toLocaleString("en-IN")} / centre × {Math.max(1, sub.centres_count)}{" "}
              {Math.max(1, sub.centres_count) === 1 ? "centre" : "centres"}
            </p>
          ) : null}
        </div>

        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <div className="flex items-center gap-2 font-semibold">
            <CreditCard className="h-4 w-4 text-amber-700" />
            <span>Payment Gateway Integration Coming Soon</span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-amber-800">
            Online payment checkout for{" "}
            <span className="font-semibold">₹{payable.toLocaleString("en-IN")}</span> (
            {selectedCycle}) will open here once enabled. Please contact the administrator below to
            activate or renew your subscription, then click &ldquo;Check Status&rdquo;.
          </p>
        </div>

        <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
          <div className="mb-2 text-xs font-semibold tracking-wider text-[#6B7280] uppercase">
            Administrator Contact
          </div>
          <div className="space-y-1.5 text-sm text-[#111827]">
            <div className="flex items-center gap-2 font-medium">
              <UserCheck className="h-4 w-4 text-[#104D45]" />
              <span>{sub.admin_contact.name}</span>
            </div>
            <div className="flex items-center gap-2 text-[#374151]">
              <Phone className="h-4 w-4 text-[#104D45]" />
              <a href={`tel:${sub.admin_contact.phone}`} className="hover:underline">
                {sub.admin_contact.phone}
              </a>
            </div>
            {sub.admin_contact.email ? (
              <div className="flex items-center gap-2 text-[#374151]">
                <Mail className="h-4 w-4 text-[#104D45]" />
                <a href={`mailto:${sub.admin_contact.email}`} className="hover:underline">
                  {sub.admin_contact.email}
                </a>
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="h-10 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#374151] hover:bg-[#F9FAFB]"
            >
              Back
            </button>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={() => void subQuery.refetch()}
            disabled={subQuery.isFetching}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white hover:bg-[#0D4039] disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${subQuery.isFetching ? "animate-spin" : ""}`} />
            <span>{subQuery.isFetching ? "Checking..." : "Check Status"}</span>
          </button>
        </div>
      </div>
    );
  };

  if (isSessionLoading) {
    return <>{children}</>;
  }

  return (
    <>
      {isExpiringSoon && sub ? (
        <div className="w-full border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-950 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                Your subscription{sub.plan_name ? ` (${sub.plan_name})` : ""} expires in{" "}
                <span className="font-bold">
                  {sub.days_remaining} {sub.days_remaining === 1 ? "day" : "days"}
                </span>
                {sub.expires_at ? ` on ${formatDate(sub.expires_at)}` : ""}. Renew now to avoid
                interruption.
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setRenewModalOpen(true);
              }}
              className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#104D45] px-4 text-xs font-semibold text-white hover:bg-[#0D4039]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Renew Now</span>
            </button>
          </div>
        </div>
      ) : null}

      {children}

      {/* Non-dismissible Blocking Modal when Subscription Ended / Missing */}
      <Dialog open={isBlocked} onOpenChange={() => {}}>
        <DialogContent
          className="sm:max-w-[480px] [&>button]:hidden"
          onPointerDownOutside={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
        >
          <DialogHeader>
            <div className="mb-2 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-red-100 text-red-700">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <DialogTitle className="text-xl font-bold text-[#111827]">
              {sub?.status === "None"
                ? "No Active Subscription"
                : sub?.status === "Suspended"
                  ? "Subscription Suspended"
                  : "Subscription Ended"}
            </DialogTitle>
            <DialogDescription className="text-sm text-[#4B5563]">
              {sub?.organisation_name
                ? `${sub.organisation_name} requires an active subscription to continue using PUCdesk.`
                : "Your organisation requires an active subscription to continue using PUCdesk."}
            </DialogDescription>
          </DialogHeader>

          {showGatewayStep ? (
            renderGatewayPanel(() => setShowGatewayStep(false))
          ) : sub ? (
            <div className="space-y-4">
              <div className="space-y-2 rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-[#6B7280]">Plan</span>
                  <span className="font-semibold text-[#111827]">
                    {sub.plan_name ?? "No Plan Assigned"}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[#6B7280]">Active Centres</span>
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#111827]">
                    <Building2 className="h-3.5 w-3.5 text-[#104D45]" />
                    {sub.centres_count}
                  </span>
                </div>
                {sub.expires_at ? (
                  <div className="flex items-center justify-between">
                    <span className="text-[#6B7280]">Expired On</span>
                    <span className="font-semibold text-red-600">{formatDate(sub.expires_at)}</span>
                  </div>
                ) : null}
                {sub.calculated_monthly_amount > 0 ? (
                  <div className="flex items-center justify-between border-t border-[#E5E7EB] pt-2">
                    <span className="text-[#6B7280]">Renewal Rate</span>
                    <span className="font-bold text-[#104D45]">
                      ₹{sub.calculated_monthly_amount.toLocaleString("en-IN")} / month
                      {sub.pricing_model === "Per-Centre" ? ` (₹${sub.monthly_price}/centre)` : ""}
                    </span>
                  </div>
                ) : null}
              </div>

              <div className="rounded-2xl border border-[#E5E7EB] bg-white p-4">
                <div className="mb-2 text-xs font-semibold tracking-wider text-[#6B7280] uppercase">
                  Admin Details
                </div>
                <div className="space-y-1.5 text-sm text-[#111827]">
                  <div className="flex items-center gap-2 font-medium">
                    <UserCheck className="h-4 w-4 text-[#104D45]" />
                    <span>{sub.admin_contact.name}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[#374151]">
                    <Phone className="h-4 w-4 text-[#104D45]" />
                    <a href={`tel:${sub.admin_contact.phone}`} className="hover:underline">
                      {sub.admin_contact.phone}
                    </a>
                  </div>
                  {sub.admin_contact.email ? (
                    <div className="flex items-center gap-2 text-[#374151]">
                      <Mail className="h-4 w-4 text-[#104D45]" />
                      <a href={`mailto:${sub.admin_contact.email}`} className="hover:underline">
                        {sub.admin_contact.email}
                      </a>
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => logoutMutation.mutate()}
                  disabled={logoutMutation.isPending}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#4B5563] hover:bg-[#F9FAFB]"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowGatewayStep(true)}
                  className="inline-flex h-10 items-center gap-2 rounded-full bg-[#104D45] px-6 text-sm font-semibold text-white hover:bg-[#0D4039]"
                >
                  <RefreshCw className="h-4 w-4" />
                  <span>Renew Subscription</span>
                </button>
              </div>
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Dismissible Renewal Modal for Expiring Soon Banner */}
      <Dialog open={renewModalOpen} onOpenChange={setRenewModalOpen}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>Renew Subscription</DialogTitle>
            <DialogDescription>
              Extend your {sub?.plan_name ?? "PUCdesk"} subscription before it expires.
            </DialogDescription>
          </DialogHeader>
          {renderGatewayPanel()}
        </DialogContent>
      </Dialog>
    </>
  );
}
