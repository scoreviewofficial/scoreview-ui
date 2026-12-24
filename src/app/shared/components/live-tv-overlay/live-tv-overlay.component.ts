import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

export type TvEventType = 'four' | 'six' | 'wicket' | 'striker' | 'bowler' | null;

export interface TvEvent {
  type: Exclude<TvEventType, null>;
  title: string;
  subtitle?: string;
  key: number;
}

@Component({
  selector: 'app-live-tv-overlay',
  standalone: true,
  imports: [CommonModule],
  template: `
    <!-- Full-screen boundary / wicket flash (click-through, pure CSS) -->
    <div
      *ngIf="event && (event.type === 'four' || event.type === 'six' || event.type === 'wicket')"
      [attr.data-key]="event.key"
      class="fixed inset-0 z-[70] pointer-events-none flex items-center justify-center overflow-hidden tv-backdrop"
      [ngClass]="{
        'bg-blue-600/25': event.type === 'four',
        'bg-purple-700/30': event.type === 'six',
        'bg-red-700/30': event.type === 'wicket'
      }"
    >
      <!-- Lightweight radiating rings -->
      <div
        class="absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full tv-ring"
        [ngClass]="{
          'border-4 border-blue-400/70': event.type === 'four',
          'border-4 border-amber-300/80': event.type === 'six',
          'border-4 border-red-400/80': event.type === 'wicket'
        }"
      ></div>
      <div
        *ngIf="event.type === 'six'"
        class="absolute w-48 h-48 sm:w-72 sm:h-72 rounded-full border-4 border-purple-300/70 tv-ring-delay"
      ></div>

      <!-- Simple CSS confetti dots for SIX -->
      <ng-container *ngIf="event.type === 'six'">
        <span class="tv-spark bg-amber-300" style="--dx:-130px;--dy:-90px"></span>
        <span class="tv-spark bg-pink-400" style="--dx:130px;--dy:-100px"></span>
        <span class="tv-spark bg-emerald-300" style="--dx:-110px;--dy:85px"></span>
        <span class="tv-spark bg-sky-300" style="--dx:120px;--dy:80px"></span>
        <span class="tv-spark bg-yellow-200" style="--dx:0px;--dy:-135px"></span>
        <span class="tv-spark bg-purple-300" style="--dx:-160px;--dy:0px"></span>
        <span class="tv-spark bg-amber-400" style="--dx:160px;--dy:0px"></span>
        <span class="tv-spark bg-white" style="--dx:55px;--dy:-125px"></span>
      </ng-container>

      <!-- Main TV Broadcast Graphic -->
      <div
        class="relative px-8 py-6 sm:px-12 sm:py-8 rounded-3xl text-center shadow-2xl border-2 text-white"
        [ngClass]="{
          'bg-blue-600 bg-gradient-to-br from-blue-600 via-sky-500 to-indigo-700 border-blue-200/80 tv-pop': event.type === 'four',
          'bg-purple-700 bg-gradient-to-br from-purple-700 via-fuchsia-600 to-amber-500 border-amber-200/90 tv-pop-big': event.type === 'six',
          'bg-red-700 bg-gradient-to-br from-red-700 via-rose-600 to-slate-900 border-red-200/80 tv-shake': event.type === 'wicket'
        }"
      >
        <p class="text-xs sm:text-sm font-black uppercase tracking-[0.28em] text-white/90">
          {{ event.type === 'six' ? 'MAXIMUM!' : event.type === 'four' ? 'BOUNDARY!' : 'HOWZAT!' }}
        </p>
        <p class="text-5xl sm:text-7xl font-black tracking-tight leading-none my-1 drop-shadow-lg">
          {{ event.title }}
        </p>
        <p *ngIf="event.subtitle" class="text-xs sm:text-sm font-bold text-white/95 mt-2">
          {{ event.subtitle }}
        </p>
      </div>
    </div>

    <!-- Lightweight Lower-Third TV Banner for Batter / Bowler Change -->
    <div
      *ngIf="event && (event.type === 'striker' || event.type === 'bowler')"
      [attr.data-key]="event.key"
      class="fixed bottom-5 left-1/2 -translate-x-1/2 z-[65] pointer-events-none tv-slide-up w-[calc(100%-2rem)] max-w-md"
    >
      <div
        class="flex items-center gap-3 px-4 py-3 rounded-2xl shadow-2xl border text-white"
        [ngClass]="{
          'bg-slate-900/95 border-green-400/70': event.type === 'striker',
          'bg-slate-900/95 border-amber-400/70': event.type === 'bowler'
        }"
      >
        <div
          class="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          [ngClass]="event.type === 'striker' ? 'bg-green-500/20' : 'bg-amber-500/20'"
        >
          <img
            [src]="event.type === 'striker' ? '/images/cricket-bat.png' : '/images/cricket-ball.png'"
            alt=""
            class="w-6 h-6 object-contain"
          />
        </div>
        <div class="min-w-0">
          <p
            class="text-[10px] font-black uppercase tracking-widest"
            [ngClass]="event.type === 'striker' ? 'text-green-400' : 'text-amber-400'"
          >
            {{ event.title }}
          </p>
          <p class="text-sm font-extrabold text-white truncate">
            {{ event.subtitle }}
          </p>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .tv-backdrop {
      animation: tvFade 1.9s ease-out forwards;
    }
    .tv-pop {
      animation: tvPop 0.45s cubic-bezier(0.22, 1.4, 0.36, 1) forwards;
    }
    .tv-pop-big {
      animation: tvPopBig 0.55s cubic-bezier(0.2, 1.5, 0.35, 1) forwards;
    }
    .tv-shake {
      animation: tvPop 0.3s ease-out, tvShake 0.45s 0.2s ease-in-out;
    }
    .tv-ring {
      animation: tvRing 1.1s ease-out forwards;
    }
    .tv-ring-delay {
      animation: tvRing 1.1s 0.14s ease-out forwards;
    }
    .tv-spark {
      position: absolute;
      width: 10px;
      height: 10px;
      border-radius: 9999px;
      animation: tvSpark 1s ease-out forwards;
    }
    .tv-slide-up {
      animation: tvSlideUp 2.2s ease-out forwards;
    }
    @keyframes tvFade {
      0% { opacity: 0; }
      12% { opacity: 1; }
      78% { opacity: 1; }
      100% { opacity: 0; }
    }
    @keyframes tvPop {
      0% { transform: scale(0.55); opacity: 0; }
      100% { transform: scale(1); opacity: 1; }
    }
    @keyframes tvPopBig {
      0% { transform: scale(0.4) rotate(-6deg); opacity: 0; }
      100% { transform: scale(1) rotate(0deg); opacity: 1; }
    }
    @keyframes tvShake {
      0%, 100% { transform: translateX(0); }
      20% { transform: translateX(-10px); }
      40% { transform: translateX(10px); }
      60% { transform: translateX(-6px); }
      80% { transform: translateX(6px); }
    }
    @keyframes tvRing {
      0% { transform: scale(0.35); opacity: 0.9; }
      100% { transform: scale(2.2); opacity: 0; }
    }
    @keyframes tvSpark {
      0% { transform: translate(0, 0) scale(0.5); opacity: 1; }
      100% { transform: translate(var(--dx), var(--dy)) scale(1.2); opacity: 0; }
    }
    @keyframes tvSlideUp {
      0% { transform: translate(-50%, 30px); opacity: 0; }
      14% { transform: translate(-50%, 0); opacity: 1; }
      82% { transform: translate(-50%, 0); opacity: 1; }
      100% { transform: translate(-50%, 20px); opacity: 0; }
    }
  `],
})
export class LiveTvOverlayComponent {
  @Input() event: TvEvent | null = null;
}
