import { Injectable, signal, Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IconComponent } from '../icon/icon.component';

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
}

@Injectable({
  providedIn: 'root'
})
export class ToastService {
  readonly toasts = signal<Toast[]>([]);

  show(message: string, type: 'success' | 'error' | 'info' = 'success'): void {
    const id = 'toast_' + Date.now();
    const newToast: Toast = { id, type, message };
    this.toasts.update((current) => [...current, newToast]);

    setTimeout(() => {
      this.remove(id);
    }, 3500);
  }

  remove(id: string): void {
    this.toasts.update((current) => current.filter((t) => t.id !== id));
  }
}

@Component({
  selector: 'app-toast-notification',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div class="fixed top-5 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
      <div
        *ngFor="let toast of toastService.toasts()"
        class="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl border backdrop-blur-md transition-all transform animate-in slide-in-from-top-3 duration-200"
        [ngClass]="{
          'bg-slate-900/95 text-white border-green-500/40': toast.type === 'success',
          'bg-red-950/95 text-white border-red-500/40': toast.type === 'error',
          'bg-slate-900/95 text-white border-slate-700': toast.type === 'info'
        }"
      >
        <div
          class="w-6 h-6 rounded-full flex items-center justify-center shrink-0"
          [ngClass]="{
            'bg-green-500 text-white': toast.type === 'success',
            'bg-red-500 text-white': toast.type === 'error',
            'bg-blue-500 text-white': toast.type === 'info'
          }"
        >
          <app-icon [name]="toast.type === 'success' ? 'check' : toast.type === 'error' ? 'x' : 'bell'" [size]="14"></app-icon>
        </div>
        <p class="text-xs font-semibold flex-1">{{ toast.message }}</p>
        <button (click)="toastService.remove(toast.id)" class="text-slate-400 hover:text-white p-1">
          <app-icon name="x" [size]="14"></app-icon>
        </button>
      </div>
    </div>
  `
})
export class ToastNotificationComponent {
  readonly toastService = inject(ToastService);
}

