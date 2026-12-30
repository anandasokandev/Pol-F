import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { OrganisationsView } from "@/components/superadmin/organisations-view";
import type { OrganisationSummary, PlanRecord } from "@/features/superadmin/types/superadmin.types";

const pushMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

vi.mock("@/features/auth/components/permission-guard", () => ({
  PermissionGuard: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const sampleOrgWithoutSub: OrganisationSummary = {
  id: "org-1",
  code: "ORG-101",
  name: "Green Air PUC",
  owner_name: "Ajay Menon",
  owner_phone: "9876543210",
  owner_email: "ajay@example.com",
  owner_user_id: "user-1",
  has_login_account: true,
  plan_name: null,
  subscription_id: null,
  subscription_code: null,
  subscription_status: null,
  has_active_subscription: false,
  billing_cycle: null,
  expires_at: null,
  pricing_model: "Flat",
  monthly_price: null,
  yearly_price: null,
  centres_used: 0,
  centres_limit: 0,
  purchased_centres: null,
  status: "Active",
  created_at: "2026-12-20T10:00:00Z",
};

const perCentrePlan: PlanRecord = {
  id: "plan-1",
  slug: "diamond-year",
  name: "Diamond Year",
  pricing_model: "Per-Centre",
  monthly_price: "99.00",
  yearly_price: "999.00",
  is_custom: false,
  trial_enabled: true,
  trial_days: 14,
  max_centres: 10,
  max_staff: 3,
  ocr_scans_per_month: 500,
  document_storage_gb: 2,
  modules: [],
  whatsapp_enabled: false,
  included_messages: 0,
  extra_message_price: "0.80",
  subscribers_count: 1,
  status: "Active",
  created_at: "2026-12-20T10:00:00Z",
  updated_at: "2026-12-20T10:00:00Z",
};

vi.mock("@/features/superadmin/hooks/use-superadmin", () => ({
  useOrganisations: () => ({
    isLoading: false,
    data: {
      data: [sampleOrgWithoutSub],
      current_page: 1,
      page_size: 10,
      total_records: 1,
      total_pages: 1,
      counts: { All: 1, Active: 1, Trial: 0, Expired: 0, Suspended: 0 },
    },
  }),
  usePlans: () => ({
    isLoading: false,
    data: { data: [perCentrePlan] },
  }),
  useCreateOrganisation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateOrganisation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useCreateSubscription: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useRenewSubscription: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useRecordSubscriptionPayment: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useSubscriptionDetail: () => ({ data: undefined, isLoading: false }),
  useToggleOrganisationStatus: () => ({ mutate: vi.fn(), isPending: false }),
  useSetOrganisationPassword: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

function renderView() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <OrganisationsView />
    </QueryClientProvider>
  );
}

describe("OrganisationsView modals", () => {
  it("displays owner_email in View Organisation modal", async () => {
    const user = userEvent.setup();
    renderView();

    await user.click(screen.getByRole("button", { name: "View Green Air PUC" }));

    expect(await screen.findByText("ajay@example.com")).toBeInTheDocument();
  });

  it("pre-fills owner_email in Edit Organisation and Reset Password modals", async () => {
    const user = userEvent.setup();
    renderView();

    await user.click(screen.getByRole("button", { name: "More actions for Green Air PUC" }));
    await user.click(await screen.findByRole("menuitem", { name: /edit organisation/i }));

    const editEmailInput = await screen.findByLabelText(/owner email/i);
    expect(editEmailInput).toHaveValue("ajay@example.com");

    await user.click(screen.getByRole("button", { name: /cancel/i }));

    await user.click(screen.getByRole("button", { name: "More actions for Green Air PUC" }));
    await user.click(await screen.findByRole("menuitem", { name: /reset password/i }));

    const resetEmailInput = await screen.findByPlaceholderText(/owner@example\.com/i);
    expect(resetEmailInput).toHaveValue("ajay@example.com");
  });

  it("computes upfront Per-Centre billing in Manage Subscription modal", async () => {
    const user = userEvent.setup();
    renderView();

    await user.click(screen.getByRole("button", { name: "More actions for Green Air PUC" }));
    await user.click(
      await screen.findByRole("menuitem", { name: /manage subscription & payment/i })
    );

    const centresInput = await screen.findByDisplayValue("1");
    await user.clear(centresInput);
    await user.type(centresInput, "3");

    await waitFor(() => {
      expect(screen.getByDisplayValue("2997")).toBeInTheDocument();
    });
  });
});
