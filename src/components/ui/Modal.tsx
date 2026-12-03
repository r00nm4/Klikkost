"use client";

import { useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";

interface ModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}

export default function Modal({
  open,
  title,
  subtitle,
  onClose,
  children,
  className = "",
}: ModalProps) {
  const [isMounted, setIsMounted] = useState(false);
  const dialogRef = useRef<HTMLElement>(null);
  const closeRef = useRef(onClose);
  const titleId = useId();
  const subtitleId = useId();

  const handleClose = () => {
    setIsMounted(true);
    onClose();
  };

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    const previousActiveElement =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousBodyOverflow = document.body.style.overflow;
    const focusFrame = window.requestAnimationFrame(() => {
      setIsMounted(true);
      const dialog = dialogRef.current;
      const firstFocusable = dialog?.querySelector<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      (firstFocusable ?? dialog)?.focus();
    });

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMounted(true);
        closeRef.current();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";

    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousBodyOverflow;
      previousActiveElement?.focus();
    };
  }, [open]);

  useEffect(() => {
    if (open || !isMounted) return;

    const closeTimer = window.setTimeout(() => setIsMounted(false), 180);
    return () => window.clearTimeout(closeTimer);
  }, [isMounted, open]);

  if (!open && !isMounted) return null;

  const handleDialogKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Tab") return;

    const dialog = dialogRef.current;
    if (!dialog) return;

    const focusableElements = Array.from(
      dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((element) => element.getAttribute("aria-hidden") !== "true");
    const firstFocusable = focusableElements[0];
    const lastFocusable = focusableElements[focusableElements.length - 1];

    if (!firstFocusable || !lastFocusable) {
      event.preventDefault();
      dialog.focus();
    } else if (
      event.shiftKey &&
      (document.activeElement === firstFocusable || document.activeElement === dialog)
    ) {
      event.preventDefault();
      lastFocusable.focus();
    } else if (
      !event.shiftKey &&
      (document.activeElement === lastFocusable || document.activeElement === dialog)
    ) {
      event.preventDefault();
      firstFocusable.focus();
    }
  };

  return (
    <div
      data-state={open ? "open" : "closed"}
      aria-hidden={!open}
      className="kk-modal-backdrop fixed inset-0 z-[100] flex items-end justify-center bg-slate-900/40 p-0 backdrop-blur-md md:items-center md:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) handleClose();
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={subtitle ? subtitleId : undefined}
        aria-hidden={!open}
        tabIndex={-1}
        inert={!open}
        onKeyDown={handleDialogKeyDown}
        data-state={open ? "open" : "closed"}
        className={`kk-modal-panel max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-white/80 bg-white/90 text-slate-900 shadow-[0_20px_60px_rgba(15,23,42,0.16)] backdrop-blur-2xl md:rounded-3xl ${className}`}
      >
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-slate-200/70 bg-white/85 px-5 py-4 backdrop-blur-xl sm:px-6">
          <div>
            {subtitle && (
              <p
                id={subtitleId}
                className="text-xs font-bold uppercase tracking-wider text-emerald-700"
              >
                {subtitle}
              </p>
            )}
            <h2
              id={titleId}
              className="mt-0.5 font-heading text-lg font-bold text-slate-900 sm:text-xl"
            >
              {title}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Tutup dialog"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white/75 text-slate-600 backdrop-blur-md transition-all hover:bg-white hover:text-slate-900 focus-visible:ring-2 focus-visible:ring-emerald-600/25"
          >
            <X size={18} />
          </button>
        </header>
        <div className="p-5 sm:p-6">{children}</div>
      </section>
    </div>
  );
}
