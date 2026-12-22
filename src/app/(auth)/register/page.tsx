import type { Metadata } from "next";
import { RegisterForm } from "@/components/common/auth/register-form";

export const metadata: Metadata = {
  title: "Register – EyeROV Equipment Tracker",
};

const RegisterPage = () => {
  return <RegisterForm />;
};

export default RegisterPage;

