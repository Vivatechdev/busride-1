"use client";

import React, { useEffect, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AlertTriangle, Check, ShieldAlert, X } from "lucide-react";
import { Toaster as SonnerToaster, toast } from "sonner";
import { useTranslation } from "@busride/i18n";
import { cn } from "../lib/utils";
import { Button, Input, Label } from "./primitives";

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export function DialogContent({
  className,
  children,
  ...props
}: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px]" />
      <DialogPrimitive.Content
        className={cn(
          "fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[95vw] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-elevated focus:outline-none",
          className,
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close
          aria-label="Close"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export function DrawerContent({
  className,
  children,
  ...props
}: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[1px]" />
      <DialogPrimitive.Content
        className={cn(
          "fixed bottom-0 right-0 top-0 z-50 flex w-full max-w-md flex-col overflow-y-auto border-l border-border bg-surface p-6 shadow-elevated focus:outline-none",
          className,
        )}
        {...props}
      >
        {children}
        <DialogPrimitive.Close
          aria-label="Close drawer"
          className="absolute right-4 top-4 rounded-lg p-1.5 text-muted-foreground transition hover:bg-muted hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export const DialogTitle = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Title>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Title
    ref={ref}
    className={cn("text-lg font-semibold text-foreground", className)}
    {...props}
  />
));
DialogTitle.displayName = "DialogTitle";

export const DialogDescription = React.forwardRef<
  React.ElementRef<typeof DialogPrimitive.Description>,
  React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>
>(({ className, ...props }, ref) => (
  <DialogPrimitive.Description
    ref={ref}
    className={cn("mt-1 text-sm text-muted-foreground", className)}
    {...props}
  />
));
DialogDescription.displayName = "DialogDescription";

/**
 * Dangerous action confirmation dialog supporting:
 * - Typed confirmation phrase (for delete, suspend, bulk actions)
 * - Required reason field (for impersonation, refunds, exports)
 * - Audit log notice
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Confirm",
  destructive = true,
  typePhrase,
  requireReason = false,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  destructive?: boolean;
  typePhrase?: string;
  requireReason?: boolean;
  onConfirm: (reason?: string) => void | Promise<void>;
}) {
  const { t } = useTranslation();
  const [typed, setTyped] = useState("");
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const phraseValid = !typePhrase || typed.trim() === typePhrase;
  const reasonValid = !requireReason || reason.trim().length >= 5;
  const canSubmit = phraseValid && reasonValid && !submitting;

  useEffect(() => {
    if (!open) {
      setTyped("");
      setReason("");
      setSubmitting(false);
    }
  }, [open]);

  const handleConfirm = async () => {
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      await onConfirm(requireReason ? reason.trim() : undefined);
      setTyped("");
      setReason("");
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <div className="flex items-start gap-3">
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
              destructive
                ? "bg-status-silent-bg text-status-silent"
                : "bg-primary-soft text-primary",
            )}
          >
            {destructive ? (
              <AlertTriangle className="h-5 w-5" />
            ) : (
              <ShieldAlert className="h-5 w-5" />
            )}
          </div>
          <div>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </div>
        </div>

        <div className="mt-5 space-y-4">
          {requireReason && (
            <div className="space-y-1.5">
              <Label htmlFor="confirm-reason">{t("common.reasonLabel")}</Label>
              <Input
                id="confirm-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={t("common.reasonPlaceholder")}
              />
            </div>
          )}

          {typePhrase && (
            <div className="space-y-1.5">
              <Label htmlFor="confirm-phrase">
                {t("common.typeToConfirm", { phrase: typePhrase })}
              </Label>
              <Input
                id="confirm-phrase"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                placeholder={typePhrase}
                className="font-mono"
              />
            </div>
          )}

          {(requireReason || typePhrase) && (
            <p className="rounded-lg bg-primary-soft px-3 py-2 text-xs font-medium text-accent-foreground">
              {t("app.loggedActionHint")}
            </p>
          )}
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" disabled={submitting} onClick={() => onOpenChange(false)}>
            {t("common.cancel")}
          </Button>
          <Button
            variant={destructive ? "destructive" : "default"}
            disabled={!canSubmit}
            loading={submitting}
            loadingText={t("common.working")}
            onClick={handleConfirm}
          >
            {confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export interface StepItem {
  id: string;
  label: string;
  description?: string;
}

export function Stepper({
  steps,
  activeStep,
}: {
  steps: StepItem[];
  activeStep: number;
}) {
  return (
    <ol className="flex flex-wrap items-center gap-3">
      {steps.map((step, idx) => {
        const done = idx < activeStep;
        const current = idx === activeStep;
        return (
          <li key={step.id} className="flex items-center gap-2.5">
            <span
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition",
                done && "bg-status-ontime text-white",
                current && "bg-primary text-primary-foreground ring-4 ring-primary/20",
                !done && !current && "border border-border bg-surface text-muted-foreground",
              )}
            >
              {done ? <Check className="h-4 w-4" /> : idx + 1}
            </span>
            <div>
              <p
                className={cn(
                  "text-sm font-semibold",
                  current ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {step.label}
              </p>
              {step.description && (
                <p className="text-xs text-muted-foreground">{step.description}</p>
              )}
            </div>
            {idx < steps.length - 1 && (
              <div className="mx-1 hidden h-px w-8 bg-border sm:block" />
            )}
          </li>
        );
      })}
    </ol>
  );
}

export function Toaster() {
  return (
    <SonnerToaster
      position="top-right"
      richColors
      closeButton
      duration={3500}
      toastOptions={{
        classNames: {
          toast: "border border-border bg-surface text-foreground shadow-elevated",
          closeButton:
            "!border !border-border !bg-surface !text-foreground hover:!bg-muted transition-colors",
        },
      }}
    />
  );
}

export function showUndoToast({
  message,
  undoLabel = "Undo",
  onUndo,
  duration = 6000,
}: {
  message: string;
  undoLabel?: string;
  onUndo: () => void | Promise<void>;
  duration?: number;
}) {
  let undone = false;
  toast.warning(message, {
    duration,
    action: {
      label: undoLabel,
      onClick: () => {
        if (undone) return;
        undone = true;
        void onUndo();
      },
    },
  });
}

export { toast };
