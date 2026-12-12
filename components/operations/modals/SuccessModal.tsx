"use client";

import { SuccessDialog } from "@/components/shared/SuccessDialog";

interface SuccessModalProps {
  isOpen: boolean;
  title?: string;
  actionText?: string;
  onGoHome: () => void;
}

export function SuccessModal({
  isOpen,
  title = "Action completed successfully!",
  actionText = "Go to Customers",
  onGoHome,
}: SuccessModalProps) {
  return <SuccessDialog open={isOpen} title={title} actionText={actionText} onAction={onGoHome} />;
}
