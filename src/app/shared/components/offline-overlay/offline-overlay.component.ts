import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NetworkStatusService } from '../../../core/services/network-status.service';

@Component({
  selector: 'app-offline-overlay',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      *ngIf="!network.isOnline() || network.networkError()"
      class="fixed inset-0 z-[100] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div class="bg-white rounded-3xl shadow-2xl border border-slate-200 max-w-sm w-full p-7 text-center space-y-4">
        <div
          class="w-16 h-16 mx-auto rounded-2xl flex items-center justify-center text-3xl"
          [ngClass]="!network.isOnline() ? 'bg-red-50 text-red-600' : 'bg-amber-50 text-amber-600'"
        >
          {{ !network.isOnline() ? '📡' : '⚠️' }}
        </div>
        <h2 class="text-xl font-black text-slate-900">
          {{ !network.isOnline() ? 'No Internet Connection' : 'Cannot Reach Server' }}
        </h2>
        <p class="text-xs sm:text-sm text-slate-500 font-medium leading-relaxed">
          {{
            !network.isOnline()
              ? 'Please check your Wi-Fi or mobile data. The app will reconnect automatically when you are back online.'
              : 'The ScoreView server may be waking up or temporarily unreachable. Please wait a moment and try again.'
          }}
        </p>
        <div class="pt-2 flex flex-col gap-2">
          <button
            type="button"
            (click)="network.retry()"
            class="w-full py-3 px-4 rounded-xl bg-green-600 hover:bg-green-700 text-white font-extrabold text-sm shadow-md shadow-green-600/25 transition-all cursor-pointer"
          >
            Retry Connection
          </button>
          <button
            *ngIf="network.isOnline() && network.networkError()"
            type="button"
            (click)="network.setNetworkError(false)"
            class="w-full py-2.5 px-4 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-bold text-xs cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  `,
})
export class OfflineOverlayComponent {
  readonly network = inject(NetworkStatusService);
}
