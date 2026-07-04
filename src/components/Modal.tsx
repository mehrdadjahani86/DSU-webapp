"use client";

import { useEffect } from "react";
import { PrimaryButton } from "./ui";

export default function Modal({
  open,
  title,
  children,
  confirmLabel = "متوجه شدم",
  onConfirm,
}: {
  open: boolean;
  title?: string;
  children: React.ReactNode;
  confirmLabel?: string;
  onConfirm: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-4 sm:items-center"
      role="dialog"
      aria-modal="true"
    >
      <div className="glass-strong animate-pop w-full max-w-sm rounded-3xl p-6 shadow-xl">
        {title && <h2 className="text-lg font-bold text-ink">{title}</h2>}
        <div className={`text-sm leading-7 text-muted ${title ? "mt-3" : ""}`}>
          {children}
        </div>
        <PrimaryButton className="mt-5" onClick={onConfirm}>
          {confirmLabel}
        </PrimaryButton>
      </div>
    </div>
  );
}
