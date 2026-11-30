"use client";

import {
  ArrowRightIcon,
  CheckCircle2Icon,
  CircleDashedIcon,
  CircleHelpIcon,
  MinusCircleIcon,
  OctagonAlertIcon,
  RefreshCwIcon,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { PageHeader, Panel } from "@/components/ui/page";
import { StatusBadge } from "@/components/ui/status-badge";
import { LoadingButton } from "@/components/ui/spinner";
import { ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import Link from "next/link";
import { ApiError } from "@/lib/api/errors";
import { toApiError } from "@/lib/format";
import { cn } from "@/lib/utils";
import { whatsappService } from "@/services/whatsapp";
import { useSession } from "@/stores/session-context";
import { useUiMode } from "@/stores/ui-mode";
import type { SetupState, SetupStatus, SetupStep } from "@/types/api";

import { EmbeddedSignupButton } from "../numbers/embedded-signup-button";
import {
  OVERALL_LABEL,
  OVERALL_TONE,
  STATE_LABEL,
  STATE_TONE,
  currentStep,
  evidenceRows,
  fixWhere,
  progressOf,
} from "./model";
import { TestMessagePanel } from "./test-message-panel";

const ICON = {
  verified: CheckCircle2Icon,
  pending: CircleDashedIcon,
  failed: OctagonAlertIcon,
  unsupported: MinusCircleIcon,
  unknown: CircleHelpIcon,
} satisfies Record<SetupState, unknown>;

const COLOUR: Record<SetupState, string> = {
  verified: "text-success",
  pending: "text-info",
  failed: "text-destructive",
  unsupported: "text-muted-foreground",
  unknown: "text-muted-foreground",
};

const SIMPLE_STEP_COPY: Record<string, { title: string; detail: Partial<Record<SetupState, string>> }> = {
  connection: {
    title: "Connect your WhatsApp account",
    detail: {
      pending: "Connect the WhatsApp account you want to use for this business.",
      failed: "WhatsApp couldn’t verify this connection. Reconnect the account, then check again.",
      unknown: "We haven’t been able to check this connection yet.",
      unsupported: "This connection method isn’t available right now. Ask your workspace administrator.",
    },
  },
  numbers: {
    title: "Check your WhatsApp phone number",
    detail: { pending: "Finish registering your number so it is ready to send and receive messages." },
  },
  webhook_server: {
    title: "Make sure this workspace can receive updates",
    detail: {
      failed:
        "A workspace administrator needs to finish a small technical setup before WhatsApp can send updates here.",
      verified: "This workspace is ready to receive updates from WhatsApp.",
    },
  },
  webhook_subscription: {
    title: "Allow WhatsApp to send updates here",
    detail: {
      failed: "WhatsApp is not sending message updates to this workspace yet.",
      verified: "WhatsApp is connected and can send message updates here.",
      unknown: "We have not been able to check this yet.",
    },
  },
  webhook_delivery: {
    title: "Check that updates are arriving",
    detail: {
      pending: "We are waiting for WhatsApp to send its first update here.",
      failed: "Some updates from WhatsApp could not be processed.",
      verified: "Updates from WhatsApp are arriving.",
    },
  },
  templates: {
    title: "Check your approved message templates",
    detail: {
      pending: "Approved templates let you start a conversation when the customer-service window is closed.",
    },
  },
  test_message: {
    title: "Send a test message",
    detail: { pending: "Review the message and approve it before it is sent to your test recipient." },
  },
};

function StepCard({
  step,
  index,
  advanced,
  highlight,
  children,
}: {
  step: SetupStep;
  index: number;
  advanced: boolean;
  highlight: boolean;
  children?: React.ReactNode;
}) {
  const Icon = ICON[step.state];
  const where = fixWhere(step);
  const rows = advanced ? evidenceRows(step.evidence) : [];
  return (
    <li
      aria-current={highlight ? "step" : undefined}
      className={cn("flex gap-3 px-4 py-4", highlight && "bg-brand-soft/30")}
    >
      <Icon aria-hidden className={cn("mt-0.5 size-5 shrink-0", COLOUR[step.state])} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-sm font-medium">
            {advanced ? <span className="text-muted-foreground">Step {index + 1}. </span> : null}
            {advanced ? step.title : (SIMPLE_STEP_COPY[step.id]?.title ?? step.title)}
          </h3>
          <StatusBadge tone={STATE_TONE[step.state]}>{STATE_LABEL[step.state]}</StatusBadge>
        </div>
        <p className="text-supporting mt-1">
          {advanced ? step.detail : (SIMPLE_STEP_COPY[step.id]?.detail[step.state] ?? step.detail)}
        </p>
        {step.next_step && step.state !== "verified" ? (
          <p className="mt-1 text-sm">
            <span className="font-medium">What to do: </span>
            {!advanced && step.fix_in === "administrator"
              ? "Ask your workspace administrator to complete this step, then come back here."
              : !advanced && step.id === "connection"
                ? "Reconnect your WhatsApp account, then check again."
                : step.next_step}
          </p>
        ) : null}
        {where ? <p className="text-caption mt-1">{where}</p> : null}
        {rows.length ? (
          <details className="mt-2">
            <summary className="text-supporting cursor-pointer text-sm">What this is based on</summary>
            <dl className="mt-1 grid grid-cols-[12rem_1fr] gap-x-3 gap-y-1 text-sm">
              {rows.map((row) => (
                <div key={row.label} className="contents">
                  <dt className="text-muted-foreground">{row.label}</dt>
                  <dd className="break-words">{row.value}</dd>
                </div>
              ))}
            </dl>
          </details>
        ) : null}
        {children ? <div className="mt-3">{children}</div> : null}
      </div>
    </li>
  );
}

export function SetupView() {
  const { business, hasPermission } = useSession();
  const { mode } = useUiMode();
  const toast = useToast();
  const [data, setData] = useState<SetupStatus | undefined>();
  const [error, setError] = useState<ApiError | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const alive = useRef(true);
  const canManage = hasPermission("numbers.manage");
  const canSend = hasPermission("messages.send");

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const load = useCallback(async () => {
    try {
      const fresh = await whatsappService.setup();
      if (!alive.current) return undefined;
      setData(fresh);
      setError(null);
      return fresh;
    } catch (cause) {
      if (alive.current) setError(toApiError(cause));
      return undefined;
    } finally {
      if (alive.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch on mount / business change
    void load();
  }, [load, business?.id]);

  /** Ask Meta again (verify + sync), then wait until the "last checked" time really moved. */
  async function refresh() {
    if (!data || data.accounts.length === 0) return;
    setRefreshing(true);
    const before = String(data.steps.find((s) => s.id === "connection")?.evidence.last_verified_at ?? "");
    try {
      await Promise.all(
        data.accounts.flatMap((a) => [
          whatsappService.requestVerify(a.id),
          whatsappService.requestSync(a.id),
        ]),
      );
      for (let attempt = 0; attempt < 10; attempt++) {
        await new Promise((resolve) => setTimeout(resolve, 2500));
        if (!alive.current) return;
        const fresh = await load();
        const after = String(
          fresh?.steps.find((s) => s.id === "connection")?.evidence.last_verified_at ?? "",
        );
        if (fresh && after && after !== before) {
          toast.success("Updated from Meta", "The status below is what Meta reported just now.");
          return;
        }
      }
      toast.info("Still waiting for Meta", "The refresh was requested but Meta has not answered yet.");
    } catch (cause) {
      toast.error("Couldn't refresh", toApiError(cause).message);
    } finally {
      if (alive.current) setRefreshing(false);
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Connect your WhatsApp" />
        <p className="text-supporting" role="status">
          Checking your setup…
        </p>
      </div>
    );
  }
  if (error) {
    return (
      <div className="flex flex-col gap-4">
        <PageHeader title="Connect your WhatsApp" />
        <ErrorState error={error} onRetry={() => void load()} />
      </div>
    );
  }
  if (!data) return null;

  const setupData = data;
  const { done, total } = progressOf(setupData.steps);
  const current = currentStep(setupData.steps, setupData.next_step);
  const advanced = mode === "advanced";
  const guided = setupData.capabilities.embedded_signup;
  const simpleSummary =
    setupData.overall === "ready"
      ? "WhatsApp is ready. Your test message arrived."
      : setupData.overall === "blocked" && setupData.server.state !== "verified"
        ? "A workspace administrator needs to finish one setup item."
        : current
          ? `Next: ${SIMPLE_STEP_COPY[current.id]?.title ?? current.title}.`
          : "Your WhatsApp setup is being checked.";
  const otherSteps = setupData.steps.filter((step) => step.id !== current?.id);

  function stepAction(step: SetupStep) {
    return (
      <>
        {step.id === "connection" && step.state !== "verified" ? (
          guided.state === "verified" ? (
            canManage && business ? (
              <EmbeddedSignupButton businessId={business.id} onConnected={() => void load()} />
            ) : (
              <p className="text-supporting">
                {business
                  ? "Only someone who can manage WhatsApp numbers can connect an account. Ask an administrator."
                  : "Choose a business first."}
              </p>
            )
          ) : (
            <p className="text-supporting">
              {advanced
                ? guided.detail
                : "Guided connection isn’t available yet. Ask your workspace administrator to enable it."}
            </p>
          )
        ) : null}
        {step.id === "webhook_delivery" ? (
          <p className="text-caption">
            {setupData.capabilities.callback_check.detail}
            {advanced ? ` Callback address: ${setupData.webhook.callback_url}` : ""}
          </p>
        ) : null}
        {step.id === "test_message" ? (
          <TestMessagePanel setup={setupData} canSend={canSend} onChanged={() => void load()} />
        ) : null}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Connect WhatsApp and send your first message"
        description="Connect your account, send a test message to your phone, then you’re ready to message customers. We’ll show the exact message and ask before sending."
        actions={
          data.accounts.length ? (
            <LoadingButton size="sm" variant="outline" loading={refreshing} onClick={() => void refresh()}>
              <RefreshCwIcon aria-hidden /> {advanced ? "Refresh from Meta" : "Check connection again"}
            </LoadingButton>
          ) : null
        }
      />

      <section
        aria-label="Setup progress"
        className="bg-surface flex flex-wrap items-center justify-between gap-2 rounded-lg border px-4 py-3 shadow-xs"
      >
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{advanced ? data.summary : simpleSummary}</p>
          <p className="text-supporting">
            {done} of {total} {advanced ? "steps" : "checks"} complete. Your progress is saved automatically,
            so you can come back any time.
          </p>
          <progress
            aria-label="WhatsApp setup progress"
            value={done}
            max={Math.max(total, 1)}
            className="accent-primary mt-3 h-2 w-full max-w-xl overflow-hidden rounded-full"
          />
        </div>
        <StatusBadge tone={OVERALL_TONE[data.overall]}>{OVERALL_LABEL[data.overall]}</StatusBadge>
      </section>

      {data.overall === "ready" ? (
        <Link
          href="/inbox"
          className="bg-primary text-primary-foreground hover:bg-primary/90 inline-flex min-h-12 w-fit items-center rounded-xl px-5 text-base font-semibold"
        >
          Open your inbox <ArrowRightIcon aria-hidden className="ml-2 size-4" />
        </Link>
      ) : null}

      {data.server.state !== "verified" ? (
        <Panel title="Needs your administrator">
          <ul className="divide-y">
            <StepCard step={data.server} index={-1} advanced={advanced} highlight={false} />
          </ul>
        </Panel>
      ) : null}

      <Panel
        title="Your setup checklist"
        description="Start with the highlighted step. We’ll show you what to do next."
      >
        {advanced ? (
          <ol className="divide-y">
            {data.steps.map((step, index) => (
              <StepCard
                key={step.id}
                step={step}
                index={index}
                advanced
                highlight={current?.id === step.id && data.overall !== "ready"}
              >
                {stepAction(step)}
              </StepCard>
            ))}
          </ol>
        ) : current ? (
          <ol className="divide-y">
            <StepCard
              step={current}
              index={data.steps.indexOf(current)}
              advanced={false}
              highlight={data.overall !== "ready"}
            >
              {stepAction(current)}
            </StepCard>
          </ol>
        ) : (
          <p className="text-supporting px-4 py-4">Your setup is complete.</p>
        )}
        {!advanced && otherSteps.length > 0 ? (
          <details className="border-t px-4 py-3">
            <summary className="text-supporting cursor-pointer font-medium">
              See the other {otherSteps.length} setup checks
            </summary>
            <ol className="mt-2 divide-y rounded-lg border">
              {otherSteps.map((step) => (
                <StepCard
                  key={step.id}
                  step={step}
                  index={data.steps.indexOf(step)}
                  advanced={false}
                  highlight={false}
                />
              ))}
            </ol>
          </details>
        ) : null}
      </Panel>
    </div>
  );
}
