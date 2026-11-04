import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IconComponent } from '../icon/icon.component';

export interface FilterOption {
  label: string;
  value: string;
}

@Component({
  selector: 'app-filter',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  template: `
    <div class="flex items-center gap-2">
      <div class="relative shrink-0">
        <select
          [ngModel]="selectedValue"
          (ngModelChange)="onSelect($event)"
          class="appearance-none pl-3.5 pr-8 py-2.5 text-xs sm:text-sm font-semibold bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20 focus:border-green-600 transition-all text-slate-700 shadow-xs cursor-pointer min-h-[42px]"
        >
          <option value="">{{ placeholder }}</option>
          <option *ngFor="let opt of options" [value]="opt.value">
            {{ opt.label }}
          </option>
        </select>
        <app-icon name="chevron-down" [size]="14" class="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"></app-icon>
      </div>
    </div>
  `
})
export class FilterComponent {
  @Input() placeholder: string = 'All';
  @Input() options: FilterOption[] = [];
  @Input() selectedValue: string = '';
  @Output() selectedValueChange = new EventEmitter<string>();

  onSelect(val: string): void {
    this.selectedValue = val;
    this.selectedValueChange.emit(val);
  }
}

