"use client";

import { CheckCircle2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

/** Standard "action completed" dialog. */
export function SuccessDialog({
  open,
  title,
  description,
  actionText = "Done",
  onAction,
}: {
  open: boolean;
  title: string;
  description?: React.ReactNode;
  actionText?: string;
  onAction: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onAction()}>
      <DialogContent className="sm:max-w-sm" showCloseButton={false}>
        <DialogHeader className="items-center text-center sm:items-center sm:text-center">
          <div className="mb-1 flex size-14 items-center justify-center rounded-full bg-secondary/40 text-primary">
            <CheckCircle2 className="size-8" />
          </div>
          <DialogTitle className="text-lg font-semibold">{title}</DialogTitle>
          <DialogDescription className={description ? "" : "sr-only"}>
            {description ?? "The action was completed."}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="sm:justify-center">
          <Button className="w-full sm:w-auto sm:min-w-40" onClick={onAction}>
            {actionText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
