import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { LoginForm } from "@/features/auth/components/login-form";
import { PermissionGuard } from "@/features/auth/components/permission-guard";

const pushMock = vi.fn();
const replaceMock = vi.fn();
const refreshMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: replaceMock,
    refresh: refreshMock,
  }),
  usePathname: () => "/login",
}));

vi.mock("@/features/auth/hooks/use-auth", () => ({
  useLogin: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
  useSession: () => ({ isLoading: false }),
  useIsSuperAdmin: () => true,
}));

function renderWithQuery(ui: React.ReactElement) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}>{ui}</QueryClientProvider>);
}

describe("LoginForm validation", () => {
  it("shows inline validation errors when submitting empty form", async () => {
    const user = userEvent.setup();
    renderWithQuery(<LoginForm />);

    await user.click(screen.getByRole("button", { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText(/phone number is required/i)).toBeInTheDocument();
      expect(screen.getByText(/password is required/i)).toBeInTheDocument();
    });
  });
});

describe("PermissionGuard", () => {
  it("renders children when Super Admin guard passes", () => {
    render(
      <PermissionGuard requireSuperAdmin fallback={<span>No Access</span>}>
        <span>Super Admin Content</span>
      </PermissionGuard>
    );

    expect(screen.getByText("Super Admin Content")).toBeInTheDocument();
  });
});
