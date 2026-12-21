import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { AccessDeniedCard } from "@/components/shared/access-denied-card";

describe("Shared UI components", () => {
  it("renders AccessDeniedCard with back to sign in link", () => {
    render(<AccessDeniedCard />);
    expect(screen.getByText("Access Denied")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /back to sign in/i })).toHaveAttribute(
      "href",
      "/login"
    );
  });
});
