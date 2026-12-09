"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/components/AuthProvider";
import type { Penalty } from "@/types/penalty";

export type PenaltyStep = "choose" | "upi" | "counter";

export interface PenaltyMessage {
  tone: "info" | "success" | "error";
  text: string;
}

export function usePenaltyCheck() {
  const { user, isReady: authReady } = useAuth();
  const [penalties, setPenalties] = useState<Penalty[]>([]);
  const [total, setTotal] = useState(0);
  const [step, setStep] = useState<PenaltyStep>("choose");
  const [message, setMessage] = useState<PenaltyMessage | null>(null);
  const [loading, setLoading] = useState(false);

  const fetchPenalties = useCallback(async () => {
    try {
      const res = await fetch("/api/penalties/my", { cache: "no-store" });
      if (!res.ok) return null;
      const data = (await res.json()) as {
        penalties: Penalty[];
        total: number;
        blocked: boolean;
      };
      setPenalties(data.penalties);
      setTotal(data.total);
      return data;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    if (!authReady) return;
    let active = true;
    async function syncPenalties() {
      try {
        const res = await fetch("/api/penalties/my", { cache: "no-store" });
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          penalties: Penalty[];
          total: number;
        };
        if (!active) return;
        setPenalties(data.penalties);
        setTotal(data.total);
      } catch {
        // ignore network hiccup
      }
    }
    void syncPenalties();
    return () => {
      active = false;
    };
  }, [authReady, user?.id]);

  function goToStep(next: PenaltyStep) {
    setStep(next);
    setMessage(null);
  }

  async function checkAgain() {
    setLoading(true);
    try {
      const data = await fetchPenalties();
      if (!data) {
        setMessage({
          tone: "error",
          text: "Could not check penalty status. Please try again.",
        });
        return;
      }
      if (!data.blocked) {
        setStep("choose");
        setMessage({
          tone: "success",
          text: "Your penalty has been verified as paid. You can place your order now.",
        });
      } else {
        setMessage({
          tone: "info",
          text: "The canteen has not verified your counter payment yet. Please try again after paying at the counter.",
        });
      }
    } finally {
      setLoading(false);
    }
  }

  async function payWithUpi(outcome: "success" | "fail" = "success") {
    setLoading(true);
    try {
      const res = await fetch("/api/penalties/my", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ outcome }),
      });
      const data = (await res.json()) as {
        error?: string;
        penalties?: Penalty[];
        total?: number;
      };
      if (!res.ok) {
        setStep("choose");
        setMessage({
          tone: "error",
          text:
            data.error ??
            "The penalty payment did not go through. Your penalty is still unpaid.",
        });
        return;
      }
      setPenalties(data.penalties ?? []);
      setTotal(data.total ?? 0);
      setStep("choose");
      setMessage({
        tone: "success",
        text: "Penalty paid via UPI. Checkout is unlocked — you can place your order now.",
      });
    } catch {
      setMessage({
        tone: "error",
        text: "Network error while verifying UPI payment. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  }

  return {
    penalties,
    total,
    blocked: penalties.length > 0,
    step,
    message,
    loading,
    goToStep,
    checkAgain,
    payWithUpi,
  };
}

export type PenaltyCheck = ReturnType<typeof usePenaltyCheck>;
