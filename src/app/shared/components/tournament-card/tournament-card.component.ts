import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Tournament, TournamentStatus } from '../../../core/models/tournament.model';
import { Match } from '../../../core/models/match.model';
import { IconComponent } from '../icon/icon.component';
import { AuthService } from '../../../core/services/auth.service';
import { getBannerDataUrl, applyBannerFallback } from '../../utils/avatar.util';

@Component({
  selector: 'app-tournament-card',
  standalone: true,
  imports: [CommonModule, RouterModule, IconComponent],
  template: `
    <div class="bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden group">
      <div>
        <!-- Tournament Banner -->
        <div class="h-28 relative bg-slate-800 overflow-hidden">
          <img
            [src]="tournament.bannerUrl || banner(tournament.name)"
            (error)="onBannerError($event, tournament.name)"
            alt="{{ tournament.name }}"
            class="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-500"
          />
          <div class="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/40 to-transparent"></div>

          <!-- Status Badge -->
          <span
            class="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider shadow-sm"
            [ngClass]="getStatusBadgeClass(tournament.status)"
          >
            {{ tournament.status }}
          </span>

          <!-- Tournament Format Pill -->
          <span class="absolute bottom-3 left-4 px-2 py-0.5 rounded-md text-[10px] font-bold bg-white/20 text-white backdrop-blur-xs">
            {{ tournament.format }} &bull; {{ tournament.rules.oversPerInnings }} Overs
          </span>
        </div>

        <!-- Content -->
        <div class="p-5">
          <h4 class="font-extrabold text-base text-slate-900 group-hover:text-green-600 transition-colors line-clamp-1">
            {{ tournament.name }}
          </h4>
          <p class="text-xs text-slate-500 mt-0.5 flex items-center gap-1.5">
            <app-icon name="mapPin" [size]="14" class="text-slate-400"></app-icon>
            <span class="truncate">{{ tournament.venue }}, {{ tournament.city }}</span>
          </p>

          <!-- Key Metrics -->
          <div class="mt-4 pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-center text-xs">
            <div class="p-2 bg-slate-50 rounded-xl">
              <span class="text-[10px] text-slate-400 font-semibold block uppercase">Teams</span>
              <span class="font-extrabold text-sm text-slate-900">{{ tournament.participatingTeamIds.length }}</span>
            </div>
            <div class="p-2 bg-slate-50 rounded-xl">
              <span class="text-[10px] text-slate-400 font-semibold block uppercase">Ball Type</span>
              <span class="font-bold text-xs text-slate-800">{{ tournament.ballType }}</span>
            </div>
            <div class="p-2 bg-slate-50 rounded-xl">
              <span class="text-[10px] text-slate-400 font-semibold block uppercase">Matches</span>
              <span class="font-extrabold text-sm text-slate-900">{{ tournament.completedMatches }}/{{ tournament.totalMatches || tournament.participatingTeamIds.length * 2 }}</span>
            </div>
          </div>

          <!-- Next / Live Match Strip -->
          <div
            *ngIf="nextMatch"
            class="mt-3 px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2"
            [ngClass]="nextMatch.status === 'Live' || nextMatch.status === 'Innings Break'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-green-50 border-green-200 text-green-900'"
          >
            <div class="min-w-0">
              <span class="block text-[10px] font-black uppercase tracking-wider">
                {{ nextMatch.status === 'Live' || nextMatch.status === 'Innings Break' ? 'Live Now' : 'Next Match' }}
              </span>
              <span class="font-extrabold truncate block">
                {{ nextMatch.teamAName }} vs {{ nextMatch.teamBName }}
              </span>
            </div>
            <span class="text-[11px] font-bold shrink-0">
              {{ nextMatch.scheduledDate }}
            </span>
          </div>

          <div class="mt-3 flex items-center justify-between text-xs text-slate-500">
            <span class="flex items-center gap-1">
              <app-icon name="calendar" [size]="14" class="text-slate-400"></app-icon>
              {{ tournament.startDate }}
            </span>
            <span class="font-semibold text-slate-700">Org: {{ tournament.organizerName }}</span>
          </div>
        </div>
      </div>

      <!-- Action Footer -->
      <div class="p-4 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
        <a
          [routerLink]="['/tournaments', tournament.id]"
          class="flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-green-600 hover:text-white text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors min-h-[38px]"
        >
          <app-icon name="trophy" [size]="14"></app-icon> View Tournament
        </a>
        <a
          [routerLink]="['/tournaments', tournament.id, 'fixtures']"
          class="p-2 rounded-xl text-slate-500 hover:text-green-600 hover:bg-slate-100 transition-colors min-h-[38px] min-w-[38px] flex items-center justify-center"
          title="Fixtures"
        >
          <app-icon name="calendar" [size]="16"></app-icon>
        </a>
        <button
          *ngIf="isSuperAdmin()"
          (click)="delete.emit(tournament.id)"
          class="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors min-h-[38px] min-w-[38px] flex items-center justify-center"
          title="Delete Tournament"
        >
          <app-icon name="trash" [size]="16"></app-icon>
        </button>
      </div>
    </div>
  `
})
export class TournamentCardComponent {
  private readonly authService = inject(AuthService);

  @Input({ required: true }) tournament!: Tournament;
  @Input() nextMatch?: Match;
  @Output() delete = new EventEmitter<string>();

  readonly isSuperAdmin = this.authService.isSuperAdmin;
  readonly banner = getBannerDataUrl;
  readonly onBannerError = applyBannerFallback;

  getStatusBadgeClass(status: TournamentStatus): string {
    switch (status) {
      case 'Ongoing':
        return 'bg-green-500 text-white animate-pulse';
      case 'Registration Open':
        return 'bg-blue-600 text-white';
      case 'Upcoming':
        return 'bg-amber-500 text-white';
      case 'Completed':
        return 'bg-slate-700 text-white';
      case 'Cancelled':
        return 'bg-red-600 text-white';
      default:
        return 'bg-slate-500 text-white';
    }
  }
}

