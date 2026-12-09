import type { Metadata } from "next";
import { Suspense } from "react";
import AuthShowcase from "@/components/AuthShowcase";
import RegisterForm from "@/components/RegisterForm";

export const metadata: Metadata = {
  title: "Create Account | Smart Canteen",
  description:
    "Create your Smart Canteen account for one-tap checkout, scheduled pickup passes, and order history.",
};

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[70vh] items-center justify-center px-4 text-sm text-gray-500">
          Loading registration...
        </div>
      }
    >
      <AuthShowcase
        mode="register"
        title="Create your account"
        subtitle="Save your contact details, receive live pickup tokens, and manage active orders easily."
      >
        <RegisterForm />
      </AuthShowcase>
    </Suspense>
  );
}
