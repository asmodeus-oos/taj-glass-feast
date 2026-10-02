import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled]):not([type='hidden'])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(",");

function focusableWithin(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => el.offsetParent !== null || el === document.activeElement,
  );
}

/**
 * Shared accessibility behaviour for custom overlays (modals, drawers, sheets):
 * - closes on Escape
 * - locks body scroll while open
 * - moves focus in on open and restores it to the trigger on close
 * - traps Tab inside the overlay while it is open
 *
 * A11Y-2. `useModalA11y` previously handled Escape and scroll-lock only, so
 * keyboard focus could escape into the page behind the overlay. That makes the
 * overlay unusable by keyboard and hides its content from screen-reader users
 * navigating in document order.
 *
 * Pass `initialFocusRef` to focus a specific control; otherwise the first
 * focusable element is used, falling back to the container itself.
 */
export function useModalA11y(
  open: boolean,
  onClose: () => void,
  options?: { initialFocusRef?: RefObject<HTMLElement | null> },
) {
  // Capture the trigger before focus moves into the overlay, so it can be
  // restored on close. Stored in a ref to avoid re-running the effect.
  const previouslyFocused = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    previouslyFocused.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const container =
      options?.initialFocusRef?.current ??
      (document.querySelector('[role="dialog"][aria-modal="true"]') as HTMLElement | null);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.stopPropagation();
        onClose();
        return;
      }

      if (event.key !== "Tab" || !container) return;

      const focusables = focusableWithin(container);
      if (focusables.length === 0) {
        // Nothing to move to; keep focus on the container.
        event.preventDefault();
        container.focus();
        return;
      }

      const first = focusables[0]!;
      const last = focusables[focusables.length - 1]!;
      const active = document.activeElement;

      if (event.shiftKey && (active === first || active === container)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown, true);

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    if (container) {
      if (!container.hasAttribute("tabindex") && !options?.initialFocusRef?.current) {
        container.setAttribute("tabindex", "-1");
      }
      const target = options?.initialFocusRef?.current ?? focusableWithin(container)[0];
      (target ?? container).focus();
    }

    return () => {
      document.removeEventListener("keydown", onKeyDown, true);
      document.body.style.overflow = previousOverflow;
      previouslyFocused.current?.focus?.();
    };
  }, [open, onClose, options?.initialFocusRef]);
}
