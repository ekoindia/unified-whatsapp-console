import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { Business, PhoneNumber } from "@/types/api";

import { OnboardingChecklist } from "./onboarding-checklist";

const setup = vi.fn();
vi.mock("@/services/whatsapp", () => ({
  whatsappService: { setup: (...args: unknown[]) => setup(...args) },
}));

let sessionState: {
  business: Business | null;
  businesses: Business[];
  hasPermission: (code: string) => boolean;
  loading: boolean;
};
vi.mock("@/stores/session-context", () => ({ useSession: () => sessionState }));

function business(): Business {
  return {
    id: "b1",
    name: "Acme",
    slug: "acme",
    description: "",
    status: "active",
    timezone: "UTC",
    business_account_count: 0,
    phone_number_count: 0,
    created_at: new Date().toISOString(),
  };
}

function numberRow(): PhoneNumber {
  return {
    id: "n1",
    business_account_id: "w1",
    display_phone_number: "+1 555 0100",
    verified_name: "Acme",
    label: "",
    status: "connected",
    quality_rating: "green",
    created_at: new Date().toISOString(),
  } as PhoneNumber;
}

describe("OnboardingChecklist", () => {
  beforeEach(() => {
    setup.mockReset();
    setup.mockResolvedValue({ overall: "not_started" });
  });

  it("shows nothing while the session is still loading", () => {
    sessionState = { business: null, businesses: [], hasPermission: () => true, loading: true };
    const { container } = render(<OnboardingChecklist numbers={undefined} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("starts with workspace creation when there is no business yet", () => {
    sessionState = { business: null, businesses: [], hasPermission: () => true, loading: false };
    render(<OnboardingChecklist numbers={undefined} />);
    expect(screen.getByText("Create your workspace")).toBeInTheDocument();
    expect(screen.queryByText("Connect WhatsApp")).not.toBeInTheDocument();
  });

  it("shows only the next step and keeps the checklist when setup is incomplete", async () => {
    const biz = business();
    sessionState = { business: biz, businesses: [biz], hasPermission: () => true, loading: false };
    render(<OnboardingChecklist numbers={[numberRow()]} />);
    await waitFor(() =>
      expect(
        screen.getByText("Send a test message to your phone. You’ll review it before sending."),
      ).toBeInTheDocument(),
    );
    expect(screen.getByText("2 of 3 steps complete. We’ll take you one step at a time.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Continue setup/ })).toBeInTheDocument();
  });

  it("shows a ready state after the first test message succeeds", async () => {
    setup.mockResolvedValueOnce({ overall: "ready" });
    const biz = business();
    sessionState = { business: biz, businesses: [biz], hasPermission: () => true, loading: false };
    render(<OnboardingChecklist numbers={[numberRow()]} />);
    expect(await screen.findByText("Your test message was sent")).toBeInTheDocument();
    expect(screen.getByText(/your first message reached your test phone/i)).toBeInTheDocument();
  });

  it("hides the checklist if the user cannot view WhatsApp numbers", () => {
    const biz = business();
    sessionState = {
      business: biz,
      businesses: [biz],
      hasPermission: (code) => code !== "numbers.view",
      loading: false,
    };
    const { container } = render(<OnboardingChecklist numbers={undefined} />);
    expect(container).toBeEmptyDOMElement();
  });
});
