# Dynamic Scroll/Overflow Detection for Angular 21 ViewChild

## The Problem

You have a `viewChild` container with dynamically added elements. When there are too many, the container overflows and you want scroll buttons to appear. A naive `computed()` doesn't work because DOM properties (`scrollWidth`, `clientWidth`) aren't signals — Angular has no way to know when they change.

```typescript
// ❌ Only evaluates once — never updates when children are added/removed/resized
protected readonly isHeadingScrollable = computed<boolean>(() => {
  const el = this.teamHeadings()?.nativeElement;
  if (!el) return false;
  return el.scrollWidth > el.clientWidth;
});
```

## The Solution

Use browser APIs (`ResizeObserver` + `MutationObserver`) to detect DOM changes and push them into a writable signal. The utility function `useHorizontalOverflowDetection` wraps this up cleanly.

### How it works

1. **`ResizeObserver`** fires whenever the container *or any of its children* change size. This catches window resizes, CSS changes, and content reflows.
2. **`MutationObserver`** fires whenever children are added or removed from the container. When a new child is added, it is also registered with the `ResizeObserver` so future size changes to that child are tracked.
3. Both observers call a check function that compares `scrollWidth > clientWidth` and writes the result into a signal.
4. The whole setup is tied to the component lifecycle via `DestroyRef` — observers are automatically disconnected on destroy.

### Usage

```typescript
import { Component, ElementRef, viewChild } from '@angular/core';
import { useHorizontalOverflowDetection } from './use-overflow-detection';

@Component({
  selector: 'app-team-headings',
  template: `
    @if (isHeadingScrollable()) {
      <button (click)="scrollLeft()">←</button>
    }

    <div #teamHeadings class="team-headings">
      @for (team of teams; track team.id) {
        <div class="heading">{{ team.name }}</div>
      }
    </div>

    @if (isHeadingScrollable()) {
      <button (click)="scrollRight()">→</button>
    }
  `,
})
export class TeamHeadingsComponent {
  protected readonly teamHeadings = viewChild<ElementRef<HTMLDivElement>>('teamHeadings');

  // ✅ Reactively tracks overflow — updates when children are added/removed/resized
  protected readonly isHeadingScrollable = useHorizontalOverflowDetection(this.teamHeadings);

  teams: { id: number; name: string }[] = [];

  scrollLeft(): void {
    this.teamHeadings()?.nativeElement.scrollBy({ left: -200, behavior: 'smooth' });
  }

  scrollRight(): void {
    this.teamHeadings()?.nativeElement.scrollBy({ left: 200, behavior: 'smooth' });
  }
}
```

### Full overflow state (both axes)

If you need to detect vertical overflow too, use `useOverflowDetection` instead:

```typescript
protected readonly overflow = useOverflowDetection(this.container);

// overflow().overflowX — horizontal
// overflow().overflowY — vertical
```

## Files

- `src/use-overflow-detection.ts` — The reusable utility (copy into your project)
- `src/example-component.ts` — Full example component
