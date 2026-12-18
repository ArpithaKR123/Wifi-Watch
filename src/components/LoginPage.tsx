import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Lock,
  Radar,
  ShieldCheck,
  Wifi,
} from 'lucide-react';
import { auth, googleProvider, signInWithPopup } from '../firebase';
import { HexCircuitBackdrop, PantherAvatarCanvas } from './AmbientCanvases';

interface LoginPageProps {
  networkName: string;
  subnet: string;
  onBackToWelcome: () => void;
  onAuthSuccess: () => void;
}

export function LoginPage({
  networkName,
  subnet,
  onBackToWelcome,
  onAuthSuccess,
}: LoginPageProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleGoogleSignIn = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      await signInWithPopup(auth, googleProvider);
      onAuthSuccess();
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setErrorMessage('Sign-in was cancelled before completion.');
      } else if (code === 'auth/popup-blocked') {
        setErrorMessage(
          'Pop-up was blocked by your browser. Allow pop-ups and try again.'
        );
      } else {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : 'Unable to complete Google sign-in. Please try again.'
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1220] text-[#F4F7FB] relative flex flex-col justify-between overflow-x-hidden">
      <HexCircuitBackdrop opacity={0.24} />

      {/* Top Bar */}
      <header className="relative z-10 border-b border-[#263656] bg-[#0B1220]/95">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={onBackToWelcome}
            className="flex items-center gap-3 text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#32D6FF] rounded-lg"
          >
            <div className="w-9 h-9 rounded-lg bg-[#0F3147] text-[#32D6FF] border border-[#263656] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <span className="text-lg font-bold tracking-tight text-[#F4F7FB] group-hover:text-[#32D6FF] transition-colors">
              WiFiWatch
            </span>
          </button>

          <button
            type="button"
            onClick={onBackToWelcome}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#17233B] hover:bg-[#1E2D4A] border border-[#263656] text-xs font-semibold text-[#F4F7FB] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#32D6FF]" aria-hidden="true" />
            <span>Back to Welcome</span>
          </button>
        </div>
      </header>

      {/* Centered Authentication Card */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-[#17233B]/95 border border-[#263656] rounded-2xl overflow-hidden shadow-[0_24px_64px_rgba(3,11,20,0.65)]">
          {/* Left Security Briefing Column */}
          <section className="lg:col-span-5 bg-[#111A2E] border-b lg:border-b-0 lg:border-r border-[#263656] p-8 flex flex-col justify-between gap-6">
            <div className="flex flex-col gap-5">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full border-2 border-[#32D6FF]/80 bg-[#030b14] overflow-hidden shrink-0 shadow-[0_0_24px_rgba(50,214,255,0.22)]">
                  <PantherAvatarCanvas
                    size={128}
                    className="w-full h-full block"
                    label="WiFiWatch cyber guardian emblem"
                  />
                </div>
                <div>
                  <span className="text-xs font-mono text-[#32D6FF] tracking-wide">
                    Operator Security Gate
                  </span>
                  <h1 className="text-xl font-bold text-[#F4F7FB] mt-0.5">
                    WiFiWatch Console
                  </h1>
                </div>
              </div>

              <p className="text-sm text-[#98A7BD] leading-relaxed">
                Authenticate your session before scanning devices, managing the
                trusted MAC allowlist, or reviewing saved subnet logs.
              </p>

              <ul className="flex flex-col gap-3 pt-2 text-xs text-[#F4F7FB]">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="w-4 h-4 text-[#35D07F] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    Syncs your authorized SSID, CIDR range, and trusted MAC
                    allowlist
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="w-4 h-4 text-[#35D07F] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    Saves completed network scan history privately to your
                    account
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2
                    className="w-4 h-4 text-[#35D07F] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>
                    Protected by verified Firebase Authentication &amp; strict
                    owner rules
                  </span>
                </li>
              </ul>
            </div>

            <div className="pt-4 border-t border-[#263656] flex items-center gap-2 text-xs text-[#98A7BD]">
              <ShieldCheck
                className="w-4 h-4 text-[#32D6FF] shrink-0"
                aria-hidden="true"
              />
              <span>Authorized Network Only</span>
            </div>
          </section>

          {/* Right Sign-In Column */}
          <section className="lg:col-span-7 p-8 lg:p-10 flex flex-col justify-between gap-6">
            <div className="flex flex-col gap-2">
              <div className="inline-flex items-center gap-2 text-xs font-mono text-[#32D6FF]">
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign In Required</span>
              </div>
              <h2 className="text-2xl font-bold text-[#F4F7FB] tracking-tight">
                Sign in to WiFiWatch
              </h2>
              <p className="text-sm text-[#98A7BD]">
                Continue with your Google account to unlock the Network
                Dashboard.
              </p>
            </div>

            {/* Active Target Scope Preview */}
            <div className="bg-[#111A2E] border border-[#263656] rounded-xl p-4 flex flex-col gap-3">
              <span className="text-xs font-semibold text-[#98A7BD]">
                Target Local Network Scope
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#0B1220] border border-[#263656]">
                  <Wifi
                    className="w-4 h-4 text-[#32D6FF] shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#98A7BD]">Wi-Fi SSID</p>
                    <p className="text-xs font-semibold text-[#F4F7FB] truncate">
                      {networkName}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#0B1220] border border-[#263656]">
                  <Radar
                    className="w-4 h-4 text-[#35D07F] shrink-0"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#98A7BD]">IPv4 Subnet</p>
                    <p className="font-mono text-xs font-semibold text-[#F4F7FB] truncate tabular-nums">
                      {subnet}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2.5 px-4 py-3 rounded-lg bg-[#351A28] border border-[#FF5C70]/40 text-xs text-[#FF5C70]"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="flex flex-col gap-3">
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleGoogleSignIn}
                className="w-full inline-flex items-center justify-center gap-3 px-5 py-3.5 rounded-xl bg-[#32D6FF] hover:bg-[#1EC2EB] disabled:opacity-70 text-[#0B1220] text-sm font-bold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#32D6FF]"
              >
                <span className="w-5 h-5 rounded-full bg-white flex items-center justify-center shrink-0">
                  <svg
                    className="w-3.5 h-3.5"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                    />
                  </svg>
                </span>
                <span>
                  {isSubmitting
                    ? 'Signing in with Google...'
                    : 'Continue with Google'}
                </span>
              </button>

              <p className="text-center text-xs text-[#98A7BD]">
                Secured with Firebase Authentication · Authorized local networks
                only
              </p>
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-[#263656] bg-[#111A2E]/90 px-6 py-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#98A7BD]">
          <p>WiFiWatch monitors only authorized local networks.</p>
          <span className="font-mono tabular-nums">WiFiWatch v1.0.0</span>
        </div>
      </footer>
    </div>
  );
}
