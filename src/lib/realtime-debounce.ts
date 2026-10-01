/**
 * Coalesces bursts of Realtime events into a single trailing invalidation.
 *
 * Supabase fires one `postgres_changes` event per row, so a status update that
 * touches several rows (or a status flip that also writes a payment row)
 * triggers several invalidations in the same tick. Each invalidation can kick
 * off a refetch, so without this a busy admin screen hammers the API.
 */
export function createInvalidateDebouncer(
  invalidate: () => void | Promise<void>,
  delayMs = 400,
): { trigger: () => void; flush: () => void; cancel: () => void } {
  let timer: ReturnType<typeof setTimeout> | undefined;

  const cancel = () => {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
    }
  };

  const trigger = () => {
    cancel();
    timer = setTimeout(() => {
      timer = undefined;
      invalidate();
    }, delayMs);
  };

  /**
   * Run a queued invalidation immediately. Used on unmount so the final state
   * is not lost when the component is torn down mid-debounce.
   */
  const flush = () => {
    if (timer !== undefined) {
      clearTimeout(timer);
      timer = undefined;
      invalidate();
    }
  };

  return { trigger, flush, cancel };
}
