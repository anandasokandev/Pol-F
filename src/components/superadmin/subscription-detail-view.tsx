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
  useChangeSubscriptionPlan,
  useExtendSubscription,
  usePlans,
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
  const plansQuery = usePlans({ status: "Active" });
  const activePlans = plansQuery.data?.data ?? [];

  const renewMutation = useRenewSubscription();
  const recordPaymentMutation = useRecordSubscriptionPayment();
  const extendMutation = useExtendSubscription();
  const changePlanMutation = useChangeSubscriptionPlan();
  const cancelMutation = useCancelSubscription();

  const [paymentModalOpen, setPaymentModalOpen] = React.useState(false);
  const [paymentAmount, setPaymentAmount] = React.useState("99");
  const [paymentRef, setPaymentRef] = React.useState("");
  const [lastInvoice, setLastInvoice] = React.useState<SubscriptionInvoiceData | null>(null);

  const [renewOpen, setRenewOpen] = React.useState(false);
  const [renewPayAmount, setRenewPayAmount] = React.useState("");
  const [renewPayRef, setRenewPayRef] = React.useState("");

  const [changePlanOpen, setChangePlanOpen] = React.useState(false);
  const [selectedPlanId, setSelectedPlanId] = React.useState("");
  const [selectedCycle, setSelectedCycle] = React.useState<"Monthly" | "Yearly">("Monthly");
  const [selectedCentres, setSelectedCentres] = React.useState("1");
  const [changePayAmount, setChangePayAmount] = React.useState("");
  const [changePayRef, setChangePayRef] = React.useState("");
  const [refundDifference, setRefundDifference] = React.useState(false);

  const [extendOpen, setExtendOpen] = React.useState(false);
  const [extendMode, setExtendMode] = React.useState<"validity" | "trial">("validity");
  const [extendDays, setExtendDays] = React.useState("14");

  const [cancelOpen, setCancelOpen] = React.useState(false);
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
                    onClick={() => {
                      const plan = activePlans.find((p) => p.id === sub.plan_id);
                      const unit =
                        sub.billing_cycle === "Yearly"
                          ? Number(plan?.yearly_price ?? 0)
                          : Number(plan?.monthly_price ?? 0);
                      const mult =
                        plan?.pricing_model === "Per-Centre"
                          ? Math.max(1, sub.purchased_centres ?? sub.centres_used)
                          : 1;
                      setRenewPayAmount(unit > 0 ? String(unit * mult) : "");
                      setRenewPayRef(`PAY-${Date.now().toString().slice(-6)}`);
                      setRenewOpen(true);
                    }}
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
                      onClick={() => {
                        setSelectedPlanId(sub.plan_id);
                        setSelectedCycle(sub.billing_cycle);
                        setSelectedCentres(
                          String(Math.max(1, sub.purchased_centres ?? sub.centres_used))
                        );
                        setChangePayAmount("");
                        setChangePayRef(`PAY-${Date.now().toString().slice(-6)}`);
                        setRefundDifference(false);
                        setChangePlanOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 text-[#104D45] hover:underline"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Change Plan
                    </button>
                    {sub.status !== "Trial" ? (
                      <button
                        type="button"
                        onClick={() => {
                          setExtendMode("validity");
                          setExtendDays("30");
                          setExtendOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 text-[#104D45] hover:underline"
                      >
                        <Calendar className="h-3.5 w-3.5" /> Extend Validity
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setExtendMode("trial");
                          setExtendDays("14");
                          setExtendOpen(true);
                        }}
                        className="inline-flex items-center gap-1.5 text-[#104D45] hover:underline"
                      >
                        <FlaskConical className="h-3.5 w-3.5" /> Extend Trial
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={cancelMutation.isPending || sub.status === "Cancelled"}
                      onClick={() => setCancelOpen(true)}
                      className="inline-flex items-center gap-1.5 text-[#4B5563] hover:text-[#B91C1C] hover:underline disabled:opacity-50"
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
                    onClick={() => {
                      setLastInvoice(null);
                      setPaymentRef(`PAY-${Date.now().toString().slice(-6)}`);
                      setPaymentModalOpen(true);
                    }}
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
                                      pricingModel:
                                        sub.purchased_centres != null && sub.purchased_centres > 0
                                          ? "Per-Centre"
                                          : "Flat",
                                      centresCount: sub.purchased_centres ?? sub.centres_used,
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

      {/* Renew Subscription Confirmation Modal */}
      <Dialog open={renewOpen} onOpenChange={setRenewOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Renew Subscription</DialogTitle>
            <DialogDescription>
              Confirm renewal for {sub?.organisation_name} ({sub?.plan_name} · {sub?.billing_cycle}
              ). This will extend validity by {sub?.billing_cycle === "Yearly" ? "365" : "30"} days.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!sub) return;
              await renewMutation.mutateAsync(sub.id);
              const amt = Number(renewPayAmount);
              if (amt > 0) {
                await recordPaymentMutation.mutateAsync({
                  id: sub.id,
                  payload: {
                    amount: amt,
                    reference: renewPayRef.trim() || `PAY-${Date.now().toString().slice(-6)}`,
                  },
                });
              }
              setRenewOpen(false);
            }}
            className="space-y-4"
          >
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">
                  Payment Amount (₹, optional)
                </label>
                <input
                  type="number"
                  min="0"
                  value={renewPayAmount}
                  onChange={(e) => setRenewPayAmount(e.target.value)}
                  className="border-input h-10 w-full rounded-lg border px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[#374151]">
                  Payment Reference
                </label>
                <input
                  type="text"
                  value={renewPayRef}
                  onChange={(e) => setRenewPayRef(e.target.value)}
                  className="border-input h-10 w-full rounded-lg border px-3 text-sm"
                />
              </div>
            </div>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setRenewOpen(false)}
                className="h-10 rounded-lg border px-4 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={renewMutation.isPending || recordPaymentMutation.isPending}
                className="h-10 rounded-lg bg-[#104D45] px-4 text-sm font-semibold text-white"
              >
                {renewMutation.isPending ? "Renewing..." : "Confirm Renewal"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Change Plan Modal */}
      <Dialog open={changePlanOpen} onOpenChange={setChangePlanOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>Change Plan</DialogTitle>
            <DialogDescription>
              Switch {sub?.organisation_name} to a different plan or billing cycle.
            </DialogDescription>
          </DialogHeader>
          {(() => {
            const oldPlan = activePlans.find((p) => p.id === sub?.plan_id);
            const newPlan = activePlans.find((p) => p.id === selectedPlanId);
            const oldRate =
              sub?.billing_cycle === "Yearly"
                ? Number(oldPlan?.yearly_price ?? 0)
                : Number(oldPlan?.monthly_price ?? 0);
            const oldMult =
              oldPlan?.pricing_model === "Per-Centre"
                ? Math.max(1, sub?.purchased_centres ?? sub?.centres_used ?? 1)
                : 1;
            const oldTotal = oldRate * oldMult;

            const newRate =
              selectedCycle === "Yearly"
                ? Number(newPlan?.yearly_price ?? 0)
                : Number(newPlan?.monthly_price ?? 0);
            const newMult =
              newPlan?.pricing_model === "Per-Centre"
                ? Math.max(1, Number(selectedCentres) || 1)
                : 1;
            const newTotal = newRate * newMult;

            const totalDays = sub?.billing_cycle === "Yearly" ? 365 : 30;
            const newCycleDays = selectedCycle === "Yearly" ? 365 : 30;
            const remainingDays = sub?.expires_at
              ? Math.max(
                  0,
                  Math.ceil(
                    (new Date(sub.expires_at).getTime() - Date.now()) / (24 * 60 * 60 * 1000)
                  )
                )
              : 0;
            const remainingCredit = oldTotal * (remainingDays / totalDays);
            const newRemainingCost = newTotal * (remainingDays / newCycleDays);
            const oldDailyRate = totalDays > 0 ? oldTotal / totalDays : 0;
            const newDailyRate = newCycleDays > 0 ? newTotal / newCycleDays : 0;
            const isYearlyToMonthly =
              sub?.billing_cycle === "Yearly" && selectedCycle === "Monthly";
            const isMonthlyToYearly =
              sub?.billing_cycle === "Monthly" && selectedCycle === "Yearly";
            const proratedDiff = isMonthlyToYearly
              ? Math.max(0, Math.round(newTotal - remainingCredit))
              : Math.max(0, Math.round(newRemainingCost - remainingCredit));
            const newCentreLimit =
              newPlan?.pricing_model === "Per-Centre"
                ? Math.max(1, Number(selectedCentres) || 1)
                : (newPlan?.max_centres ?? 0);
            const exceedsCentreLimit = Boolean(
              sub && newPlan && sub.centres_used > newCentreLimit
            );
            const isDowngradeOrCreditSwitch =
              isYearlyToMonthly || (newTotal > 0 && newDailyRate < oldDailyRate);
            const refundAmount = isYearlyToMonthly
              ? Math.max(0, Math.round(remainingCredit - newTotal))
              : isDowngradeOrCreditSwitch
                ? Math.max(0, Math.round(remainingCredit - newRemainingCost))
                : 0;
            const convertedDays =
              isDowngradeOrCreditSwitch && newDailyRate > 0
                ? isYearlyToMonthly
                  ? Math.max(30, Math.round(remainingCredit / newDailyRate))
                  : Math.max(remainingDays, Math.round(remainingCredit / newDailyRate))
                : remainingDays;
            const convertedExpiry = new Date(Date.now() + convertedDays * 24 * 60 * 60 * 1000);
            const monthlyRefundExpiry = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
            const yearlyUpgradeExpiry = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000);

            return (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!sub || !selectedPlanId || exceedsCentreLimit) return;
                  const amt = !isDowngradeOrCreditSwitch ? Number(changePayAmount) || 0 : 0;
                  await changePlanMutation.mutateAsync({
                    id: sub.id,
                    payload: {
                      plan_id: selectedPlanId,
                      billing_cycle: selectedCycle,
                      ...(newPlan?.pricing_model === "Per-Centre"
                        ? { purchased_centres: Math.max(1, Number(selectedCentres) || 1) }
                        : {}),
                      ...(isDowngradeOrCreditSwitch
                        ? { refund_difference: refundDifference }
                        : {}),
                      ...(amt > 0
                        ? {
                            payment_amount: amt,
                            payment_reference:
                              changePayRef.trim() || `PAY-${Date.now().toString().slice(-6)}`,
                          }
                        : {}),
                    },
                  });
                  setChangePlanOpen(false);
                }}
                className="space-y-4"
              >
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#374151]">Plan</label>
                  <select
                    required
                    value={selectedPlanId}
                    onChange={(e) => {
                      const pid = e.target.value;
                      setSelectedPlanId(pid);
                      const np = activePlans.find((p) => p.id === pid);
                      const nr =
                        selectedCycle === "Yearly"
                          ? Number(np?.yearly_price ?? 0)
                          : Number(np?.monthly_price ?? 0);
                      const nm =
                        np?.pricing_model === "Per-Centre"
                          ? Math.max(1, Number(selectedCentres) || 1)
                          : 1;
                      const diff = Math.max(
                        0,
                        Math.round(
                          ((nr * nm - oldTotal) * Math.min(remainingDays, totalDays)) / totalDays
                        )
                      );
                      setChangePayAmount(diff > 0 ? String(diff) : "");
                    }}
                    className="border-input h-10 w-full rounded-lg border bg-white px-3 text-sm"
                  >
                    {activePlans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.pricing_model})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-[#374151]">
                    Billing Cycle
                  </label>
                  <select
                    value={selectedCycle}
                    onChange={(e) => {
                      const nextCycle = e.target.value as "Monthly" | "Yearly";
                      setSelectedCycle(nextCycle);
                      const nr =
                        nextCycle === "Yearly"
                          ? Number(newPlan?.yearly_price ?? 0)
                          : Number(newPlan?.monthly_price ?? 0);
                      const diff = Math.max(
                        0,
                        Math.round(
                          ((nr * newMult - oldTotal) * Math.min(remainingDays, totalDays)) /
                            totalDays
                        )
                      );
                      setChangePayAmount(diff > 0 ? String(diff) : "");
                    }}
                    className="border-input h-10 w-full rounded-lg border bg-white px-3 text-sm"
                  >
                    <option value="Monthly">Monthly</option>
                    <option value="Yearly">Yearly</option>
                  </select>
                </div>
                {newPlan?.pricing_model === "Per-Centre" ? (
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#374151]">
                      Purchased Centres
                    </label>
                    <input
                      type="number"
                      min={Math.max(1, sub?.centres_used ?? 1)}
                      value={selectedCentres}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSelectedCentres(val);
                        const nm = Math.max(1, Number(val) || 1);
                        const diff = Math.max(
                          0,
                          Math.round(
                            ((newRate * nm - oldTotal) * Math.min(remainingDays, totalDays)) /
                              totalDays
                          )
                        );
                        setChangePayAmount(diff > 0 ? String(diff) : "");
                      }}
                      className="border-input h-10 w-full rounded-lg border px-3 text-sm"
                    />
                  </div>
                ) : null}

                <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-xs">
                  <div className="flex justify-between text-[#4B5563]">
                    <span>Current Plan ({sub?.billing_cycle})</span>
                    <span className="font-semibold text-[#111827]">
                      ₹{oldTotal.toLocaleString("en-IN")}
                    </span>
                  </div>
                  <div className="mt-1 flex justify-between text-[#4B5563]">
                    <span>New Plan ({selectedCycle})</span>
                    <span className="font-semibold text-[#111827]">
                      ₹{newTotal.toLocaleString("en-IN")}
                    </span>
                  </div>
                  {isDowngradeOrCreditSwitch ? (
                    refundDifference ? (
                      <>
                        <div className="mt-1 flex justify-between border-t border-[#E5E7EB] pt-1.5 text-[#B45309]">
                          <span>
                            {isYearlyToMonthly
                              ? "Amount to Refund (after 1st month)"
                              : `Amount to Refund (${remainingDays} days diff)`}
                          </span>
                          <span className="font-bold">₹{refundAmount.toLocaleString("en-IN")}</span>
                        </div>
                        <div className="mt-1 flex justify-between text-[#374151]">
                          <span>
                            {isYearlyToMonthly
                              ? "Next Expiry Date (1 month)"
                              : "Next Expiry Date (unchanged)"}
                          </span>
                          <span className="font-semibold text-[#111827]">
                            {isYearlyToMonthly
                              ? formatDate(monthlyRefundExpiry.toISOString())
                              : sub?.expires_at
                                ? formatDate(sub.expires_at)
                                : "—"}
                          </span>
                        </div>
                      </>
                    ) : (
                      <div className="mt-1 flex justify-between border-t border-[#E5E7EB] pt-1.5 text-[#104D45]">
                        <span>Extended Validity ({convertedDays} days from today)</span>
                        <span className="font-bold">
                          {formatDate(convertedExpiry.toISOString())}
                        </span>
                      </div>
                    )
                  ) : (
                    <>
                      <div className="mt-1 flex justify-between border-t border-[#E5E7EB] pt-1.5 text-[#104D45]">
                        <span>
                          {isMonthlyToYearly
                            ? "New Yearly Total (minus credit)"
                            : `Prorated Upgrade (${remainingDays} days left)`}
                        </span>
                        <span className="font-bold">₹{proratedDiff.toLocaleString("en-IN")}</span>
                      </div>
                      {isMonthlyToYearly ? (
                        <div className="mt-1 flex justify-between text-[#374151]">
                          <span>New Expiry Date (365 days)</span>
                          <span className="font-semibold text-[#111827]">
                            {formatDate(yearlyUpgradeExpiry.toISOString())}
                          </span>
                        </div>
                      ) : null}
                    </>
                  )}
                </div>

                {exceedsCentreLimit ? (
                  <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-800">
                    Cannot downgrade: this organisation currently uses{" "}
                    <strong>{sub?.centres_used}</strong> centres, which exceeds{" "}
                    <strong>{newPlan?.name}</strong>&apos;s limit of{" "}
                    <strong>{newCentreLimit}</strong>.
                  </div>
                ) : null}

                {isDowngradeOrCreditSwitch ? (
                  <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white p-3 text-xs font-medium text-[#111827]">
                    <input
                      type="checkbox"
                      checked={refundDifference}
                      onChange={(e) => setRefundDifference(e.target.checked)}
                      className="h-4 w-4 rounded"
                    />
                    <span>
                      {isYearlyToMonthly
                        ? "Keep 1 month only and refund remaining balance"
                        : "Refund price difference (if unchecked, remaining credit extends validity)"}
                    </span>
                  </label>
                ) : (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#374151]">
                        Upgrade Payment (₹, optional)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={changePayAmount}
                        onChange={(e) => setChangePayAmount(e.target.value)}
                        placeholder={String(proratedDiff)}
                        className="border-input h-10 w-full rounded-lg border px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#374151]">
                        Payment Reference
                      </label>
                      <input
                        type="text"
                        value={changePayRef}
                        onChange={(e) => setChangePayRef(e.target.value)}
                        className="border-input h-10 w-full rounded-lg border px-3 text-sm"
                      />
                    </div>
                  </div>
                )}

                <DialogFooter>
                  <button
                    type="button"
                    onClick={() => setChangePlanOpen(false)}
                    className="h-10 rounded-lg border px-4 text-sm font-medium"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={changePlanMutation.isPending || exceedsCentreLimit}
                    className="h-10 rounded-lg bg-[#104D45] px-4 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {changePlanMutation.isPending ? "Updating..." : "Save Plan"}
                  </button>
                </DialogFooter>
              </form>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Extend Validity / Trial Modal */}
      <Dialog open={extendOpen} onOpenChange={setExtendOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>
              {extendMode === "trial" ? "Extend Trial" : "Extend Validity"}
            </DialogTitle>
            <DialogDescription>
              Add extra days to {sub?.organisation_name}&apos;s current expiry date.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!sub) return;
              const days = Math.max(1, Math.min(365, Number(extendDays) || 1));
              await extendMutation.mutateAsync({ id: sub.id, days });
              setExtendOpen(false);
            }}
            className="space-y-4"
          >
            <div>
              <label className="mb-1 block text-xs font-medium text-[#374151]">
                Days to Add (1–365)
              </label>
              <input
                type="number"
                min="1"
                max="365"
                required
                value={extendDays}
                onChange={(e) => setExtendDays(e.target.value)}
                className="border-input h-10 w-full rounded-lg border px-3 text-sm"
              />
            </div>
            <DialogFooter>
              <button
                type="button"
                onClick={() => setExtendOpen(false)}
                className="h-10 rounded-lg border px-4 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={extendMutation.isPending}
                className="h-10 rounded-lg bg-[#104D45] px-4 text-sm font-semibold text-white"
              >
                {extendMutation.isPending ? "Extending..." : "Extend"}
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Cancel Subscription Confirmation Modal */}
      <Dialog open={cancelOpen} onOpenChange={setCancelOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>Cancel Subscription</DialogTitle>
            <DialogDescription>
              Are you sure you want to cancel {sub?.organisation_name}&apos;s subscription (
              {sub?.code})? They will immediately lose access to `/desk`.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <button
              type="button"
              onClick={() => setCancelOpen(false)}
              className="h-10 rounded-lg border px-4 text-sm font-medium"
            >
              Keep Subscription
            </button>
            <button
              type="button"
              disabled={cancelMutation.isPending}
              onClick={async () => {
                if (!sub) return;
                await cancelMutation.mutateAsync(sub.id);
                setCancelOpen(false);
              }}
              className="h-10 rounded-lg bg-[#B91C1C] px-4 text-sm font-semibold text-white"
            >
              {cancelMutation.isPending ? "Cancelling..." : "Confirm Cancel"}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PermissionGuard>
  );
}
