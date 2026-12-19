import type { ReactNode } from "react";

type ModalProps = {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: ReactNode;
};

export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
}: ModalProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-ink/55" onClick={onClose} />
      <div className="relative bg-white rounded-[20px] shadow-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto border border-neutral-soft">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="text-lg font-extrabold text-ink">{title}</h3>
            {subtitle && (
              <p className="text-xs text-ink-soft mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full text-ink-soft hover:bg-cream hover:text-ink flex items-center justify-center font-bold shrink-0"
            aria-label="Tutup"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
