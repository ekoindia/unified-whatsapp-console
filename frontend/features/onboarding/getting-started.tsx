"use client";

import { ArrowRightIcon, Building2Icon, MessageCircleIcon, SmartphoneIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LoadingButton } from "@/components/ui/spinner";
import { ErrorState } from "@/components/ui/states";
import { ApiError } from "@/lib/api/errors";
import { businessService } from "@/services/businesses";
import { useSession } from "@/stores/session-context";

const NEXT_STEPS = [
  { icon: Building2Icon, title: "Name your workspace", detail: "Give this WhatsApp team a name." },
  {
    icon: SmartphoneIcon,
    title: "Connect WhatsApp",
    detail: "Sign in to Meta and choose your business number.",
  },
  {
    icon: MessageCircleIcon,
    title: "Send your first test message",
    detail: "Choose your phone number, review the message, then approve it to send.",
  },
];

export function GettingStarted() {
  const router = useRouter();
  const { active, hasPermission, activateCreatedBusiness } = useSession();
  const canCreate = hasPermission("businesses.manage");
  const [name, setName] = useState(active?.organization.name ?? "");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);

  async function createWorkspace(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = name.trim();
    if (!value || creating) return;
    setCreating(true);
    setError(null);
    try {
      const business = await businessService.create(value);
      activateCreatedBusiness(business);
      router.push("/setup");
    } catch (cause) {
      setError(cause instanceof ApiError ? cause : new ApiError(0, "CLIENT_ERROR", String(cause)));
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl py-4 sm:py-10">
      <div className="mb-8 max-w-2xl">
        <p className="text-primary mb-2 text-sm font-semibold">WELCOME · STEP 1 OF 3</p>
        <h1 className="text-page-title text-3xl sm:text-4xl">Let&apos;s send your first WhatsApp message.</h1>
        <p className="text-muted-foreground mt-3 max-w-xl text-base leading-7">
          Just three steps. We&apos;ll guide you through each one, and you can pause and come back whenever
          you like.
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.25fr)_minmax(17rem,0.75fr)]">
        <section
          className="bg-surface rounded-2xl border p-5 shadow-sm sm:p-8"
          aria-labelledby="workspace-title"
        >
          <div className="mb-6 flex items-start gap-4">
            <span className="bg-brand-soft text-primary flex size-11 shrink-0 items-center justify-center rounded-xl">
              <Building2Icon aria-hidden className="size-5" />
            </span>
            <div>
              <p className="text-caption">STEP 1 OF 3</p>
              <h2 id="workspace-title" className="text-section-title mt-1 text-lg">
                {canCreate ? "Name your workspace" : "Ask your administrator to set up a workspace"}
              </h2>
              <p className="text-supporting mt-1">
                A workspace keeps one team&apos;s WhatsApp numbers, customer chats, and message templates
                together.
              </p>
            </div>
          </div>

          {canCreate ? (
            <form onSubmit={(event) => void createWorkspace(event)} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Label htmlFor="workspace-name" className="text-sm">
                  What should we call this business?
                </Label>
                <Input
                  id="workspace-name"
                  autoFocus
                  autoComplete="organization"
                  maxLength={120}
                  placeholder="For example, Main store or Customer support"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className="h-12 text-base"
                  required
                />
                <p className="text-caption">You can add more workspaces later.</p>
              </div>
              {error ? <ErrorState error={error} inline /> : null}
              <div className="flex flex-col-reverse gap-3 pt-1 sm:flex-row sm:items-center">
                <LoadingButton
                  type="submit"
                  size="lg"
                  loading={creating}
                  disabled={!name.trim()}
                  className="min-h-12 sm:min-w-48"
                >
                  Continue <ArrowRightIcon aria-hidden />
                </LoadingButton>
                {active?.organization.name ? (
                  <p className="text-caption">For {active.organization.name}</p>
                ) : null}
              </div>
            </form>
          ) : (
            <p className="text-supporting bg-muted rounded-xl p-4">
              You don&apos;t have access to create a workspace. Ask your administrator to create one or give
              you access, then come back here.
            </p>
          )}
        </section>

        <aside className="bg-surface-muted rounded-2xl p-5 sm:p-6" aria-label="What happens next">
          <h2 className="text-section-title mb-5">Here&apos;s what happens next</h2>
          <ol className="flex flex-col gap-5">
            {NEXT_STEPS.map(({ icon: Icon, title, detail }, index) => (
              <li key={title} className="relative flex gap-3">
                {index < NEXT_STEPS.length - 1 ? (
                  <span aria-hidden className="bg-border absolute top-9 left-4 h-8 w-px" />
                ) : null}
                <span className="bg-surface text-primary z-10 flex size-8 shrink-0 items-center justify-center rounded-full border">
                  <Icon aria-hidden className="size-4" />
                </span>
                <span className="pt-0.5">
                  <span className="block text-sm font-medium">{title}</span>
                  <span className="text-supporting mt-0.5 block">{detail}</span>
                </span>
              </li>
            ))}
          </ol>
          <div className="border-border mt-6 border-t pt-4">
            <p className="text-supporting">
              Have access to your Meta business account ready. The first message is a test, and you approve it
              before it&apos;s sent.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
