"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import isEmpty from "lodash/isEmpty";
import trim from "lodash/trim";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  MailCheck,
  RefreshCw,
} from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { resendOtpSchema, verifyOtpSchema } from "@/lib/auth/validation";
import { trpc } from "@/lib/trpc/client";

const OTP_EXPIRY_SECONDS = 5 * 60;
const RESEND_COOLDOWN_SECONDS = 60;

const formatTimer = (totalSeconds: number): string => {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
};

export const VerifyOtpForm = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialEmail = trim(searchParams.get("email") ?? "");
  const mailPending = searchParams.get("mailPending") === "1";

  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [expirySeconds, setExpirySeconds] = useState(OTP_EXPIRY_SECONDS);
  const [cooldownSeconds, setCooldownSeconds] = useState(
    mailPending ? 0 : RESEND_COOLDOWN_SECONDS,
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setExpirySeconds((prev) => (prev > 0 ? prev - 1 : 0));
      setCooldownSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  const verifyMutation = trpc.auth.verifyOTP.useMutation({
    onSuccess: (data) => {
      setErrorMessage(null);
      setSuccessMessage(data.message);
      toast.success("Email verified! You can now sign in.");
      window.setTimeout(() => {
        router.push("/login?verified=1");
      }, 900);
    },
    onError: (error) => {
      setSuccessMessage(null);
      setErrorMessage(error.message);
    },
  });

  const resendMutation = trpc.auth.resendOTP.useMutation({
    onSuccess: (data) => {
      setErrorMessage(null);
      setSuccessMessage(data.message);
      setExpirySeconds(OTP_EXPIRY_SECONDS);
      setCooldownSeconds(data.cooldownSeconds ?? RESEND_COOLDOWN_SECONDS);
      setOtp("");
      toast.success("A new verification code has been sent.");
    },
    onError: (error) => {
      setSuccessMessage(null);
      setErrorMessage(error.message);
    },
  });

  const handleVerify = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const parsed = verifyOtpSchema.safeParse({ email, otp });
    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ?? "Please check your verification code.",
      );
      return;
    }

    verifyMutation.mutate(parsed.data);
  };

  const handleResend = () => {
    setErrorMessage(null);
    setSuccessMessage(null);

    const parsed = resendOtpSchema.safeParse({ email });
    if (!parsed.success) {
      setErrorMessage(
        parsed.error.issues[0]?.message ?? "Please enter a valid email address.",
      );
      return;
    }

    resendMutation.mutate(parsed.data);
  };

  const isExpired = expirySeconds === 0;
  const isBusy = verifyMutation.isPending || resendMutation.isPending;

  return (
    <Card>
      <CardHeader className="text-center">
        <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-accent text-accent-foreground">
          <MailCheck className="size-6" />
        </div>
        <CardTitle className="text-2xl">Verify your email</CardTitle>
        <CardDescription>
          Enter the 6-digit verification code sent to your inbox
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {mailPending && !errorMessage && !successMessage && (
          <Alert variant="warning">
            <AlertCircle />
            <AlertDescription>
              Your account was created, but the verification email could not be
              sent yet. Click Resend OTP after SMTP is configured.
            </AlertDescription>
          </Alert>
        )}

        {errorMessage && (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>
        )}

        {successMessage && (
          <Alert variant="success">
            <CheckCircle2 />
            <AlertDescription>{successMessage}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleVerify} className="space-y-5" noValidate>
          <div className="space-y-2">
            <Label htmlFor="verify-email">Email address</Label>
            <Input
              id="verify-email"
              type="email"
              autoComplete="email"
              placeholder="name@eyerov.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              disabled={isBusy}
              required
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="verify-otp">Verification code</Label>
              <span
                className={
                  isExpired
                    ? "inline-flex items-center gap-1 text-xs font-medium text-destructive"
                    : "inline-flex items-center gap-1 text-xs font-medium text-muted-foreground"
                }
              >
                <Clock className="size-3.5" />
                {isExpired
                  ? "Code expired"
                  : `Expires in ${formatTimer(expirySeconds)}`}
              </span>
            </div>

            <div className="flex justify-center pt-1">
              <InputOTP
                id="verify-otp"
                maxLength={6}
                value={otp}
                onChange={(value) => setOtp(value.replace(/\D/g, ""))}
                disabled={isBusy}
              >
                <InputOTPGroup>
                  <InputOTPSlot index={0} />
                  <InputOTPSlot index={1} />
                  <InputOTPSlot index={2} />
                  <InputOTPSlot index={3} />
                  <InputOTPSlot index={4} />
                  <InputOTPSlot index={5} />
                </InputOTPGroup>
              </InputOTP>
            </div>
          </div>

          <Button
            type="submit"
            className="w-full"
            disabled={isBusy || otp.length !== 6 || isEmpty(trim(email))}
          >
            {verifyMutation.isPending && <Loader2 className="animate-spin" />}
            <span>
              {verifyMutation.isPending ? "Verifying..." : "Verify Email"}
            </span>
          </Button>
        </form>

        <div className="flex flex-col items-center gap-2 pt-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleResend}
            disabled={isBusy || cooldownSeconds > 0 || isEmpty(trim(email))}
          >
            {resendMutation.isPending ? (
              <Loader2 className="animate-spin" />
            ) : (
              <RefreshCw />
            )}
            <span>
              {cooldownSeconds > 0
                ? `Resend code in ${cooldownSeconds}s`
                : "Resend OTP"}
            </span>
          </Button>
        </div>
      </CardContent>

      <CardFooter className="justify-center">
        <p className="text-sm text-muted-foreground">
          Already verified?{" "}
          <Link
            href="/login"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Back to login
          </Link>
        </p>
      </CardFooter>
    </Card>
  );
};

