import type { Metadata } from "next";
import { Suspense } from "react";
import AuthShowcase from "@/components/AuthShowcase";
import LoginForm from "@/components/LoginForm";

export const metadata: Metadata = {
  title: "Sign In | Smart Canteen",
  description:
    "Sign in to Smart Canteen to pre-order meals, reserve pickup slots, and track live orders.",
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[70vh] items-center justify-center px-4 text-sm text-gray-500">
          Loading sign in...
        </div>
      }
    >
      <AuthShowcase
        mode="login"
        title="Welcome back"
        subtitle="Sign in to pre-order fresh meals, save checkout details, and track pickup readiness."
      >
        <LoginForm />
      </AuthShowcase>
    </Suspense>
  );
}
