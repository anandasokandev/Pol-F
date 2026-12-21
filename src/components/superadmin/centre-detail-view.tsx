"use client";

import { Ban, ChevronLeft, Clock, FileText, Pencil, RotateCcw, Users } from "lucide-react";
import Link from "next/link";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { toast } from "sonner";

import { AccessDeniedCard } from "@/components/shared/access-denied-card";
import { CentreStatusPill } from "@/components/superadmin/centres-view";
import { SuperAdminHeader } from "@/components/superadmin/superadmin-header";
import { Skeleton } from "@/components/ui/skeleton";
import { PermissionGuard } from "@/features/auth/components/permission-guard";
import { useCentreDetail, useToggleCentreAccess } from "@/features/superadmin/hooks/use-superadmin";
import { formatDate, formatDateTime } from "@/lib/utils";

export function CentreDetailView({ code }: { code: string }) {
  const detailQuery = useCentreDetail(code);
  const toggleMutation = useToggleCentreAccess();
  const centre = detailQuery.data;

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
          <SuperAdminHeader activeTab="centres" />

          <Link
            href="/superadmin/centres"
            className="inline-flex items-center gap-1 text-sm font-medium text-[#4B5563] hover:text-[#111827]"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Centres</span>
          </Link>

          {detailQuery.isLoading ? (
            <div className="space-y-4">
              <Skeleton className="h-16 w-full rounded-2xl" />
              <Skeleton className="h-72 w-full rounded-2xl" />
            </div>
          ) : !centre ? (
            <div className="rounded-2xl border bg-white p-10 text-center text-sm text-[#6B7280]">
              Centre not found.
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-3">
                  <h1 className="text-2xl font-bold tracking-tight text-[#111827] sm:text-[28px]">
                    {centre.name}
                  </h1>
                  <CentreStatusPill status={centre.status} />
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => toast.info(`Editing ${centre.name}`)}
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-[#E5E7EB] bg-white px-4 text-sm font-medium text-[#111827] transition-colors hover:bg-[#F9FAFB]"
                  >
                    <Pencil className="h-4 w-4 text-[#374151]" />
                    <span>Edit Centre</span>
                  </button>

                  <button
                    type="button"
                    disabled={toggleMutation.isPending}
                    onClick={() =>
                      toggleMutation.mutate({
                        code: centre.code,
                        restrict: centre.status !== "Restricted",
                      })
                    }
                    className={
                      centre.status === "Restricted"
                        ? "inline-flex h-10 items-center gap-2 rounded-full border border-[#BBF7D0] bg-[#ECFDF5] px-4 text-sm font-semibold text-[#166534] transition-colors hover:bg-[#DCFCE7]"
                        : "inline-flex h-10 items-center gap-2 rounded-full border border-[#FECACA] bg-[#FEF2F2] px-4 text-sm font-semibold text-[#B91C1C] transition-colors hover:bg-[#FEE2E2]"
                    }
                  >
                    {centre.status === "Restricted" ? (
                      <>
                        <RotateCcw className="h-4 w-4" />
                        <span>Restore Access</span>
                      </>
                    ) : (
                      <>
                        <Ban className="h-4 w-4" />
                        <span>Restrict Access</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <section className="rounded-2xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs lg:col-span-6">
                  <h2 className="mb-4 text-lg font-bold text-[#111827]">Centre Information</h2>
                  <dl className="divide-y divide-[#F3F4F6] text-sm">
                    <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-2">
                      <dt className="text-[#4B5563]">Centre name</dt>
                      <dd className="font-medium text-[#111827]">{centre.name}</dd>
                    </div>
                    <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-2">
                      <dt className="text-[#4B5563]">Registered organisation</dt>
                      <dd className="font-medium text-[#111827]">{centre.organisation_name}</dd>
                    </div>
                    <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-2">
                      <dt className="text-[#4B5563]">Official PUC centre code</dt>
                      <dd className="font-medium text-[#111827]">{centre.code}</dd>
                    </div>
                    <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-2">
                      <dt className="text-[#4B5563]">District</dt>
                      <dd className="font-medium text-[#111827]">{centre.district}</dd>
                    </div>
                    <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-2">
                      <dt className="text-[#4B5563]">Address</dt>
                      <dd className="font-medium text-[#111827]">{centre.address}</dd>
                    </div>
                    <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-2">
                      <dt className="text-[#4B5563]">Phone</dt>
                      <dd className="font-medium text-[#111827]">{centre.phone}</dd>
                    </div>
                    <div className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-2">
                      <dt className="text-[#4B5563]">Registration date</dt>
                      <dd className="font-medium text-[#111827]">
                        {formatDate(centre.created_at, "dd MMM yyyy")}
                      </dd>
                    </div>
                    <div className="grid grid-cols-1 gap-1 pt-3 sm:grid-cols-2">
                      <dt className="text-[#4B5563]">Account status</dt>
                      <dd>
                        <CentreStatusPill status={centre.status} />
                      </dd>
                    </div>
                  </dl>
                </section>

                <section className="flex flex-col justify-between rounded-2xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs lg:col-span-6">
                  <div>
                    <h2 className="mb-4 text-lg font-bold text-[#111827]">
                      Platform Usage &amp; Activity
                    </h2>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5">
                        <div className="flex items-center gap-2 text-xs font-medium text-[#4B5563]">
                          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#E5F9D4] text-[#104D45]">
                            <FileText className="h-3.5 w-3.5" />
                          </span>
                          <span>PUC records</span>
                        </div>
                        <div className="mt-2 text-xl font-bold text-[#111827]">
                          {centre.puc_records_count.toLocaleString("en-IN")}
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5">
                        <div className="flex items-center gap-2 text-xs font-medium text-[#4B5563]">
                          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#E5F9D4] text-[#104D45]">
                            <Users className="h-3.5 w-3.5" />
                          </span>
                          <span>Assigned staff</span>
                        </div>
                        <div className="mt-2 text-xl font-bold text-[#111827]">
                          {centre.staff_count}
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3.5">
                        <div className="flex items-center gap-2 text-xs font-medium text-[#4B5563]">
                          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-[#E5F9D4] text-[#104D45]">
                            <Clock className="h-3.5 w-3.5" />
                          </span>
                          <span>Last active</span>
                        </div>
                        <div className="mt-2 text-sm font-bold text-[#111827]">
                          {formatDateTime(centre.last_active_at)}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="mt-6">
                    <h3 className="mb-3 text-sm font-bold text-[#111827]">Weekly PUC Records</h3>
                    {centre.weekly_records.length === 0 ? (
                      <div className="flex h-[190px] items-center justify-center text-sm text-[#6B7280]">
                        No weekly PUC records yet.
                      </div>
                    ) : (
                      <div className="h-[190px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={centre.weekly_records}>
                            <CartesianGrid
                              strokeDasharray="3 3"
                              vertical={false}
                              stroke="#E5E7EB"
                            />
                            <XAxis dataKey="day" axisLine={false} tickLine={false} />
                            <YAxis axisLine={false} tickLine={false} />
                            <Tooltip />
                            <Bar dataKey="records" fill="#A3F03D" radius={[6, 6, 2, 2]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </div>
                </section>
              </div>

              <section
                id="staff"
                className="rounded-2xl border border-[#E5E7EB]/80 bg-white p-6 shadow-xs"
              >
                <h2 className="mb-4 text-lg font-bold text-[#111827]">Assigned Staff</h2>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="bg-[#F9FAFB] text-xs font-semibold text-[#374151]">
                        <th className="rounded-l-lg px-4 py-3">Name</th>
                        <th className="px-4 py-3">Role</th>
                        <th className="px-4 py-3">Phone</th>
                        <th className="px-4 py-3">Last Active</th>
                        <th className="rounded-r-lg px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F3F4F6]">
                      {centre.assigned_staff.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#6B7280]">
                            No staff assigned to this centre yet.
                          </td>
                        </tr>
                      ) : (
                        centre.assigned_staff.map((member) => (
                          <tr key={member.id} className="transition-colors hover:bg-[#F9FAFB]">
                            <td className="px-4 py-3.5 font-medium text-[#111827]">
                              {member.name}
                            </td>
                            <td className="px-4 py-3.5">
                              <span
                                className={
                                  member.role === "Manager"
                                    ? "inline-flex rounded-full bg-[#E5F9D4] px-3 py-1 text-xs font-semibold text-[#166534]"
                                    : "inline-flex rounded-full bg-[#F3F4F6] px-3 py-1 text-xs font-semibold text-[#374151]"
                                }
                              >
                                {member.role}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-[#374151]">{member.phone}</td>
                            <td className="px-4 py-3.5 text-[#374151]">
                              {formatDateTime(member.last_active_at)}
                            </td>
                            <td className="px-4 py-3.5">
                              <CentreStatusPill status={member.is_active ? "Active" : "Inactive"} />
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
    </PermissionGuard>
  );
}
