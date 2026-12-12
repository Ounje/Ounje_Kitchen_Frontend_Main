"use client";

import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { customerService } from "@/lib/api/services/customer.service";
import { ConfirmActionModal } from "@/components/operations/modals/ConfirmActionModal";
import { SuccessModal } from "@/components/operations/modals/SuccessModal";
import { toast } from "sonner";

type ActionType = "suspend" | "activate" | "delete";

const actionConfig = {
  suspend: {
    confirmTitle: "Suspend this customer?",
    successTitle: "The customer has been suspended.",
  },
  activate: {
    confirmTitle: "Activate this customer?",
    successTitle: "The customer account has been activated.",
  },
  delete: {
    confirmTitle: "Delete this customer account? This cannot be undone.",
    successTitle: "The customer account has been deleted.",
  },
};

export default function CustomerActionPage() {
  const params = useParams();
  const router = useRouter();
  const customerId = params.id as string;
  const actionType = params.type as ActionType;

  const [showConfirm, setShowConfirm] = useState(true);
  const [showSuccess, setShowSuccess] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!["suspend", "activate", "delete"].includes(actionType)) {
      toast.error("Invalid action type");
      router.push("/operations/customers");
    }
  }, [actionType, router]);

  const handleConfirm = async () => {
    try {
      setLoading(true);
      switch (actionType) {
        case "suspend":
          await customerService.suspendCustomer(customerId);
          break;
        case "activate":
          await customerService.activateCustomer(customerId);
          break;
        case "delete":
          await customerService.deleteCustomer(customerId);
          break;
      }
      setShowConfirm(false);
      setShowSuccess(true);
    } catch (error: any) {
      toast.error(error.message || `Failed to ${actionType} customer`);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    router.push(`/operations/customers/${customerId}`);
  };

  const handleGoHome = () => {
    router.push("/operations/customers");
  };

  const config = actionConfig[actionType];

  return (
    <div className="min-h-screen w-full bg-gray-50">
      <ConfirmActionModal
        isOpen={showConfirm}
        onClose={handleCancel}
        onConfirm={handleConfirm}
        title={config?.confirmTitle}
        loading={loading}
      />
      <SuccessModal isOpen={showSuccess} title={config?.successTitle} onGoHome={handleGoHome} />
    </div>
  );
}
