import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-search-bar',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  template: `
    <div class="relative w-full">
      <app-icon name="search" [size]="18" class="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"></app-icon>
      <input
        type="text"
        [ngModel]="searchQuery"
        (ngModelChange)="onQueryChange($event)"
        [placeholder]="placeholder"
        class="w-full pl-10 pr-10 py-2.5 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition-all placeholder:text-slate-400 shadow-xs"
      />
      <button
        *ngIf="searchQuery"
        (click)="clear()"
        class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
        type="button"
      >
        <app-icon name="x" [size]="16"></app-icon>
      </button>
    </div>
  `
})
export class SearchBarComponent {
  @Input() placeholder: string = 'Search...';
  @Input() searchQuery: string = '';
  @Output() searchQueryChange = new EventEmitter<string>();

  onQueryChange(value: string): void {
    this.searchQuery = value;
    this.searchQueryChange.emit(value);
  }

  clear(): void {
    this.searchQuery = '';
    this.searchQueryChange.emit('');
  }
}

