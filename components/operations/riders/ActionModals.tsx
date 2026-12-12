"use client";

import { ConfirmActionModal } from "@/components/operations/modals/ConfirmActionModal";
import { SuccessDialog } from "@/components/shared/SuccessDialog";

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  loading?: boolean;
}

export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  loading = false,
}: ConfirmModalProps) {
  return (
    <ConfirmActionModal
      isOpen={isOpen}
      title={title}
      loading={loading}
      onConfirm={onConfirm}
      onClose={onClose}
    />
  );
}

interface SuccessModalProps {
  isOpen: boolean;
  title: string;
  onClose: () => void;
}

export function SuccessModal({ isOpen, title, onClose }: SuccessModalProps) {
  return <SuccessDialog open={isOpen} title={title} actionText="Done" onAction={onClose} />;
}
