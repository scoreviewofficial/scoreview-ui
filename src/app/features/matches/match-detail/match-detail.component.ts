import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { MatchService } from '../../../core/services/match.service';
import { PlayerService } from '../../../core/services/player.service';
import { AuthService } from '../../../core/services/auth.service';
import { Match } from '../../../core/models/match.model';
import { Player } from '../../../core/models/player.model';
import { ScorecardTableComponent } from '../../../shared/components/scorecard-table/scorecard-table.component';
import { BallCommentaryComponent } from '../../../shared/components/ball-commentary/ball-commentary.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { getAvatarDataUrl, applyAvatarFallback } from '../../../shared/utils/avatar.util';

@Component({
  selector: 'app-match-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, ScorecardTableComponent, BallCommentaryComponent, IconComponent],
  template: `
    <div class="space-y-6 pb-12" *ngIf="match()">
      <!-- Match Header Banner -->
      <div class="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden p-6">
        <div class="flex items-center justify-between pb-4 border-b border-slate-100 text-xs">
          <div class="flex items-center gap-2">
            <span
              class="px-2.5 py-0.5 rounded-full font-black text-[10px] uppercase tracking-wider"
              [ngClass]="{
                'bg-red-50 text-red-600 border border-red-200': match()!.status === 'Live',
                'bg-slate-100 text-slate-700': match()!.status !== 'Live'
              }"
            >
              {{ match()!.status }}
            </span>
            <span class="text-slate-500 font-semibold">{{ match()!.tournamentName || match()!.format }}</span>
          </div>
          <span class="text-slate-400 font-medium">{{ match()!.scheduledDate }} &bull; {{ match()!.venue }}</span>
        </div>

        <div class="flex justify-end pt-3">
          <button
            type="button"
            (click)="refreshMatch()"
            class="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-colors"
          >
            <app-icon name="refresh" [size]="14"></app-icon> Refresh Score
          </button>
        </div>

        <!-- Scores Hero Row -->
        <div class="py-6 grid grid-cols-1 sm:grid-cols-2 gap-6 items-center">
          <!-- Team A -->
          <div class="flex items-center gap-4">
            <img
              [src]="match()!.teamALogoUrl || avatar(match()!.teamAShortName || match()!.teamAName)"
              (error)="onImgError($event, match()!.teamAShortName || match()!.teamAName)"
              alt="{{ match()!.teamAName }}"
              class="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover ring-2 ring-slate-100 shadow-sm shrink-0"
            />
            <div>
              <h2 class="font-extrabold text-lg sm:text-xl text-slate-900">{{ match()!.teamAName }}</h2>
              <div class="flex items-baseline gap-2 mt-0.5">
                <span class="text-2xl font-black text-slate-900 tracking-tight">
                  {{ match()!.innings[0].totalRuns }}/{{ match()!.innings[0].wickets }}
                </span>
                <span class="text-xs font-semibold text-slate-400">({{ match()!.innings[0].overs }} ov)</span>
              </div>
            </div>
          </div>

          <!-- Team B -->
          <div class="flex items-center gap-4 sm:justify-end">
            <div class="sm:text-right">
              <h2 class="font-extrabold text-lg sm:text-xl text-slate-900">{{ match()!.teamBName }}</h2>
              <div class="flex items-baseline gap-2 sm:justify-end mt-0.5">
                <span class="text-2xl font-black text-slate-900 tracking-tight">
                  {{ match()!.innings[1].totalRuns }}/{{ match()!.innings[1].wickets }}
                </span>
                <span class="text-xs font-semibold text-slate-400">({{ match()!.innings[1].overs }} ov)</span>
              </div>
            </div>
            <img
              [src]="match()!.teamBLogoUrl || avatar(match()!.teamBShortName || match()!.teamBName)"
              (error)="onImgError($event, match()!.teamBShortName || match()!.teamBName)"
              alt="{{ match()!.teamBName }}"
              class="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover ring-2 ring-slate-100 shadow-sm shrink-0"
            />
          </div>
        </div>

        <!-- Result / Live Equation Banner -->
        <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div>
            <p class="font-bold text-slate-800 text-sm" *ngIf="match()!.status === 'Live'">
              {{ match()!.currentInningsNumber === 2 ? 'Run chase in progress' : '1st Innings in progress' }}
            </p>
            <p class="font-bold text-green-700 text-sm" *ngIf="match()!.status === 'Completed'">
              {{ match()!.result?.margin || match()!.result?.summary }}
            </p>
            <p class="font-semibold text-slate-600" *ngIf="match()!.toss">
              Toss: {{ match()!.toss?.winnerName }} won the toss and elected to {{ match()!.toss?.decision }}.
            </p>
          </div>

          <a
            *ngIf="isSuperAdmin() && (match()!.status === 'Live' || match()!.status === 'Innings Break')"
            [routerLink]="['/matches', match()!.id, 'live-scoring']"
            class="px-5 py-2.5 rounded-xl bg-green-600 bg-gradient-to-r from-green-600 to-emerald-500 hover:from-green-500 hover:to-emerald-400 text-white font-extrabold text-xs shadow-md shadow-green-600/30 transition-all flex items-center justify-center gap-2 shrink-0"
          >
            <app-icon name="cricketBat" [size]="16"></app-icon> Enter Live Scoring
          </a>
        </div>

        <!-- Navigation Tabs -->
        <div class="px-2 pt-4 border-t border-slate-100 flex items-center gap-6 overflow-x-auto text-xs sm:text-sm font-bold">
          <button
            *ngFor="let tab of tabs"
            (click)="activeTab.set(tab.id)"
            class="py-2.5 border-b-2 whitespace-nowrap transition-colors"
            [ngClass]="{
              'border-green-600 text-green-600': activeTab() === tab.id,
              'border-transparent text-slate-500 hover:text-slate-800': activeTab() !== tab.id
            }"
          >
            {{ tab.label }}
          </button>
        </div>
      </div>

      <!-- Tab 1: Summary -->
      <div *ngIf="activeTab() === 'summary'" class="space-y-6">
        <app-scorecard-table
          [innings1]="match()!.innings[0]"
          [innings2]="match()!.innings[1]"
        ></app-scorecard-table>
      </div>

      <!-- Tab 2: Scorecard -->
      <div *ngIf="activeTab() === 'scorecard'" class="space-y-6">
        <app-scorecard-table
          [innings1]="match()!.innings[0]"
          [innings2]="match()!.innings[1]"
        ></app-scorecard-table>
      </div>

      <!-- Tab 3: Commentary -->
      <div *ngIf="activeTab() === 'commentary'" class="space-y-6">
        <app-ball-commentary
          [ballEvents]="allCommentaryBalls"
        ></app-ball-commentary>
      </div>

      <!-- Tab 4: Playing XI -->
      <div *ngIf="activeTab() === 'playing-xi'" class="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <!-- Team A XI -->
        <div class="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
          <h3 class="font-extrabold text-sm text-slate-900 border-b border-slate-100 pb-2">
            {{ match()!.teamAName }} Playing XI
          </h3>
          <div class="divide-y divide-slate-100">
            <div *ngFor="let p of teamAPlayers; let i = index" class="py-2.5 flex items-center justify-between text-xs">
              <div class="flex items-center gap-2.5">
                <span class="w-5 text-slate-400 font-bold">{{ i + 1 }}</span>
                <img
                  [src]="p.photoUrl || avatar(p.fullName)"
                  (error)="onImgError($event, p.fullName)"
                  class="w-7 h-7 rounded-full object-cover"
                  alt=""
                />
                <span class="font-extrabold text-slate-900">{{ p.fullName }}</span>
              </div>
              <span class="text-slate-400 font-medium">{{ p.role }}</span>
            </div>
          </div>
        </div>

        <!-- Team B XI -->
        <div class="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-3">
          <h3 class="font-extrabold text-sm text-slate-900 border-b border-slate-100 pb-2">
            {{ match()!.teamBName }} Playing XI
          </h3>
          <div class="divide-y divide-slate-100">
            <div *ngFor="let p of teamBPlayers; let i = index" class="py-2.5 flex items-center justify-between text-xs">
              <div class="flex items-center gap-2.5">
                <span class="w-5 text-slate-400 font-bold">{{ i + 1 }}</span>
                <img
                  [src]="p.photoUrl || avatar(p.fullName)"
                  (error)="onImgError($event, p.fullName)"
                  class="w-7 h-7 rounded-full object-cover"
                  alt=""
                />
                <span class="font-extrabold text-slate-900">{{ p.fullName }}</span>
              </div>
              <span class="text-slate-400 font-medium">{{ p.role }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Tab 5: Statistics & Match Officials -->
      <div *ngIf="activeTab() === 'statistics'" class="space-y-6">
        <div class="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4 text-xs">
          <h3 class="font-extrabold text-base text-slate-900">Match Officials & Conditions</h3>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div class="p-3 bg-slate-50 rounded-2xl">
              <span class="text-slate-400 uppercase text-[10px] font-bold block">Umpire 1</span>
              <p class="font-bold text-slate-800 text-sm mt-0.5">{{ match()!.officials.umpire1 || 'Official Umpire' }}</p>
            </div>
            <div class="p-3 bg-slate-50 rounded-2xl">
              <span class="text-slate-400 uppercase text-[10px] font-bold block">Umpire 2</span>
              <p class="font-bold text-slate-800 text-sm mt-0.5">{{ match()!.officials.umpire2 || 'Official Umpire' }}</p>
            </div>
            <div class="p-3 bg-slate-50 rounded-2xl">
              <span class="text-slate-400 uppercase text-[10px] font-bold block">Official Scorer</span>
              <p class="font-bold text-slate-800 text-sm mt-0.5">{{ match()!.officials.scorer || 'ScoreView Scorer' }}</p>
            </div>
            <div class="p-3 bg-slate-50 rounded-2xl">
              <span class="text-slate-400 uppercase text-[10px] font-bold block">Pitch & Ball</span>
              <p class="font-bold text-slate-800 text-sm mt-0.5">{{ match()!.pitchType }} &bull; {{ match()!.ballType }}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class MatchDetailComponent implements OnInit {
  private readonly matchService = inject(MatchService);
  private readonly playerService = inject(PlayerService);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  readonly isSuperAdmin = this.authService.isSuperAdmin;
  readonly avatar = getAvatarDataUrl;
  readonly onImgError = applyAvatarFallback;

  readonly match = signal<Match | null>(null);
  readonly activeTab = signal<'summary' | 'scorecard' | 'commentary' | 'playing-xi' | 'statistics'>('summary');

  readonly tabs = [
    { id: 'summary' as const, label: 'Summary' },
    { id: 'scorecard' as const, label: 'Full Scorecard' },
    { id: 'commentary' as const, label: 'Commentary' },
    { id: 'playing-xi' as const, label: 'Playing XI' },
    { id: 'statistics' as const, label: 'Match Info' }
  ];

  get allCommentaryBalls() {
    const m = this.match();
    if (!m) return [];
    return [...m.innings[1].ballEvents, ...m.innings[0].ballEvents];
  }

  get teamAPlayers(): Player[] {
    const m = this.match();
    if (!m) return [];
    return this.playerService.players().filter((p) => m.playingXI.teamA.includes(p.id) || p.teamId === m.teamAId);
  }

  get teamBPlayers(): Player[] {
    const m = this.match();
    if (!m) return [];
    return this.playerService.players().filter((p) => m.playingXI.teamB.includes(p.id) || p.teamId === m.teamBId);
  }

  ngOnInit(): void {
    this.refreshMatch();

    // Check query param or sub-route
    const sub = this.route.snapshot.url[this.route.snapshot.url.length - 1]?.path;
    if (sub && ['scorecard', 'commentary', 'playing-xi'].includes(sub)) {
      this.activeTab.set(sub as any);
    }
  }

  refreshMatch(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.matchService.getMatchById(id).subscribe((m) => this.match.set(m || null));
    }
  }
}

