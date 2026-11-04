import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-modal',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div
      *ngIf="isOpen"
      class="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
    >
      <div
        class="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full overflow-hidden transition-all transform animate-in zoom-in-95 duration-200"
        [ngClass]="maxWidthClass"
      >
        <!-- Modal Header -->
        <div class="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h3 class="font-extrabold text-lg text-slate-900 tracking-tight">{{ title }}</h3>
          <button
            (click)="close.emit()"
            class="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
          >
            <app-icon name="x" [size]="20"></app-icon>
          </button>
        </div>

        <!-- Modal Body -->
        <div class="p-6 max-h-[80vh] overflow-y-auto">
          <ng-content></ng-content>
        </div>

        <!-- Modal Footer (Optional projection) -->
        <div class="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3" *ngIf="showFooter">
          <ng-content select="[footer]"></ng-content>
        </div>
      </div>
    </div>
  `
})
export class ModalComponent {
  @Input() isOpen = false;
  @Input() title: string = '';
  @Input() maxWidthClass: string = 'max-w-md';
  @Input() showFooter: boolean = false;
  @Output() close = new EventEmitter<void>();
}

