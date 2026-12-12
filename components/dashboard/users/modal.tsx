"use client";

import { ReactNode } from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  /** Screen-reader title; the content renders its own visible heading. */
  title?: string;
}

/** Details modal shell — standard Dialog (Escape/overlay close, focus trap). */
export function Modal({ isOpen, onClose, children, title = "Details" }: ModalProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[90vh] w-full gap-0 overflow-y-auto p-0 sm:max-w-2xl"
      >
        <DialogTitle className="sr-only">{title}</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  );
}
