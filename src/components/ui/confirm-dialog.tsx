import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Text } from '@/components/ui/text';

interface ConfirmDialogProps {
  /** Omit when the dialog is controlled through `open`/`onOpenChange`. */
  trigger?: ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => void;
  isConfirming?: boolean;
  errorMessage?: string | null;
  /** Called when the dialog opens, e.g. to reset a previous failed mutation. */
  onOpen?: () => void;
  /** Button text while `isConfirming`. */
  confirmingLabel?: string;
  /** Extra content between the description and the error, e.g. an option. */
  children?: ReactNode;
  /** Shows a button that closes the dialog without confirming. */
  cancelLabel?: string;
  /** Confirm button style; destructive unless the action is not a deletion. */
  confirmVariant?: 'destructive' | 'default';
}

export function ConfirmDialog({
  trigger,
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  onConfirm,
  isConfirming,
  errorMessage,
  onOpen,
  confirmingLabel,
  children,
  cancelLabel,
  confirmVariant = 'destructive',
}: ConfirmDialogProps) {
  const { t } = useTranslation();
  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        onOpenChange?.(nextOpen);
        if (nextOpen) onOpen?.();
      }}>
      {trigger && <DialogTrigger asChild>{trigger}</DialogTrigger>}
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {children}
        {errorMessage && <Text className="text-center text-sm text-error">{errorMessage}</Text>}
        <DialogFooter>
          {/* The footer is column-reverse on phones: the first button ends up at the bottom. */}
          {cancelLabel && (
            <DialogClose asChild>
              <Button variant="outline" disabled={isConfirming}>
                <Text>{cancelLabel}</Text>
              </Button>
            </DialogClose>
          )}
          <Button variant={confirmVariant} onPress={onConfirm} disabled={isConfirming}>
            <Text>{isConfirming ? (confirmingLabel ?? t('common.deleting')) : (confirmLabel ?? t('common.delete'))}</Text>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
