import Link from "next/link";
import { ArrowRight, KeyRound, MailCheck, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const HomePage = () => {
  const highlights = [
    {
      icon: KeyRound,
      title: "Stateless JWT Access Tokens",
      description:
        "15-minute HS256 JWTs stored in HttpOnly cookies with zero database-backed login sessions.",
    },
    {
      icon: MailCheck,
      title: "Email OTP Verification",
      description:
        "Cryptographically generated 6-digit OTPs hashed with HMAC-SHA256, 5-minute expiry, cooldown & attempt limits.",
    },
    {
      icon: ShieldCheck,
      title: "Refresh Token Rotation",
      description:
        "Hashed DB-backed refresh tokens stored in HttpOnly cookies with automatic reuse detection and family revocation.",
    },
  ];

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center bg-background px-4 py-16 sm:px-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(14,116,144,0.09),transparent_55%)]"
      />
      <div className="relative z-10 w-full max-w-3xl space-y-10 text-center">
        <div className="flex flex-col items-center gap-4">
          <Badge variant="secondary" className="px-3 py-1">
            EyeROV Equipment Tracker
          </Badge>
          <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Secure Authentication Portal
          </h1>
          <p className="max-w-xl text-base text-muted-foreground sm:text-lg">
            Stateless JWT authentication with email OTP verification and
            rotating HttpOnly refresh tokens.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Button asChild size="lg">
            <Link href="/login">
              <span>Sign in</span>
              <ArrowRight />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/register">Create an account</Link>
          </Button>
          <Button asChild variant="ghost" size="lg">
            <Link href="/dashboard">Dashboard</Link>
          </Button>
        </div>

        <div className="grid gap-4 text-left sm:grid-cols-3">
          {highlights.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="gap-3 py-5">
                <CardHeader className="px-5">
                  <div className="mb-1 flex size-9 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                    <Icon className="size-4" />
                  </div>
                  <CardTitle className="text-sm font-semibold">
                    {item.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="px-5">
                  <CardDescription className="text-xs leading-relaxed">
                    {item.description}
                  </CardDescription>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </main>
  );
};

export default HomePage;
