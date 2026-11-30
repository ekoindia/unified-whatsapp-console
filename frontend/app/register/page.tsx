import Link from "next/link";

import { AuthShell } from "@/features/auth/auth-shell";
import { RegisterForm } from "@/features/auth/register-form";

export default function RegisterPage() {
  return (
    <AuthShell
      eyebrow="STEP 1 · CREATE YOUR ACCOUNT"
      title="Create your account"
      description="First, create your login. Then we’ll guide you to set up your workspace, connect WhatsApp, check a test message, add customers, and create your first campaign."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="text-primary hover:underline">
            Sign in
          </Link>
          .
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
