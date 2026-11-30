import { ArrowUpRightIcon, CheckIcon, MessageCircleIcon, SmartphoneIcon } from "lucide-react";
import Link from "next/link";

import { LogoMark } from "@/components/brand/logo";

/** Shared animated layout for sign-in, signup, and account recovery. */
export function AuthShell({
  title,
  description,
  eyebrow = "WELCOME TO A CLEARER INBOX",
  children,
  footer,
}: {
  title: string;
  description: string;
  eyebrow?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}) {
  return (
    <main className="auth-page">
      <div className="auth-glow auth-glow-one" aria-hidden />
      <div className="auth-glow auth-glow-two" aria-hidden />
      <section className="auth-card">
        <aside className="auth-visual" aria-label="WhatsApp Console overview">
          <span className="auth-rail" aria-hidden />
          <Link href="/login" className="auth-brand">
            <LogoMark className="size-9" />
            <span>WhatsApp Console</span>
          </Link>

          <div className="auth-art-copy">
            <p className="auth-eyebrow">A little more human, a lot more organized</p>
            <h1>Every customer conversation, in good hands.</h1>
            <p className="auth-art-description">
              One calm place to connect WhatsApp, work together, and give every customer a thoughtful reply.
            </p>
          </div>

          <div className="auth-scene" role="img" aria-label="A friendly team member beside a customer chat">
            <div className="auth-sun" />
            <div className="auth-orbit auth-orbit-one" />
            <div className="auth-orbit auth-orbit-two" />

            <div className="auth-chat-card auth-chat-card-top">
              <span className="auth-chat-check">
                <CheckIcon aria-hidden />
              </span>
              <span>
                <b>Message delivered</b>
                <small>Right on time</small>
              </span>
            </div>

            <div className="auth-phone">
              <div className="auth-phone-notch" />
              <div className="auth-phone-header">
                <span className="auth-phone-avatar">A</span>
                <span>
                  <b>Asha Rao</b>
                  <small>WhatsApp</small>
                </span>
                <span className="auth-online-dot" />
              </div>
              <div className="auth-phone-day">TODAY</div>
              <div className="auth-phone-bubble">Hi, can you help with my order?</div>
              <div className="auth-phone-bubble auth-phone-reply">
                Of course. I’m here to help. <small>✓✓</small>
              </div>
              <div className="auth-phone-compose">
                <span>Write a reply…</span>
                <i>
                  <ArrowUpRightIcon aria-hidden />
                </i>
              </div>
            </div>

            <div className="auth-person">
              <svg viewBox="0 0 300 340" fill="none" aria-hidden="true">
                <ellipse cx="153" cy="319" rx="105" ry="14" fill="#D6A58A" fillOpacity=".24" />
                <path d="M79 206c8-26 29-40 67-40 49 0 74 20 83 61l16 88H49l30-109Z" fill="#F5B29B" />
                <path
                  d="M87 198c15-22 34-32 59-32 22 0 39 7 51 22-6 26-27 42-58 42-25 0-43-10-52-32Z"
                  fill="#FDFDFC"
                />
                <path
                  d="M102 209c-21 11-35 25-44 43l-17 37c-6 13 9 24 20 15l44-37 24-37-27-21Z"
                  fill="#E88F79"
                />
                <path
                  d="M200 208c18 9 32 23 42 41l17 34c7 14-8 26-20 16l-45-35-25-34 31-22Z"
                  fill="#E88F79"
                />
                <path
                  d="M114 119c-7-37 14-71 51-73 38-2 65 24 65 60v25c0 39-26 66-60 66-31 0-51-21-56-50l-7-28Z"
                  fill="#F6B39A"
                />
                <path
                  d="M109 116c-10-45 13-85 56-88 28-2 50 13 62 34 9 15 10 32 8 48-11-3-20-10-28-22-15 17-43 24-80 21-5 17-7 34-7 50-9-9-14-23-11-43Z"
                  fill="#49302E"
                />
                <path d="M129 127c4-3 8-3 12 0" stroke="#49302E" strokeWidth="4" strokeLinecap="round" />
                <path d="M183 126c4-3 8-3 12 0" stroke="#49302E" strokeWidth="4" strokeLinecap="round" />
                <path d="M149 151c8 7 19 8 28 1" stroke="#B45148" strokeWidth="4" strokeLinecap="round" />
                <circle cx="109" cy="161" r="7" fill="#F08A79" fillOpacity=".7" />
                <circle cx="211" cy="157" r="7" fill="#F08A79" fillOpacity=".7" />
                <path
                  d="M93 236c-4 27 2 52 17 74m83-73c5 26 2 51-9 75"
                  stroke="#E88F79"
                  strokeWidth="15"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            <div className="auth-chat-card auth-chat-card-bottom">
              <MessageCircleIcon aria-hidden />
              <span>
                <b>A thoughtful reply</b>
                <small>Made easier for your team</small>
              </span>
            </div>
            <span className="auth-sparkle auth-sparkle-one" aria-hidden>
              ✳
            </span>
            <span className="auth-sparkle auth-sparkle-two" aria-hidden>
              ✦
            </span>
          </div>

          <div className="auth-feature-row">
            <span>
              <SmartphoneIcon aria-hidden /> Connect your number
            </span>
            <span>
              <MessageCircleIcon aria-hidden /> Reply together
            </span>
          </div>
        </aside>

        <section className="auth-content">
          <Link href="/login" className="auth-mobile-brand">
            <LogoMark className="size-9" />
            <span>WhatsApp Console</span>
          </Link>
          <div className="auth-form-card">
            <div className="auth-form-heading">
              <p className="auth-form-kicker">{eyebrow}</p>
              <h2>{title}</h2>
              <p>{description}</p>
            </div>
            {children}
            {footer ? <div className="auth-footer">{footer}</div> : null}
          </div>
          <p className="auth-privacy-note">Your conversations stay private to your workspace.</p>
        </section>
      </section>
    </main>
  );
}
