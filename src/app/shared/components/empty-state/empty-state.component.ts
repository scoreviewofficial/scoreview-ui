import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div class="flex flex-col items-center justify-center py-12 px-4 text-center max-w-sm mx-auto">
      <div class="w-16 h-16 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 mb-4">
        <app-icon [name]="icon" [size]="32"></app-icon>
      </div>
      <h4 class="font-extrabold text-slate-900 text-lg mb-1">{{ title }}</h4>
      <p class="text-xs sm:text-sm text-slate-500 mb-6">{{ message }}</p>
      <button
        *ngIf="actionLabel"
        (click)="action.emit()"
        class="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-green-600 text-white font-bold text-xs sm:text-sm hover:bg-green-700 transition-colors shadow-sm"
      >
        <app-icon name="plus" [size]="16"></app-icon>
        {{ actionLabel }}
      </button>
    </div>
  `
})
export class EmptyStateComponent {
  @Input() icon: string = 'cricketBat';
  @Input() title: string = 'No Records Found';
  @Input() message: string = 'There are currently no items to display.';
  @Input() actionLabel?: string;
  @Output() action = new EventEmitter<void>();
}

