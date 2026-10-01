import { useEffect } from "react";

/**
 * Shared accessibility behaviour for custom overlays (modals, drawers, sheets):
 * - closes on Escape
 * - locks body scroll while open
 *
 * Focus management is intentionally left to each surface's existing markup, but
 * callers can pass an `initialFocusRef` to focus a sensible control on open.
 */
export function useModalA11y(
  open: boolean,
  onClose: () => void,
  options?: { initialFocusRef?: React.RefObject<HTMLElement | null> },
) {
  useEffect(() => {
    if (!open) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
      }
    };

    document.addEventListener("keydown", onKeyDown);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    // Move focus into the overlay so keyboard users (and Escape) land correctly.
    const focusTarget = options?.initialFocusRef?.current;
    if (focusTarget) {
      focusTarget.focus();
    }

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose, options?.initialFocusRef]);
}
