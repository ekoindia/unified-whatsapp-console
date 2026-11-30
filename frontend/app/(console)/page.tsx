"use client";

import { CommandHome } from "@/features/command/command-home";
import { GettingStarted } from "@/features/onboarding/getting-started";
import { useSession } from "@/stores/session-context";

export default function OverviewPage() {
  const { business, businesses } = useSession();
  if (businesses.length === 0) return <GettingStarted />;
  // Remount per business so no command result from another business survives a switch.
  return <CommandHome key={business?.id ?? "none"} />;
}
