import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { IconComponent } from '../icon/icon.component';
import { StorageService } from '../../../core/services/storage.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-mobile-bottom-nav',
  standalone: true,
  imports: [CommonModule, RouterModule, IconComponent],
  template: `
    <nav class="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 shadow-lg px-2 py-1 safe-area-pb">
      <div class="flex items-center justify-around h-14">
        <!-- Home -->
        <a
          routerLink="/dashboard"
          routerLinkActive="text-green-600 font-bold"
          [routerLinkActiveOptions]="{ exact: true }"
          class="flex flex-col items-center justify-center flex-1 min-h-[44px] text-slate-500 hover:text-green-600 text-[11px] transition-colors"
        >
          <app-icon name="home" [size]="20"></app-icon>
          <span class="mt-0.5">Home</span>
        </a>

        <!-- Matches -->
        <a
          routerLink="/matches"
          routerLinkActive="text-green-600 font-bold"
          class="flex flex-col items-center justify-center flex-1 min-h-[44px] text-slate-500 hover:text-green-600 text-[11px] transition-colors relative"
        >
          <div class="relative">
            <app-icon name="activity" [size]="20"></app-icon>
            <span *ngIf="hasLiveMatch()" class="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-red-500 animate-ping"></span>
          </div>
          <span class="mt-0.5">Matches</span>
        </a>

        <!-- Elevated Center Button (Live Scoring for Admin, Live Center for Viewer) -->
        <div class="flex-1 flex justify-center -mt-5">
          <a
            [routerLink]="
              isSuperAdmin()
                ? (activeLiveMatchId() ? ['/matches', activeLiveMatchId(), 'live-scoring'] : '/matches/create')
                : (activeLiveMatchId() ? ['/matches', activeLiveMatchId()] : '/matches')
            "
            class="w-13 h-13 rounded-full bg-gradient-to-tr from-green-600 to-emerald-500 text-white flex flex-col items-center justify-center shadow-lg shadow-green-600/40 ring-4 ring-white active:scale-95 transition-all"
            [title]="isSuperAdmin() ? 'Live Scoring' : 'Live Center'"
          >
            <app-icon [name]="isSuperAdmin() ? 'cricketBat' : 'play'" [size]="22"></app-icon>
            <span class="text-[9px] font-black uppercase tracking-tight">
              {{ isSuperAdmin() ? 'SCORE' : 'LIVE' }}
            </span>
          </a>
        </div>

        <!-- Teams -->
        <a
          routerLink="/teams"
          routerLinkActive="text-green-600 font-bold"
          class="flex flex-col items-center justify-center flex-1 min-h-[44px] text-slate-500 hover:text-green-600 text-[11px] transition-colors"
        >
          <app-icon name="shield" [size]="20"></app-icon>
          <span class="mt-0.5">Teams</span>
        </a>

        <!-- Tournaments -->
        <a
          routerLink="/tournaments"
          routerLinkActive="text-green-600 font-bold"
          class="flex flex-col items-center justify-center flex-1 min-h-[44px] text-slate-500 hover:text-green-600 text-[11px] transition-colors"
        >
          <app-icon name="trophy" [size]="20"></app-icon>
          <span class="mt-0.5">Series</span>
        </a>
      </div>
    </nav>
  `
})
export class MobileBottomNavigationComponent {
  private readonly storage = inject(StorageService);
  private readonly authService = inject(AuthService);

  readonly isSuperAdmin = this.authService.isSuperAdmin;

  readonly hasLiveMatch = () =>
    this.storage.matches().some((m) => m.status === 'Live' || m.status === 'Innings Break');

  readonly activeLiveMatchId = () => {
    const live = this.storage.matches().find((m) => m.status === 'Live' || m.status === 'Innings Break');
    return live ? live.id : null;
  };
}

