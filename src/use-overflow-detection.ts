import {
  type Signal,
  type ElementRef,
  signal,
  effect,
  inject,
  DestroyRef,
  Injector,
  runInInjectionContext,
} from '@angular/core';

export interface OverflowState {
  overflowX: boolean;
  overflowY: boolean;
}

/**
 * Reactively tracks whether an element's content overflows its bounds.
 * Uses ResizeObserver (for size changes) and MutationObserver (for child additions/removals)
 * to keep the returned signal in sync with the actual DOM state.
 *
 * Must be called in an injection context (constructor, field initializer, or inside
 * runInInjectionContext). The observers are automatically cleaned up when the
 * component is destroyed.
 *
 * @param elementRef - A signal that resolves to the target ElementRef (e.g. from viewChild).
 * @returns A readonly signal reflecting the current overflow state.
 *
 * @example
 * // In a component:
 * protected readonly container = viewChild<ElementRef<HTMLElement>>('container');
 * protected readonly overflow = useOverflowDetection(this.container);
 *
 * // In template:
 * // @if (overflow().overflowX) { <button (click)="scrollLeft()">←</button> }
 */
export function useOverflowDetection(
  elementRef: Signal<ElementRef<HTMLElement> | undefined>,
): Signal<OverflowState> {
  const injector = inject(Injector);
  const destroyRef = inject(DestroyRef);

  const state = signal<OverflowState>({ overflowX: false, overflowY: false });

  let resizeObserver: ResizeObserver | null = null;
  let mutationObserver: MutationObserver | null = null;

  const check = (el: HTMLElement) => {
    const overflowX = el.scrollWidth > el.clientWidth;
    const overflowY = el.scrollHeight > el.clientHeight;
    state.set({ overflowX, overflowY });
  };

  const cleanup = () => {
    resizeObserver?.disconnect();
    mutationObserver?.disconnect();
    resizeObserver = null;
    mutationObserver = null;
  };

  runInInjectionContext(injector, () => {
    effect((onCleanup) => {
      const el = elementRef()?.nativeElement;

      if (!el) {
        state.set({ overflowX: false, overflowY: false });
        return;
      }

      const run = () => check(el);

      resizeObserver = new ResizeObserver(run);
      resizeObserver.observe(el);
      for (const child of Array.from(el.children)) {
        resizeObserver.observe(child);
      }

      mutationObserver = new MutationObserver((mutations) => {
        for (const m of mutations) {
          for (const node of Array.from(m.addedNodes)) {
            if (node instanceof HTMLElement) {
              resizeObserver?.observe(node);
            }
          }
        }
        run();
      });
      mutationObserver.observe(el, { childList: true, subtree: true });

      run();

      onCleanup(cleanup);
    });
  });

  destroyRef.onDestroy(cleanup);

  return state.asReadonly();
}

/**
 * Convenience wrapper that returns a simple boolean signal for horizontal overflow only.
 * This is the most common case (e.g. a row of tabs/headings that can scroll left/right).
 */
export function useHorizontalOverflowDetection(
  elementRef: Signal<ElementRef<HTMLElement> | undefined>,
): Signal<boolean> {
  const injector = inject(Injector);
  const destroyRef = inject(DestroyRef);

  const isScrollable = signal(false);

  let resizeObserver: ResizeObserver | null = null;
  let mutationObserver: MutationObserver | null = null;

  const check = (el: HTMLElement) => {
    isScrollable.set(el.scrollWidth > el.clientWidth);
  };

  const cleanup = () => {
    resizeObserver?.disconnect();
    mutationObserver?.disconnect();
    resizeObserver = null;
    mutationObserver = null;
  };

  runInInjectionContext(injector, () => {
    effect((onCleanup) => {
      const el = elementRef()?.nativeElement;

      if (!el) {
        isScrollable.set(false);
        return;
      }

      const run = () => check(el);

      resizeObserver = new ResizeObserver(run);
      resizeObserver.observe(el);
      for (const child of Array.from(el.children)) {
        resizeObserver.observe(child);
      }

      mutationObserver = new MutationObserver((mutations) => {
        for (const m of mutations) {
          for (const node of Array.from(m.addedNodes)) {
            if (node instanceof HTMLElement) {
              resizeObserver?.observe(node);
            }
          }
        }
        run();
      });
      mutationObserver.observe(el, { childList: true, subtree: true });

      run();

      onCleanup(cleanup);
    });
  });

  destroyRef.onDestroy(cleanup);

  return isScrollable.asReadonly();
}
