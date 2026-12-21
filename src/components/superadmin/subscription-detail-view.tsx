"use client";

import {
  Calendar,
  Check,
  ChevronLeft,
  Download,
  FlaskConical,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";
import { toast } from "sonner";

import { AccessDeniedCard } from "@/components/shared/access-denied-card";
import {
  PaymentStatusPill,
  SubscriptionStatusPill,
} from "@/components/superadmin/subscriptions-view";
import { SuperAdminHeader } from "@/components/superadmin/superadmin-header";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { PermissionGuard } from "@/features/auth/components/permission-guard";
import {
  useCancelSubscription,
  useRecordSubscriptionPayment,
  useRenewSubscription,
  useSubscriptionDetail,
} from "@/features/superadmin/hooks/use-superadmin";
import {
  downloadSubscriptionInvoice,
  type SubscriptionInvoiceData,
} from "@/features/superadmin/utils/subscription-invoice";
import { formatDate } from "@/lib/utils";

export function SubscriptionDetailView({ id }: { id: string }) {
  const detailQuery = useSubscriptionDetail(id);
  const renewMutation = useRenewSubscription();
  const recordPaymentMutation = useRecordSubscriptionPayment();

  const [paymentModalOpen, setPaymentModalOpen] = React.useState(false);
  const [paymentAmount, setPaymentAmount] = React.useState("99");
  const [paymentRef, setPaymentRef] = React.useState("");
  const [lastInvoice, setLastInvoice] = React.useState<SubscriptionInvoiceData | null>(null);
  const cancelMutation = useCancelSubscription();
  const sub = detailQuery.data;

  const usageRows = sub
    ? [
        {
          label: "Centres",
          value: `${sub.centres_used} / ${sub.centres_limit}`,
          pct:
            sub.centres_limit > 0 ? Math.min(100, (sub.centres_used / sub.centres_limit) * 100) : 0,
        },
        {
          label: "Staff",
          value: `${sub.staff_used} / ${sub.staff_limit}`,
          pct: sub.staff_limit > 0 ? Math.min(100, (sub.staff_used / sub.staff_limit) * 100) : 0,
        },
        {
          label: "OCR scans",
          value: `${sub.ocr_used} / ${sub.ocr_limit.toLocaleString("en-IN")}`,
          pct: sub.ocr_limit > 0 ? Math.min(100, (sub.ocr_used / sub.ocr_limit) * 100) : 0,
        },
        {
          label: "Storage",
          value: `${sub.storage_used_gb} / ${sub.storage_limit_gb} GB`,
          pct:
            sub.storage_limit_gb > 0
              ? Math.min(100, (sub.storage_used_gb / sub.storage_limit_gb) * 100)
              : 0,
        },
      ]
    : [];

  return (
    <PermissionGuard
      requireSuperAdmin
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F4F6F6] p-4">
          <AccessDeniedCard />
        </div>
      }
    >
      <div className="min-h-screen w-full bg-[#F4F6F6] text-[#111827]">
        <div className="w-full space-y-5 px-4 py-5 sm:px-6 lg:px-8">
          <SuperAdminHeader activeTab="subscriptions" />

          <Link
            href="/superadmin/subscriptions"
            className="inline-flex items-center gap-1 text-sm font-medium text-[#4B5563] hover:text-[#111827]"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Subscriptions</span>
          </Link>

          {detailQuery.isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-16 w-full rounded-2xl" />
              <Skeleton className="h-72 w-full rounded-2xl" />
            </div>
          ) : !sub ? (
            <div className="rounded-2xl border bg-white p-10 text-center text-sm text-[#6B7280]">
              Subscription not found.
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-2xl font-bold tracking-tight text-[#111827] sm:text-[28px]">
                    {sub.organisation_name}
                  </h1>
                  <SubscriptionStatusPill status={sub.status} />
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => toast.success(`Reminder sent to ${sub.organisation_name}.`)}
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#111827] transition-colors hover:bg-[#F9FAFB]"
                  >
                    <Mail className="h-4 w-4 text-[#374151]" />
                    <span>Send Reminder</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setLastInvoice(null);
                      setPaymentRef(`PAY-${Date.now().toString().slice(-6)}`);
                      setPaymentModalOpen(true);
                    }}
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-[#104D45] bg-white px-4 text-sm font-semibold text-[#104D45] transition-colors hover:bg-[#ECFDF5]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Record Payment</span>
                  </button>

                  <button
                    type="button"
                    disabled={renewMutation.isPending}
                    onClick={() => renewMutation.mutate(sub.id)}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-[#104D45] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#0B3B35]"
                  >
                    <RefreshCw className="h-4 w-4" />
                    <span>Renew Subscription</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <section className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs lg:col-span-6">
                  <div>
                    <h2 className="mb-4 text-lg font-bold text-[#111827]">Subscription Details</h2>

                    <dl className="divide-y divide-[#F3F4F6] text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-4 py-3">
                        <div className="flex items-center gap-6">
                          <dt className="text-[#4B5563]">Plan</dt>
                          <dd className="rounded-md bg-[#F3F4F6] px-2.5 py-0.5 font-semibold text-[#111827]">
                            {sub.plan_name}
                          </dd>
                        </div>
                        <div className="flex items-center gap-6">
                          <dt className="text-[#4B5563]">Billing cycle</dt>
                          <dd className="rounded-md bg-[#F3F4F6] px-2.5 py-0.5 font-semibold text-[#111827]">
                            {sub.billing_cycle}
                          </dd>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-2">
                        <dt className="text-[#4B5563]">Started</dt>
                        <dd className="font-medium text-[#111827]">
                          {formatDate(sub.started_at, "dd MMM yyyy")}
                        </dd>
                      </div>
                      <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-2">
                        <dt className="text-[#4B5563]">Expires</dt>
                        <dd className="font-medium text-[#111827]">
                          {formatDate(sub.expires_at, "dd MMM yyyy")}
                        </dd>
                      </div>
                      <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-2">
                        <dt className="text-[#4B5563]">Grace period</dt>
                        <dd className="font-medium text-[#111827]">{sub.grace_period_days} days</dd>
                      </div>
                      <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-2">
                        <dt className="text-[#4B5563]">Access after expiry</dt>
                        <dd className="font-medium text-[#111827]">{sub.access_after_expiry}</dd>
                      </div>
                      <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-2">
                        <dt className="text-[#4B5563]">Payment verification</dt>
                        <dd>
                          <PaymentStatusPill payment={sub.payment_status} />
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[#F3F4F6] pt-4 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => toast.info("Change Plan")}
                      className="inline-flex items-center gap-1.5 text-[#104D45] hover:underline"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Change Plan
                    </button>
                    <button
                      type="button"
                      onClick={() => toast.info("Extend Validity")}
                      className="inline-flex items-center gap-1.5 text-[#104D45] hover:underline"
                    >
                      <Calendar className="h-3.5 w-3.5" /> Extend Validity
                    </button>
                    <button
                      type="button"
                      onClick={() => toast.info("Extend Trial")}
                      className="inline-flex items-center gap-1.5 text-[#104D45] hover:underline"
                    >
                      <FlaskConical className="h-3.5 w-3.5" /> Extend Trial
                    </button>
                    <button
                      type="button"
                      disabled={cancelMutation.isPending}
                      onClick={() => cancelMutation.mutate(sub.id)}
                      className="inline-flex items-center gap-1.5 text-[#4B5563] hover:text-[#B91C1C] hover:underline"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Cancel Subscription
                    </button>
                  </div>
                </section>

                <section className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs lg:col-span-6">
                  <div>
                    <h2 className="mb-5 text-lg font-bold text-[#111827]">Plan Usage</h2>
                    <div className="space-y-5">
                      {usageRows.map((row) => (
                        <div
                          key={row.label}
                          className="grid grid-cols-12 items-center gap-3 text-sm"
                        >
                          <span className="col-span-3 font-medium text-[#111827]">{row.label}</span>
                          <div className="col-span-6 h-2.5 overflow-hidden rounded-full bg-[#E5E7EB]">
                            <div
                              className="h-full rounded-full bg-[#9AE643]"
                              style={{ width: `${row.pct}%` }}
                            />
                          </div>
                          <span className="col-span-3 text-right font-semibold text-[#111827]">
                            {row.value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-[#F3F4F6] pt-4 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#104D45]">
                      <ShieldCheck className="h-4 w-4 text-[#16A34A]" />
                      Usage limits enforced
                    </span>
                    <span className="text-[#4B5563]">Activation follows verified payment</span>
                  </div>
                </section>
              </div>

              <section className="rounded-2xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-lg font-bold text-[#111827]">
                    Payment &amp; Subscription History
                  </h2>
                  <button
                    type="button"
                    onClick={() => toast.info("Record Payment")}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-[#104D45] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0B3B35]"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Record Payment</span>
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="bg-[#F9FAFB] text-xs font-semibold text-[#374151]">
                        <th className="rounded-l-lg px-4 py-3">Date</th>
                        <th className="px-4 py-3">Event</th>
                        <th className="px-4 py-3">Amount</th>
                        <th className="px-4 py-3">Reference</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="rounded-r-lg px-4 py-3 text-right">Invoice</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3F4F6]">
                      {sub.history.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-8 text-center text-sm text-[#6B7280]">
                            No payment or subscription events recorded yet.
                          </td>
                        </tr>
                      ) : (
                        sub.history.map((item) => (
                          <tr key={item.id} className="transition-colors hover:bg-[#F9FAFB]">
                            <td className="px-4 py-3.5 font-medium text-[#111827]">
                              {formatDate(item.created_at, "dd MMM yyyy")}
                            </td>
                            <td className="px-4 py-3.5 text-[#374151]">{item.event}</td>
                            <td className="px-4 py-3.5 font-medium text-[#111827]">
                              {item.amount
                                ? `₹${Number(item.amount).toLocaleString("en-IN")}`
                                : "—"}
                            </td>
                            <td className="px-4 py-3.5 text-[#374151]">{item.reference}</td>
                            <td className="px-4 py-3.5">
                              <span
                                className={
                                  item.status === "Verified"
                                    ? "inline-flex items-center gap-1.5 rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]"
                                    : "inline-flex items-center gap-1.5 rounded-full bg-[#F3F4F6] px-3 py-1 text-xs font-semibold text-[#374151]"
                                }
                              >
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                {item.status}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-right">
                              {item.amount && Number(item.amount) > 0 ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    downloadSubscriptionInvoice({
                                      invoiceNumber: `INV-${item.reference}`,
                                      date: item.created_at,
                                      organisationName: sub.organisation_name,
                                      planName: sub.plan_name,
                                      billingCycle: sub.billing_cycle,
                                      centresCount: sub.centres_used,
                                      amount: Number(item.amount),
                                      reference: item.reference,
                                      status: item.status,
                                    })
                                  }
                                  className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white px-3 text-xs font-semibold text-[#104D45] hover:bg-[#F9FAFB]"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                  <span>Invoice</span>
                                </button>
                              ) : (
                                <span className="text-xs text-[#9CA3AF]">—</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </div>
      </div>

      <Dialog open={paymentModalOpen} onOpenChange={setPaymentModalOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>{lastInvoice ? "Payment Recorded" : "Record Payment"}</DialogTitle>
            <DialogDescription>
              {lastInvoice
                ? "Payment verified! You can download the invoice right away."
                : `Record a verified payment for ${sub?.organisation_name ?? "subscription"}.`}
            </DialogDescription>
          </DialogHeader>
          {lastInvoice ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#C6EFA4] bg-[#E5F9D4]/50 p-4 text-sm text-[#166534]">
                <div className="font-bold">₹{lastInvoice.amount.toLocaleString("en-IN")} Paid</div>
                <div className="text-xs">Reference: {lastInvoice.reference}</div>
              </div>
              <DialogFooter>
                <button
                  type="button"
                  onClick={() => setPaymentModalOpen(false)}
                  className="h-10 rounded-lg border px-4 text-sm font-medium"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => downloadSubscriptionInvoice(lastInvoice)}
                  className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#104D45] px-4 text-sm font-semibold text-white"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Invoice</span>
                </button>
              </DialogFooter>
            </div>
          ) : (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!sub) return;
                const amt = Number(paymentAmount);
                if (!amt || amt <= 0 || !paymentRef.trim()) return;
                await recordPaymentMutation.mutateAsync({
                  id: sub.id,
                  payload: { amount: amt, reference: paymentRef.trim() },
                });
                setLastInvoice({
                  invoiceNumber: `INV-${paymentRef.trim()}`,
                  date: new Date().toISOString(),
                  organisationName: sub.organisation_name,
                  planName: sub.plan_name,
                  billingCycle: sub.billing_cycle,
                  centresCount: sub.centres_used,
                  amount: amt,
                  reference: paymentRef.trim(),
                  status: "Verified",
                });
              }}
              className="space-y-3"
            >
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">Amount (₹)</label>
                <input
                  type="number"
                  min="1"
                  required
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="border-input h-10 w-full rounded-lg border px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">
                  Payment Reference (UPI / Bank / Cash)
                </label>
                <input
                  type="text"
                  required
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  className="border-input h-10 w-full rounded-lg border px-3 text-sm"
                />
              </div>
              <DialogFooter>
                <button
                  type="button"
                  onClick={() => setPaymentModalOpen(false)}
                  className="h-10 rounded-lg border px-4 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={recordPaymentMutation.isPending}
                  className="h-10 rounded-lg bg-[#104D45] px-4 text-sm font-semibold text-white"
                >
                  {recordPaymentMutation.isPending ? "Recording..." : "Confirm Payment"}
                </button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </PermissionGuard>
  );
}
