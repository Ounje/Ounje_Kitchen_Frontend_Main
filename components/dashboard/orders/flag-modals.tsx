"use client";

import { ConfirmDialog } from "@/components/shared/ConfirmDialog";
import { SuccessDialog } from "@/components/shared/SuccessDialog";

interface FlagConfirmModalProps {
  onConfirm: () => void;
  onCancel: () => void;
  /** Shows a spinner on the confirm button while the API call is in-flight */
  loading?: boolean;
}

export function FlagConfirmModal({ onConfirm, onCancel, loading = false }: FlagConfirmModalProps) {
  return (
    <ConfirmDialog
      open
      loading={loading}
      title="Flag this order for review?"
      description="This marks the order as reported so the operations team follows up."
      confirmText="Flag order"
      onConfirm={onConfirm}
      onOpenChange={(o) => !o && onCancel()}
    />
  );
}

interface FlagSuccessModalProps {
  onClose: () => void;
}

export function FlagSuccessModal({ onClose }: FlagSuccessModalProps) {
  return (
    <SuccessDialog
      open
      title="Order flagged"
      description="The order has been marked for review. The operations team will follow up."
      actionText="Done"
      onAction={onClose}
    />
  );
}
