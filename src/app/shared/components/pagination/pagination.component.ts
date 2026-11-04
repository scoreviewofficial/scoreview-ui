import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-pagination',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div class="flex items-center justify-between px-4 py-3 bg-white border-t border-slate-200 rounded-b-2xl text-xs sm:text-sm text-slate-600" *ngIf="totalItems > 0">
      <div>
        Showing <span class="font-bold text-slate-900">{{ startIndex }}</span> to
        <span class="font-bold text-slate-900">{{ endIndex }}</span> of
        <span class="font-bold text-slate-900">{{ totalItems }}</span> items
      </div>

      <div class="flex items-center gap-1.5">
        <button
          (click)="prevPage()"
          [disabled]="currentPage === 1"
          class="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          title="Previous Page"
        >
          <app-icon name="arrow-left" [size]="16"></app-icon>
        </button>

        <span class="px-3 py-1 font-bold text-slate-900 bg-slate-100 rounded-lg">
          {{ currentPage }} / {{ totalPages }}
        </span>

        <button
          (click)="nextPage()"
          [disabled]="currentPage === totalPages"
          class="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          title="Next Page"
        >
          <app-icon name="chevron-right" [size]="16"></app-icon>
        </button>
      </div>
    </div>
  `
})
export class PaginationComponent {
  @Input() currentPage: number = 1;
  @Input() pageSize: number = 10;
  @Input() totalItems: number = 0;
  @Output() pageChange = new EventEmitter<number>();

  get totalPages(): number {
    return Math.max(1, Math.ceil(this.totalItems / this.pageSize));
  }

  get startIndex(): number {
    return (this.currentPage - 1) * this.pageSize + 1;
  }

  get endIndex(): number {
    return Math.min(this.currentPage * this.pageSize, this.totalItems);
  }

  prevPage(): void {
    if (this.currentPage > 1) {
      this.pageChange.emit(this.currentPage - 1);
    }
  }

  nextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.pageChange.emit(this.currentPage + 1);
    }
  }
}

