"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/context/AuthContext";

// Investors department or Super Admin only (the API enforces the same rule).
export default function InvestorLayout({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, loading } = useAuth();
  const router = useRouter();
  const allowed = !!user && (user.department?.toLowerCase() === "investors" || !!user.isSuperAdmin);

  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated || !allowed) router.push("/");
  }, [loading, isAuthenticated, allowed, router]);

  if (loading || !allowed) return null;

  return <div className="investor-portal min-h-screen bg-background">{children}</div>;
}
