"use client";

import Script from "next/script";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { ErrorState } from "@/components/ui/states";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LoadingButton } from "@/components/ui/spinner";
import { ApiError } from "@/lib/api/errors";
import { authService } from "@/services/auth";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme: "outline";
              size: "large";
              shape: "pill";
              text: "signup_with" | "signin_with";
              logo_alignment: "left";
              width: number;
            },
          ) => void;
        };
      };
    };
  }
}

function isMfaChallenge(value: unknown): value is { mfa_required: true } {
  return Boolean(value && typeof value === "object" && "mfa_required" in value && value.mfa_required);
}

function googleIcon() {
  return (
    <svg viewBox="0 0 48 48" role="img" aria-label="Google">
      <path
        fill="#4285F4"
        d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.7c3.9-3.6 6-8.9 6-15Z"
      />
      <path
        fill="#34A853"
        d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.7-5.1c-1.8 1.2-4 2-6.8 2-5.2 0-9.6-3.5-11.2-8.2H5.9v5.2C9.3 39.5 16.1 44 24 44Z"
      />
      <path fill="#FBBC05" d="M12.8 27.8a12 12 0 0 1 0-7.6V15H5.9a20 20 0 0 0 0 18Z" />
      <path
        fill="#EA4335"
        d="M24 12c3 0 5.7 1 7.8 3.1l5.9-5.9C34.1 5.9 29.5 4 24 4 16.1 4 9.3 8.5 5.9 15l6.9 5.2C14.4 15.5 18.8 12 24 12Z"
      />
    </svg>
  );
}

/** Google Identity Services button backed by the app's session-cookie endpoint. */
export function GoogleAuthOption({ intent }: { intent: "signin" | "signup" }) {
  const router = useRouter();
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim() ?? "";
  const buttonHost = useRef<HTMLDivElement>(null);
  const inFlight = useRef(false);
  const [scriptReady, setScriptReady] = useState(false);
  const [scriptFailed, setScriptFailed] = useState(false);
  const [error, setError] = useState<ApiError | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [mfaRequired, setMfaRequired] = useState(false);
  const [mfaCode, setMfaCode] = useState("");
  const [useRecoveryCode, setUseRecoveryCode] = useState(false);

  const onCredential = useCallback(
    async ({ credential }: { credential?: string }) => {
      if (!credential || inFlight.current) return;
      inFlight.current = true;
      setSubmitting(true);
      setError(null);
      try {
        const result = await authService.googleLogin(credential);
        if (isMfaChallenge(result)) {
          setMfaRequired(true);
          return;
        }
        router.replace("/");
      } catch (cause) {
        setError(cause instanceof ApiError ? cause : new ApiError(0, "CLIENT_ERROR", String(cause)));
      } finally {
        inFlight.current = false;
        setSubmitting(false);
      }
    },
    [router],
  );

  useEffect(() => {
    if (!clientId || !scriptReady || !buttonHost.current || !window.google?.accounts.id) return;
    const host = buttonHost.current;
    window.google.accounts.id.initialize({ client_id: clientId, callback: onCredential });
    window.google.accounts.id.renderButton(host, {
      theme: "outline",
      size: "large",
      shape: "pill",
      text: intent === "signup" ? "signup_with" : "signin_with",
      logo_alignment: "left",
      width: Math.max(220, Math.floor(host.getBoundingClientRect().width)),
    });
    return () => host.replaceChildren();
  }, [clientId, intent, onCredential, scriptReady]);

  async function verifyMfa(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const value = mfaCode.trim();
      await authService.verifyMfa(useRecoveryCode ? { recovery_code: value } : { code: value });
      router.replace("/");
    } catch (cause) {
      setError(cause instanceof ApiError ? cause : new ApiError(0, "CLIENT_ERROR", String(cause)));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="google-auth-section" aria-label="Google sign-in">
      {clientId ? (
        <Script
          src="https://accounts.google.com/gsi/client"
          strategy="afterInteractive"
          onReady={() => setScriptReady(true)}
          onError={() => setScriptFailed(true)}
        />
      ) : null}

      {!mfaRequired ? (
        <>
          <div className="auth-divider">
            <span>or continue with Google</span>
          </div>
          {clientId && !scriptFailed ? (
            <div
              ref={buttonHost}
              className="google-auth-root"
              aria-label={intent === "signup" ? "Sign up with Google" : "Sign in with Google"}
            />
          ) : (
            <button className="google-auth-fallback" type="button" disabled>
              {googleIcon()}
              <span>{intent === "signup" ? "Sign up with Google" : "Continue with Google"}</span>
            </button>
          )}
          {!clientId ? (
            <p className="google-auth-note">Google sign-in needs an app client ID to be enabled.</p>
          ) : null}
          {scriptFailed ? (
            <p className="google-auth-note">Google sign-in couldn’t load. Please try again later.</p>
          ) : null}
        </>
      ) : (
        <div className="google-mfa">
          <h3>One more security step</h3>
          <p>Enter a code from your authenticator app to finish signing in.</p>
          <form onSubmit={(event) => void verifyMfa(event)}>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={`google-mfa-${intent}`}>
                {useRecoveryCode ? "Recovery code" : "Authentication code"}
              </Label>
              <Input
                id={`google-mfa-${intent}`}
                autoComplete="one-time-code"
                inputMode={useRecoveryCode ? "text" : "numeric"}
                required
                autoFocus
                value={mfaCode}
                onChange={(event) => setMfaCode(event.target.value)}
                placeholder={useRecoveryCode ? "xxxxx-xxxxx" : "123456"}
              />
            </div>
            {error ? <ErrorState error={error} inline /> : null}
            <LoadingButton type="submit" size="lg" className="w-full" loading={submitting}>
              Verify and sign in
            </LoadingButton>
            <button
              className="text-caption text-primary hover:underline"
              type="button"
              onClick={() => {
                setUseRecoveryCode((current) => !current);
                setMfaCode("");
                setError(null);
              }}
            >
              {useRecoveryCode ? "Use an authenticator code" : "Use a recovery code"}
            </button>
          </form>
        </div>
      )}
      {!mfaRequired && error ? <ErrorState error={error} inline className="mt-3" /> : null}
    </section>
  );
}
