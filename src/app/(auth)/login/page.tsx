import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/components/common/auth/login-form";
import { Card, CardContent } from "@/components/ui/card";

export const metadata: Metadata = {
  title: "Login – EyeROV Equipment Tracker",
};

const FormFallback = () => (
  <Card>
    <CardContent className="py-12 text-center text-sm text-muted-foreground">
      Loading login form...
    </CardContent>
  </Card>
);

const LoginPage = () => {
  return (
    <Suspense fallback={<FormFallback />}>
      <LoginForm />
    </Suspense>
  );
};

export default LoginPage;

