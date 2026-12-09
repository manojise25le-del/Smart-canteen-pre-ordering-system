import type { Metadata } from "next";
import { Suspense } from "react";
import AuthShowcase from "@/components/AuthShowcase";
import LoginForm from "@/components/LoginForm";

export const metadata: Metadata = {
  title: "Staff & Admin Sign In | Arsh Foods",
  description:
    "Sign in with an Arsh Foods staff account to manage kitchen queue, payments, penalties, and daily menu.",
};

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center px-4 text-sm text-gray-500">
          Loading staff portal...
        </div>
      }
    >
      <AuthShowcase
        mode="admin"
        title="Staff & Kitchen Login"
        subtitle="Authorized access to confirm counter payments, update cooking status, and manage menu items."
      >
        <LoginForm portal="admin" />
      </AuthShowcase>
    </Suspense>
  );
}
