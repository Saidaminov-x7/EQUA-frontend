import React, { useEffect, useRef } from 'react';
import { AlertTriangle, Info } from 'lucide-react';
import { Modal } from './Modal';
import { Button } from './Button';
import { Card } from './Card';

export interface ConfirmDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary' | 'warning';
  loading?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Подтвердить',
  cancelLabel = 'Отмена',
  variant = 'danger',
  loading = false,
}) => {
  const confirmRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef(false);
  useEffect(() => {
    if (!isOpen) {
      restoreFocusRef.current = false;
    } else if (!loading && restoreFocusRef.current) {
      restoreFocusRef.current = false;
      if (document.activeElement === document.body) confirmRef.current?.focus();
    }
  }, [isOpen, loading]);
  const iconConfig = {
    danger: {
      icon: <AlertTriangle size={24} className="text-red-500" />,
      bg: 'bg-red-50 dark:bg-red-950/40',
      btnVariant: 'danger' as const,
    },
    warning: {
      icon: <AlertTriangle size={24} className="text-amber-500" />,
      bg: 'bg-amber-50 dark:bg-amber-950/40',
      btnVariant: 'primary' as const,
    },
    primary: {
      icon: <Info size={24} className="text-primary-500" />,
      bg: 'bg-primary-50 dark:bg-primary-950/40',
      btnVariant: 'primary' as const,
    },
  }[variant];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <div className="flex items-center justify-end gap-2.5 w-full">
          <Button variant="ghost" size="sm" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            ref={confirmRef}
            variant={iconConfig.btnVariant}
            size="sm"
            onClick={() => {
              restoreFocusRef.current = document.activeElement === confirmRef.current;
              onConfirm();
            }}
            loading={loading}
          >
            {confirmLabel}
          </Button>
        </div>
      }
    >
      <Card as="section" padding="sm" className="flex items-start gap-4 bg-surface-soft">
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center border border-app ${iconConfig.bg}`}>
          {iconConfig.icon}
        </div>
        <div className="min-w-0 space-y-1 pt-0.5">
          <div className="text-sm leading-relaxed text-secondary">{message}</div>
        </div>
      </Card>
    </Modal>
  );
};
