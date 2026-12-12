"use client";

import React from "react";
import { cn } from "@/lib/utils";
import {
  CheckCircle2,
  Circle,
  Clock,
  Package,
  CreditCard,
  Store,
  ChefHat,
  Bike,
  MapPin,
  ShieldCheck,
  Flag,
} from "lucide-react";

interface TimelineStepProps {
  title: string;
  description: string;
  status: "done" | "current" | "pending";
  timestamp?: string;
  icon: React.ReactNode;
  isLast?: boolean;
}

const TimelineStep = ({
  title,
  description,
  status,
  timestamp,
  icon,
  isLast,
}: TimelineStepProps) => {
  const isDone = status === "done";
  const isCurrent = status === "current";

  return (
    <div className="flex gap-4 min-h-[80px]">
      <div className="flex flex-col items-center">
        <div
          className={cn(
            "w-10 h-10 rounded-full flex items-center justify-center border-2 transition-all duration-300 shadow-sm",
            isDone && title.includes("Cancelled")
              ? "bg-red-600 border-red-600 dark:border-red-500 text-white"
              : isDone && title.includes("Declined")
                ? "bg-red-600 border-red-600 dark:border-red-500 text-white"
                : isDone
                  ? "bg-primary dark:bg-secondary border-primary dark:border-secondary text-white dark:text-primary"
                  : isCurrent
                    ? "bg-secondary dark:bg-primary border-primary dark:border-secondary text-primary dark:text-secondary animate-pulse"
                    : "bg-gray-100 dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-400 dark:text-slate-500"
          )}
        >
          {icon}
        </div>
        {!isLast && (
          <div
            className={cn(
              "w-0.5 flex-1 my-1 transition-all duration-500",
              isDone && (title.includes("Cancelled") || title.includes("Declined"))
                ? "bg-red-600 dark:bg-red-500"
                : isDone
                  ? "bg-primary dark:bg-secondary"
                  : "bg-gray-200 dark:bg-slate-700"
            )}
          />
        )}
      </div>
      <div className="flex-1 pb-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-1">
          <h3
            className={cn(
              "font-bold text-sm sm:text-base tracking-tight",
              isDone && (title.includes("Cancelled") || title.includes("Declined"))
                ? "text-red-700 dark:text-red-500"
                : isDone
                  ? "text-primary dark:text-secondary"
                  : isCurrent
                    ? "text-primary dark:text-secondary"
                    : "text-gray-400 dark:text-slate-500"
            )}
          >
            {title}
          </h3>
          {timestamp && (
            <span className="text-[10px] sm:text-xs text-gray-400 dark:text-slate-400 font-medium whitespace-nowrap">
              {new Date(timestamp).toLocaleString("en-NG", {
                day: "numeric",
                month: "short",
                hour: "2-digit",
                minute: "2-digit",
                hour12: true,
              })}
            </span>
          )}
        </div>
        <p
          className={cn(
            "text-xs sm:text-sm mt-0.5",
            isDone
              ? "text-gray-600 dark:text-slate-300"
              : isCurrent
                ? "text-primary dark:text-secondary font-medium"
                : "text-gray-400 dark:text-slate-500"
          )}
        >
          {description}
        </p>
      </div>
    </div>
  );
};

export function OrderTimeline({ order }: { order: any }) {
  if (!order) return null;

  const status = (order.status || "").toLowerCase();
  const paymentStatus = (order.paymentStatus || "").toLowerCase();
  const subStatus = (order.subStatus || "").toLowerCase();

  // How far the order has got. subStatus is the precise stage (status "riding"
  // covers everything from looking_for_rider to on_the_way); the status map is
  // the fallback for old orders without one.
  const SUB_STAGE: Record<string, number> = {
    confirming: 0,
    pending: 0,
    confirmed: 1,
    packaging: 2,
    preparing: 2,
    packaged: 3,
    ready: 3,
    looking_for_rider: 3,
    ready_for_pickup: 3,
    rider_assigned: 4,
    picked_up: 5,
    on_the_way: 6,
    rider_arrived: 6,
    delivered: 7,
  };
  const STATUS_STAGE: Record<string, number> = {
    confirming: 0,
    pending: 0,
    packaging: 2,
    preparing: 2,
    ready: 3,
    assigned: 4,
    riding: 5,
    delivered: 7,
    completed: 7,
  };
  const stage = SUB_STAGE[subStatus] ?? STATUS_STAGE[status] ?? 0;

  // Helper to determine step status
  const getStepStatus = (
    stepIndex: number,
    condition: boolean,
    currentCondition: boolean
  ): "done" | "current" | "pending" => {
    if (status === "cancelled" || status === "declined") {
      if (condition) return "done";
      return "pending"; // never current if cancelled
    }
    if (condition) return "done";
    if (currentCondition) return "current";
    return "pending";
  };

  const steps = [
    {
      title: "Order Created",
      description: "Customer placed the order.",
      icon: <Package className="w-5 h-5" />,
      status: "done" as const,
      timestamp: order.createdAt || order.placedAt,
    },
    {
      title: "Payment Pending",
      description:
        paymentStatus === "paid"
          ? "Payment has been confirmed."
          : "Waiting for payment confirmation.",
      icon: <Clock className="w-5 h-5" />,
      status: getStepStatus(1, paymentStatus === "paid", paymentStatus !== "paid"),
      timestamp: order.createdAt, // Close enough to creation
    },
    {
      title: "Payment Confirmed",
      description: "Transaction verified successfully.",
      icon: <CreditCard className="w-5 h-5" />,
      status: getStepStatus(2, paymentStatus === "paid", false),
      timestamp: order.paymentConfirmedAt,
    },
    {
      title: "Vendor Accepted",
      description: "Vendor has acknowledged the order.",
      icon: <Store className="w-5 h-5" />,
      status: getStepStatus(
        3,
        !!order.acceptedAt || stage >= 1,
        stage === 0 && paymentStatus === "paid"
      ),
      timestamp: order.acceptedAt,
    },
    {
      title: "Vendor Preparing",
      description: "Kitchen is preparing your meal.",
      icon: <ChefHat className="w-5 h-5" />,
      status: getStepStatus(4, !!order.preparingAt || stage >= 3, stage === 1 || stage === 2),
      timestamp: order.preparingAt,
    },
    {
      title: "Order Ready",
      description: "Meal is ready for pickup.",
      icon: <CheckCircle2 className="w-5 h-5" />,
      status: getStepStatus(5, !!order.readyAt || stage >= 3, false),
      timestamp: order.readyAt,
    },
    {
      title: "Rider Assigned",
      description: order.rider ? `Rider has been assigned.` : "Waiting for rider assignment.",
      icon: <Bike className="w-5 h-5" />,
      status: getStepStatus(6, !!order.riderAssignedAt || !!order.rider || stage >= 4, stage === 3),
      timestamp: order.riderAssignedAt,
    },
    {
      title: "Order Picked Up",
      description: "Rider has collected the order from vendor.",
      icon: <Package className="w-5 h-5" />,
      status: getStepStatus(7, !!order.pickedUpAt || stage >= 5, stage === 4),
      timestamp: order.pickedUpAt,
    },
    {
      title: "On The Way",
      description: "Rider is en route to customer location.",
      icon: <MapPin className="w-5 h-5" />,
      status: getStepStatus(8, !!order.inTransitAt || stage >= 6, stage === 5),
      timestamp: order.inTransitAt,
    },
    {
      title: "Delivery Code Sent",
      description: "Verification code sent to customer.",
      icon: <ShieldCheck className="w-5 h-5" />,
      status: getStepStatus(
        9,
        !!order.codeSentAt || status === "delivered",
        stage >= 5 && stage < 7 && !!order.deliveryOtpSentAt
      ),
      timestamp: order.codeSentAt || order.deliveryOtpSentAt,
    },
    {
      title: "Code Verified",
      description: "Delivery code verified successfully.",
      icon: <ShieldCheck className="w-5 h-5" />,
      status: getStepStatus(10, !!order.codeVerifiedAt || status === "delivered", false),
      timestamp: order.codeVerifiedAt || order.deliveryConfirmedAt,
    },
    {
      title: "Order Completed",
      description: "Order delivered and journey complete.",
      icon: <Flag className="w-5 h-5" />,
      status: getStepStatus(11, status === "delivered" || status === "completed", false),
      timestamp: order.deliveredAt,
      isLast: status !== "cancelled" && status !== "declined",
    },
  ];

  if (status === "cancelled" || status === "declined") {
    steps.push({
      title: `Order ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      description:
        order.cancellationReason || order.declineReason || "The order journey was stopped.",
      icon: <Circle className="w-5 h-5" />,
      status: "done" as const,
      timestamp: order.cancelledAt || order.declinedAt,
      isLast: true,
    });
  }

  return (
    <div className="py-2 px-1 max-w-2xl mx-auto">
      <div className="mb-8">
        <h2 className="text-xl font-black text-primary dark:text-gray-50 mb-1 tracking-tight">
          Order Journey
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 italic">
          Track the real-time progress of this order from start to finish.
        </p>
      </div>
      <div className="space-y-0 text-left">
        {steps.map((step, index) => (
          <TimelineStep key={index} {...step} />
        ))}
      </div>
    </div>
  );
}
