import Link from "next/link";

import { AuthShell } from "@/features/auth/auth-shell";
import { LoginForm } from "@/features/auth/login-form";

export default function LoginPage() {
  return (
    <AuthShell
      title="Welcome back"
      description="Sign in and pick up where your team left off."
      footer={
        <>
          Don&rsquo;t have an account yet?{" "}
          <Link href="/register" className="text-primary hover:underline">
            Create one
          </Link>
          .
        </>
      }
    >
      <LoginForm />
    </AuthShell>
  );
}
