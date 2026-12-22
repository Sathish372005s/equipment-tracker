import type { ReactNode } from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";

interface AuthShellProps {
  children: ReactNode;
}

export const AuthShell = ({ children }: AuthShellProps) => {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background px-4 py-10 sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(14,116,144,0.08),transparent_55%)]"
      />
      <div className="relative z-10 w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-2 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <ShieldCheck className="size-5" />
            </div>
            <div className="text-left">
              <p className="text-base font-semibold tracking-tight text-foreground">
                EyeROV
              </p>
              <p className="text-xs text-muted-foreground">
                Equipment Tracker
              </p>
            </div>
          </Link>
        </div>

        {children}

        <p className="text-center text-xs text-muted-foreground">
          Secured with stateless HS256 JWT access tokens &amp; rotating HttpOnly
          refresh tokens.
        </p>
      </div>
    </div>
  );
};

