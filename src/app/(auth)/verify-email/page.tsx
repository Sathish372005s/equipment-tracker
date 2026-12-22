import { Suspense } from "react";
import type { Metadata } from "next";
import { VerifyOtpForm } from "@/components/common/auth/verify-otp-form";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Verify Email – EyeROV Equipment Tracker",
};

const FormFallback = () => (
  <Card>
    <CardContent className="py-12 text-center text-sm text-muted-foreground">
      Loading verification form...
    </CardContent>
  </Card>
);

const VerifyEmailPage = () => {
  return (
    <Suspense fallback={<FormFallback />}>
      <VerifyOtpForm />
    </Suspense>
  );
};

export default VerifyEmailPage;

