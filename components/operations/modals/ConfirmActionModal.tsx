"use client";

import { ConfirmDialog } from "@/components/shared/ConfirmDialog";

interface ConfirmActionModalProps {
  isOpen: boolean;
  title?: string;
  description?: string;
  confirmText?: string;
  destructive?: boolean;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

const DESTRUCTIVE_WORDS = /\b(suspend|delete|remove|deactivate|block|ban)\b/i;

export function ConfirmActionModal({
  isOpen,
  title = "Are you sure you want to perform this action?",
  description,
  confirmText = "Yes, confirm",
  destructive,
  loading = false,
  onConfirm,
  onClose,
}: ConfirmActionModalProps) {
  return (
    <ConfirmDialog
      open={isOpen}
      title={title}
      description={description}
      confirmText={confirmText}
      destructive={destructive ?? DESTRUCTIVE_WORDS.test(title)}
      loading={loading}
      onConfirm={onConfirm}
      onOpenChange={(o) => !o && onClose()}
    />
  );
}
