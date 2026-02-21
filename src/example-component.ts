import { Component, ElementRef, viewChild } from '@angular/core';
import { useHorizontalOverflowDetection } from './use-overflow-detection';

/**
 * Example showing how to replace the hardcoded / broken computed approach
 * with the reactive useHorizontalOverflowDetection utility.
 */
@Component({
  selector: 'app-team-headings',
  template: `
    <div class="headings-wrapper">
      @if (isHeadingScrollable()) {
        <button (click)="scrollLeft()">←</button>
      }

      <div #teamHeadings class="team-headings">
        <!-- dynamically added children go here -->
        @for (team of teams; track team.id) {
          <div class="heading">{{ team.name }}</div>
        }
      </div>

      @if (isHeadingScrollable()) {
        <button (click)="scrollRight()">→</button>
      }
    </div>
  `,
  styles: `
    .headings-wrapper {
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .team-headings {
      display: flex;
      gap: 8px;
      overflow: hidden;
    }
    .heading {
      white-space: nowrap;
      padding: 8px 16px;
    }
  `,
})
export class TeamHeadingsComponent {
  protected readonly teamHeadings = viewChild<ElementRef<HTMLDivElement>>('teamHeadings');

  // ✅ This replaces the broken computed() approach.
  // It automatically reacts to:
  //   - children being added/removed (MutationObserver)
  //   - the container or children changing size (ResizeObserver)
  //   - window resizes (ResizeObserver on the container)
  protected readonly isHeadingScrollable = useHorizontalOverflowDetection(this.teamHeadings);

  teams: { id: number; name: string }[] = [];

  scrollLeft(): void {
    this.teamHeadings()?.nativeElement.scrollBy({ left: -200, behavior: 'smooth' });
  }

  scrollRight(): void {
    this.teamHeadings()?.nativeElement.scrollBy({ left: 200, behavior: 'smooth' });
  }
}
