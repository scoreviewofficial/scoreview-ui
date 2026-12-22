import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Match } from '../../../core/models/match.model';
import { IconComponent } from '../icon/icon.component';
import { AuthService } from '../../../core/services/auth.service';
import { getAvatarDataUrl, applyAvatarFallback } from '../../utils/avatar.util';

@Component({
  selector: 'app-match-card',
  standalone: true,
  imports: [CommonModule, RouterModule, IconComponent],
  template: `
    <div
      class="bg-white rounded-2xl border transition-all flex flex-col justify-between overflow-hidden group shadow-xs hover:shadow-md"
      [ngClass]="{
        'border-green-500/50 ring-2 ring-green-500/10': match.status === 'Live' || match.status === 'Innings Break',
        'border-slate-200/80': match.status !== 'Live' && match.status !== 'Innings Break'
      }"
    >
      <div>
        <!-- Match Header: Status Badge & Series -->
        <div class="px-5 py-3 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between text-xs">
          <div class="flex items-center gap-2 truncate">
            <span
              class="px-2 py-0.5 rounded-full font-black text-[10px] uppercase tracking-wider flex items-center gap-1.5"
              [ngClass]="getStatusBadgeClass()"
            >
              <span *ngIf="match.status === 'Live'" class="relative flex h-2 w-2">
                <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span class="relative inline-flex rounded-full h-2 w-2 bg-red-600"></span>
              </span>
              {{ match.status }}
            </span>
            <span class="text-slate-500 font-semibold truncate">{{ match.tournamentName || match.format + ' Match' }}</span>
          </div>
          <span class="text-slate-400 font-medium text-[11px] shrink-0">{{ match.scheduledDate }}</span>
        </div>

        <!-- Teams & Scores -->
        <div class="p-5 space-y-4">
          <!-- Team A Row -->
          <div class="flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <img
                [src]="match.teamALogoUrl || avatar(match.teamAShortName || match.teamAName)"
                (error)="onImgError($event, match.teamAShortName || match.teamAName)"
                alt="{{ match.teamAName }}"
                class="w-10 h-10 rounded-xl object-cover ring-1 ring-slate-200 shrink-0"
              />
              <div class="min-w-0">
                <h5 class="font-extrabold text-sm text-slate-900 truncate">{{ match.teamAName }}</h5>
                <span class="text-[11px] font-semibold text-slate-400">{{ match.teamAShortName }}</span>
              </div>
            </div>
            <div class="text-right shrink-0">
              <span class="text-base font-black text-slate-900 block tracking-tight">
                {{ getTeamScore(1) }}
              </span>
              <span class="text-[11px] font-medium text-slate-400">
                {{ getTeamOvers(1) }}
              </span>
            </div>
          </div>

          <!-- Divider -->
          <div class="relative flex py-0.5 items-center">
            <div class="flex-grow border-t border-slate-100"></div>
            <span class="flex-shrink mx-2 text-[10px] font-black uppercase text-slate-300">VS</span>
            <div class="flex-grow border-t border-slate-100"></div>
          </div>

          <!-- Team B Row -->
          <div class="flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 min-w-0">
              <img
                [src]="match.teamBLogoUrl || avatar(match.teamBShortName || match.teamBName)"
                (error)="onImgError($event, match.teamBShortName || match.teamBName)"
                alt="{{ match.teamBName }}"
                class="w-10 h-10 rounded-xl object-cover ring-1 ring-slate-200 shrink-0"
              />
              <div class="min-w-0">
                <h5 class="font-extrabold text-sm text-slate-900 truncate">{{ match.teamBName }}</h5>
                <span class="text-[11px] font-semibold text-slate-400">{{ match.teamBShortName }}</span>
              </div>
            </div>
            <div class="text-right shrink-0">
              <span class="text-base font-black text-slate-900 block tracking-tight">
                {{ getTeamScore(2) }}
              </span>
              <span class="text-[11px] font-medium text-slate-400">
                {{ getTeamOvers(2) }}
              </span>
            </div>
          </div>

          <!-- Match Situation / Equation / Result Banner -->
          <div class="p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-xs">
            <p class="font-bold text-slate-800 truncate" *ngIf="match.status === 'Live'">
              {{ getLiveEquation() }}
            </p>
            <p class="font-bold text-green-700 truncate" *ngIf="match.status === 'Completed'">
              {{ match.result?.margin || match.result?.summary || 'Match Completed' }}
            </p>
            <p class="font-semibold text-slate-600 truncate" *ngIf="match.status === 'Upcoming'">
              Starts at {{ match.scheduledTime }} &bull; {{ match.venue }}
            </p>
            <p class="font-bold text-amber-600 truncate" *ngIf="match.status === 'Innings Break'">
              Innings Break &bull; Target: {{ match.innings[0].totalRuns + 1 }}
            </p>
          </div>
        </div>
      </div>

      <!-- Action Buttons Footer -->
      <div class="p-4 pt-0 flex items-center gap-2">
        <!-- Super Admin: Live Scoring button -->
        <a
          *ngIf="isSuperAdmin() && (match.status === 'Live' || match.status === 'Innings Break')"
          [routerLink]="['/matches', match.id, 'live-scoring']"
          class="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-green-600/25 transition-all min-h-[40px]"
        >
          <app-icon name="cricketBat" [size]="16"></app-icon> Live Scoring
        </a>

        <!-- Super Admin: Upcoming Start Match button -->
        <a
          *ngIf="isSuperAdmin() && match.status === 'Upcoming'"
          [routerLink]="['/matches', match.id, 'live-scoring']"
          class="flex-1 py-2.5 px-3 rounded-xl bg-green-600 hover:bg-green-700 text-white font-bold text-xs flex items-center justify-center gap-1.5 transition-colors min-h-[40px]"
        >
          <app-icon name="play" [size]="14"></app-icon> Start Match
        </a>

        <!-- Viewer: Live Center button for Live matches -->
        <a
          *ngIf="!isSuperAdmin() && (match.status === 'Live' || match.status === 'Innings Break')"
          [routerLink]="['/matches', match.id]"
          class="flex-1 py-2.5 px-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-red-600/25 transition-all min-h-[40px]"
        >
          <app-icon name="activity" [size]="15"></app-icon> Live Center
        </a>

        <!-- View Scorecard / Details button -->
        <a
          [routerLink]="['/matches', match.id, 'scorecard']"
          class="py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors min-h-[40px]"
          [ngClass]="{ 'flex-1': match.status === 'Completed' || (!isSuperAdmin() && match.status === 'Upcoming') }"
        >
          <app-icon name="eye" [size]="14"></app-icon>
          <span>Scorecard</span>
        </a>
      </div>
    </div>
  `
})
export class MatchCardComponent {
  private readonly authService = inject(AuthService);

  @Input({ required: true }) match!: Match;
  @Output() delete = new EventEmitter<string>();

  readonly isSuperAdmin = this.authService.isSuperAdmin;
  readonly avatar = getAvatarDataUrl;
  readonly onImgError = applyAvatarFallback;

  getStatusBadgeClass(): string {
    switch (this.match.status) {
      case 'Live':
        return 'bg-red-50 text-red-600 border border-red-200';
      case 'Innings Break':
        return 'bg-amber-50 text-amber-700 border border-amber-200';
      case 'Completed':
        return 'bg-slate-100 text-slate-700 border border-slate-200';
      case 'Upcoming':
        return 'bg-blue-50 text-blue-700 border border-blue-200';
      default:
        return 'bg-slate-100 text-slate-600';
    }
  }

  getTeamScore(inningsIndex: 1 | 2): string {
    const inn = this.match.innings[inningsIndex - 1];
    if (!inn || (inn.totalRuns === 0 && inn.overs === 0 && inn.wickets === 0 && this.match.status === 'Upcoming')) {
      return '-';
    }
    return `${inn.totalRuns}/${inn.wickets}`;
  }

  getTeamOvers(inningsIndex: 1 | 2): string {
    const inn = this.match.innings[inningsIndex - 1];
    if (!inn || (inn.totalRuns === 0 && inn.overs === 0 && this.match.status === 'Upcoming')) {
      return '';
    }
    return `(${inn.overs} ov)`;
  }

  getLiveEquation(): string {
    if (this.match.currentInningsNumber === 2) {
      const inn2 = this.match.innings[1];
      const target = inn2.target || (this.match.innings[0].totalRuns + 1);
      const runsNeeded = target - inn2.totalRuns;
      const ballsLeft = (this.match.totalOvers * 6) - inn2.legalBalls;

      if (runsNeeded <= 0) return `${inn2.battingTeamName} won!`;
      return `${this.match.teamBShortName} needs ${runsNeeded} runs in ${ballsLeft} balls`;
    } else {
      const inn1 = this.match.innings[0];
      const crr = inn1.overs > 0 ? (inn1.totalRuns / (inn1.legalBalls / 6)).toFixed(2) : '0.00';
      return `CRR: ${crr} &bull; ${inn1.battingTeamName} batting first`;
    }
  }
}

