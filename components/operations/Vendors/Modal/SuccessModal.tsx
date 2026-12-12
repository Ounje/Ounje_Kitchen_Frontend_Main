"use client";

import { SuccessModal as BaseSuccessModal } from "@/components/operations/modals/SuccessModal";

interface SuccessModalProps {
  isOpen: boolean;
  title?: string;
  onGoHome: () => void;
}

export function SuccessModal({ isOpen, title = "Action completed!", onGoHome }: SuccessModalProps) {
  return (
    <BaseSuccessModal
      isOpen={isOpen}
      title={title}
      actionText="Go to Vendors"
      onGoHome={onGoHome}
    />
  );
}
