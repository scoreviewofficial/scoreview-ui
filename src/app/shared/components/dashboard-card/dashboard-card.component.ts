import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-dashboard-card',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div class="relative overflow-hidden bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all group">
      <div class="flex items-center justify-between">
        <div class="space-y-1">
          <p class="text-xs font-semibold text-slate-500 uppercase tracking-wider">{{ title }}</p>
          <div class="flex items-baseline gap-2">
            <h3 class="text-2xl lg:text-3xl font-black text-slate-900 tracking-tight">{{ value }}</h3>
            <span *ngIf="trend" class="text-xs font-semibold text-green-600 flex items-center">
              {{ trend }}
            </span>
          </div>
          <p *ngIf="subtitle" class="text-xs text-slate-400 font-medium">{{ subtitle }}</p>
        </div>
        <div
          class="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-110"
          [ngClass]="iconBgClass"
        >
          <app-icon [name]="icon" [size]="24" [customClass]="iconColorClass"></app-icon>
        </div>
      </div>
      <div class="absolute bottom-0 inset-x-0 h-1" [ngClass]="borderAccentClass"></div>
    </div>
  `
})
export class DashboardCardComponent {
  @Input() title: string = '';
  @Input() value: number | string = 0;
  @Input() subtitle?: string;
  @Input() trend?: string;
  @Input() icon: string = 'activity';
  @Input() iconBgClass: string = 'bg-green-50';
  @Input() iconColorClass: string = 'text-green-600';
  @Input() borderAccentClass: string = 'bg-green-600';
}

