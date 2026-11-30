"use client";

import { ArrowRightIcon, CheckCircle2Icon, CircleIcon } from "lucide-react";
import Link from "next/link";

import { Panel } from "@/components/ui/page";
import { useApiQuery } from "@/hooks/use-api-query";
import { whatsappService } from "@/services/whatsapp";
import { useSession } from "@/stores/session-context";
import type { PhoneNumber } from "@/types/api";

interface Step {
  id: string;
  label: string;
  description: string;
  done: boolean;
  href: string;
  cta: string;
}

/** A first-message path whose milestones come from real workspace data. */
export function OnboardingChecklist({ numbers }: { numbers: PhoneNumber[] | undefined }) {
  const { business, businesses, hasPermission, loading: sessionLoading } = useSession();
  const setup = useApiQuery(whatsappService.setup, [business?.id], Boolean(business));

  if (sessionLoading) return null;
  if (business && !hasPermission("numbers.view")) return null;

  const steps: Step[] = [
    {
      id: "business",
      label: "Create your workspace",
      description: "This is where your team’s WhatsApp conversations and campaigns live.",
      done: businesses.length > 0,
      href: "/settings",
      cta: "Set up workspace",
    },
  ];

  if (business && hasPermission("numbers.view")) {
    steps.push(
      {
        id: "whatsapp",
        label: "Connect WhatsApp",
        description: "Link the WhatsApp Business account you want to use.",
        done: Boolean(numbers && numbers.length > 0),
        href: "/setup",
        cta: "Connect WhatsApp",
      },
      {
        id: "test",
        label: "Check that messages work",
        description: "Send a test message to your phone. You’ll review it before sending.",
        done: setup.data?.overall === "ready",
        href: "/setup",
        cta: "Continue setup",
      },
    );
  }

  const remaining = steps.filter((step) => !step.done);
  const next = remaining[0];
  const completed = steps.length - remaining.length;

  return (
    <Panel
      title={remaining.length ? "Your first WhatsApp message" : "Your test message was sent"}
      description={
        remaining.length
          ? `${completed} of ${steps.length} steps complete. We’ll take you one step at a time.`
          : "WhatsApp is connected and your first message reached your test phone. You’re ready to message customers."
      }
    >
      <ol aria-label="New user setup steps" className="divide-y">
        {steps.map((step) => {
          const isNext = step.id === next?.id;
          return (
            <li
              key={step.id}
              aria-current={isNext ? "step" : undefined}
              className={`flex items-center justify-between gap-3 px-4 py-3 ${isNext ? "bg-brand-soft/40" : ""}`}
            >
              <span className="flex min-w-0 items-start gap-3">
                {step.done ? (
                  <CheckCircle2Icon aria-hidden className="text-success mt-0.5 size-5 shrink-0" />
                ) : (
                  <span className="text-muted-foreground mt-0.5 flex size-5 shrink-0 items-center justify-center">
                    <CircleIcon aria-hidden className="size-5" />
                  </span>
                )}
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{step.label}</span>
                  <span className="text-caption mt-0.5 block">{step.description}</span>
                </span>
              </span>
              {isNext ? (
                <Link
                  href={step.href}
                  className="text-primary shrink-0 text-sm font-semibold hover:underline"
                >
                  {step.cta} →
                </Link>
              ) : null}
            </li>
          );
        })}
      </ol>
      {!remaining.length && hasPermission("campaigns.manage") ? (
        <div className="flex flex-wrap gap-3 border-t px-4 py-4">
          <Link href="/contacts" className="text-primary text-sm font-semibold hover:underline">
            Add a customer
          </Link>
          <Link
            href="/campaigns?new=1"
            className="text-primary inline-flex items-center gap-1 text-sm font-semibold hover:underline"
          >
            Create a campaign <ArrowRightIcon aria-hidden className="size-4" />
          </Link>
        </div>
      ) : null}
    </Panel>
  );
}
