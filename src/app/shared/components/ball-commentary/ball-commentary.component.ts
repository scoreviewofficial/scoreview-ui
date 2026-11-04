import { Component, Input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BallEvent } from '../../../core/models/scoring.model';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-ball-commentary',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div class="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5">
      <!-- Header with Filter Chips -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
        <h4 class="font-extrabold text-base text-slate-900 tracking-tight flex items-center gap-2">
          <app-icon name="activity" [size]="18" class="text-green-600"></app-icon>
          Ball by Ball Commentary
        </h4>

        <!-- Filters -->
        <div class="flex items-center gap-1.5 overflow-x-auto text-xs pb-1 sm:pb-0">
          <button
            *ngFor="let tab of filterTabs"
            (click)="activeFilter.set(tab.id)"
            class="px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-colors"
            [ngClass]="{
              'bg-green-600 text-white shadow-xs': activeFilter() === tab.id,
              'bg-slate-100 text-slate-600 hover:bg-slate-200': activeFilter() !== tab.id
            }"
          >
            {{ tab.label }}
          </button>
        </div>
      </div>

      <!-- Commentary Stream -->
      <div class="divide-y divide-slate-100 max-h-[500px] overflow-y-auto mt-2 pr-1 scrollbar-thin">
        <div
          *ngFor="let ball of filteredBalls"
          class="py-3.5 flex items-start gap-3.5 group hover:bg-slate-50/60 transition-colors rounded-xl px-2"
        >
          <!-- Over.Ball pill -->
          <div class="flex flex-col items-center shrink-0 w-12">
            <span class="text-xs font-black text-slate-900">
              {{ ball.overNumber }}.{{ ball.ballInOver }}
            </span>
            <span
              class="mt-1 w-7 h-7 rounded-full flex items-center justify-center text-xs font-black shadow-xs"
              [ngClass]="getBallBadgeClass(ball)"
            >
              {{ ball.displayBall }}
            </span>
          </div>

          <!-- Commentary Text & Details -->
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <span class="font-extrabold text-xs text-slate-900">{{ ball.bowlerName }}</span>
              <span class="text-slate-400 text-xs">to</span>
              <span class="font-bold text-xs text-slate-800">{{ ball.strikerName }}</span>

              <!-- Highlight Pill -->
              <span
                *ngIf="ball.isWicket"
                class="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-red-100 text-red-700 animate-pulse"
              >
                WICKET
              </span>
              <span
                *ngIf="ball.isBoundarySix"
                class="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-purple-100 text-purple-700"
              >
                SIX
              </span>
              <span
                *ngIf="ball.isBoundaryFour"
                class="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-blue-100 text-blue-700"
              >
                FOUR
              </span>
            </div>

            <p class="text-xs sm:text-sm text-slate-700 mt-1 leading-relaxed">
              {{ ball.commentary }}
            </p>
          </div>
        </div>

        <div *ngIf="filteredBalls.length === 0" class="py-8 text-center text-xs text-slate-400">
          No commentary events match the selected filter.
        </div>
      </div>
    </div>
  `
})
export class BallCommentaryComponent {
  @Input({ required: true }) ballEvents: BallEvent[] = [];

  readonly activeFilter = signal<'all' | 'wickets' | 'boundaries'>('all');

  readonly filterTabs = [
    { id: 'all' as const, label: 'All Balls' },
    { id: 'boundaries' as const, label: 'Boundaries (4s & 6s)' },
    { id: 'wickets' as const, label: 'Wickets' }
  ];

  get filteredBalls(): BallEvent[] {
    const filter = this.activeFilter();
    if (filter === 'wickets') {
      return this.ballEvents.filter((b) => b.isWicket);
    }
    if (filter === 'boundaries') {
      return this.ballEvents.filter((b) => b.isBoundaryFour || b.isBoundarySix || b.runsBat === 4 || b.runsBat === 6);
    }
    return this.ballEvents;
  }

  getBallBadgeClass(ball: BallEvent): string {
    if (ball.isWicket) return 'bg-red-600 text-white';
    if (ball.isBoundarySix || ball.runsBat === 6) return 'bg-purple-600 text-white';
    if (ball.isBoundaryFour || ball.runsBat === 4) return 'bg-blue-600 text-white';
    if (ball.extraType === 'wide' || ball.extraType === 'no-ball') return 'bg-amber-500 text-white';
    if (ball.runsBat === 0) return 'bg-slate-200 text-slate-700';
    return 'bg-green-600 text-white';
  }
}

