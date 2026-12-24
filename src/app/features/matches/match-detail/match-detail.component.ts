import { Component, inject, OnInit, OnDestroy, PLATFORM_ID, signal } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { MatchService, BackendScoreboardDto } from '../../../core/services/match.service';
import {
  LiveScoreHubService,
  BackendMatchScorecardDto,
  ScoreUpdatedPayload,
} from '../../../core/services/live-score-hub.service';
import { PlayerService } from '../../../core/services/player.service';
import { AuthService } from '../../../core/services/auth.service';
import { API_ENDPOINTS } from '../../../core/constants/api-endpoints';
import { Match, MatchStatus } from '../../../core/models/match.model';
import { Innings, BattingScorecardItem, BowlingScorecardItem, FallOfWicket } from '../../../core/models/scoring.model';
import { Player } from '../../../core/models/player.model';
import { ScorecardTableComponent } from '../../../shared/components/scorecard-table/scorecard-table.component';
import { BallCommentaryComponent } from '../../../shared/components/ball-commentary/ball-commentary.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { LiveTvOverlayComponent, TvEvent } from '../../../shared/components/live-tv-overlay/live-tv-overlay.component';
import { getAvatarDataUrl, applyAvatarFallback } from '../../../shared/utils/avatar.util';

@Component({
  selector: 'app-match-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, ScorecardTableComponent, BallCommentaryComponent, IconComponent, LiveTvOverlayComponent],
  template: `
    <app-live-tv-overlay [event]="tvEvent()"></app-live-tv-overlay>
    <div class="space-y-6 pb-12" *ngIf="match()">
      <!-- Match Header Banner -->
      <div class="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden p-6">
        <div class="flex items-center justify-between pb-4 border-b border-slate-100 text-xs">
          <div class="flex items-center gap-2">
            <span
              class="px-2.5 py-0.5 rounded-full font-black text-[10px] uppercase tracking-wider"
              [ngClass]="{
                'bg-red-50 text-red-600 border border-red-200': match()!.status === 'Live',
                'bg-amber-50 text-amber-700 border border-amber-300': match()!.status === 'Innings Break',
                'bg-green-50 text-green-700 border border-green-200': match()!.status === 'Completed',
                'bg-slate-100 text-slate-700': match()!.status !== 'Live' && match()!.status !== 'Innings Break' && match()!.status !== 'Completed'
              }"
            >
              {{ match()!.status }}
            </span>
            <span class="text-slate-500 font-semibold">{{ match()!.tournamentName || match()!.format }}</span>
          </div>
          <span class="text-slate-400 font-medium">{{ match()!.scheduledDate }} &bull; {{ match()!.venue }}</span>
        </div>

        <div class="flex items-center justify-between gap-2 pt-3">
          <div class="flex items-center gap-2 text-[11px] font-bold" *ngIf="match()!.status === 'Live' || match()!.status === 'Innings Break'">
            <span
              class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full"
              [ngClass]="{
                'bg-green-50 text-green-700 border border-green-200': liveScoreHub.connectionState() === 'connected',
                'bg-amber-50 text-amber-700 border border-amber-200': liveScoreHub.connectionState() !== 'connected'
              }"
            >
              <span
                class="w-2 h-2 rounded-full"
                [ngClass]="{
                  'bg-green-500 animate-pulse': liveScoreHub.connectionState() === 'connected',
                  'bg-amber-500': liveScoreHub.connectionState() !== 'connected'
                }"
              ></span>
              {{ liveScoreHub.connectionState() === 'connected' ? 'Live auto-update' : 'Auto-refreshing' }}
            </span>
          </div>
          <span *ngIf="match()!.status !== 'Live' && match()!.status !== 'Innings Break'"></span>
          <button
            type="button"
            (click)="refreshMatch()"
            class="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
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

        <!-- Live At The Crease: Who is Batting & Bowling (only when ball is live) -->
        <div
          *ngIf="match()!.status === 'Live'"
          class="mb-4 grid grid-cols-1 md:grid-cols-3 gap-3"
        >
          <!-- Striker (On Strike) -->
          <div class="p-3.5 rounded-2xl bg-green-50 border border-green-200 flex items-center justify-between gap-3">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-9 h-9 rounded-xl bg-white border border-green-200 flex items-center justify-center shrink-0">
                <img src="/images/cricket-bat.png" alt="Batter" class="w-5 h-5 object-contain" />
              </div>
              <div class="min-w-0">
                <span class="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-green-700">
                  <span class="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                  Batting • On Strike *
                </span>
                <p class="font-extrabold text-sm text-slate-900 truncate">
                  {{ strikerCard?.playerName || 'Not selected' }}
                </p>
              </div>
            </div>
            <div class="text-right shrink-0" *ngIf="strikerCard">
              <p class="text-base font-black text-slate-900 leading-tight">
                {{ strikerCard.runs }} <span class="text-xs font-semibold text-slate-500">({{ strikerCard.balls }})</span>
              </p>
              <p class="text-[10px] font-bold text-slate-500">
                {{ strikerCard.fours }}×4 &bull; {{ strikerCard.sixes }}×6
              </p>
            </div>
          </div>

          <!-- Non-Striker -->
          <div class="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0">
                <img src="/images/cricket-bat.png" alt="Batter" class="w-5 h-5 object-contain opacity-80" />
              </div>
              <div class="min-w-0">
                <span class="text-[10px] font-black uppercase tracking-wider text-slate-500 block">
                  Batting • Non-Striker
                </span>
                <p class="font-extrabold text-sm text-slate-900 truncate">
                  {{ nonStrikerCard?.playerName || 'Not selected' }}
                </p>
              </div>
            </div>
            <div class="text-right shrink-0" *ngIf="nonStrikerCard">
              <p class="text-base font-black text-slate-900 leading-tight">
                {{ nonStrikerCard.runs }} <span class="text-xs font-semibold text-slate-500">({{ nonStrikerCard.balls }})</span>
              </p>
              <p class="text-[10px] font-bold text-slate-500">
                {{ nonStrikerCard.fours }}×4 &bull; {{ nonStrikerCard.sixes }}×6
              </p>
            </div>
          </div>

          <!-- Current Bowler -->
          <div class="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-9 h-9 rounded-xl bg-white border border-amber-200 flex items-center justify-center shrink-0">
                <img src="/images/cricket-ball.png" alt="Bowler" class="w-5 h-5 object-contain" />
              </div>
              <div class="min-w-0">
                <span class="text-[10px] font-black uppercase tracking-wider text-amber-700 block">
                  Bowling
                </span>
                <p class="font-extrabold text-sm text-slate-900 truncate">
                  {{ bowlerCard?.playerName || 'Not selected' }}
                </p>
              </div>
            </div>
            <div class="text-right shrink-0" *ngIf="bowlerCard">
              <p class="text-base font-black text-slate-900 leading-tight">
                {{ bowlerCard.wickets }}-{{ bowlerCard.runs }} <span class="text-xs font-semibold text-slate-500">({{ bowlerCard.overs }})</span>
              </p>
              <p class="text-[10px] font-bold text-amber-700">
                Econ {{ bowlerCard.economy | number:'1.1-2' }}
              </p>
            </div>
          </div>
        </div>

        <!-- Result / Target Equation / This Over Banner -->
        <div
          class="p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
          [ngClass]="{
            'bg-amber-50 border-amber-300': match()!.status === 'Innings Break',
            'bg-green-50 border-green-200': match()!.status === 'Completed',
            'bg-blue-50 border-blue-200': match()!.status === 'Live' && match()!.currentInningsNumber === 2,
            'bg-slate-50 border-slate-100': match()!.status === 'Upcoming' || (match()!.status === 'Live' && match()!.currentInningsNumber !== 2) || match()!.status === 'Abandoned'
          }"
        >
          <div class="space-y-1.5">
            <!-- Innings Break Highlight -->
            <ng-container *ngIf="match()!.status === 'Innings Break'">
              <p class="text-[11px] font-black uppercase tracking-widest text-amber-700">
                Mid-Innings Break • 2nd Innings Coming Up
              </p>
              <p class="text-base sm:text-lg font-black text-slate-900">
                {{ chasingTeamName }} need <span class="text-amber-700">{{ targetRuns }} runs</span> in {{ match()!.totalOvers }} overs to win
              </p>
              <p class="text-xs font-bold text-slate-600">
                Target: <span class="text-slate-900">{{ targetRuns }}</span> &bull; Required Run Rate: <span class="text-amber-700">{{ requiredRunRate | number:'1.2-2' }}</span>
              </p>
            </ng-container>

            <!-- Live 2nd Innings Chase Equation -->
            <div *ngIf="match()!.status === 'Live' && match()!.currentInningsNumber === 2" class="text-sm font-black text-blue-900">
              {{ chasingTeamName }} need <span class="text-blue-700">{{ runsNeeded }}</span> runs from <span class="text-blue-700">{{ ballsRemaining }}</span> balls
              <span class="text-xs font-bold text-blue-700/80 ml-1">(Target {{ targetRuns }} • RRR {{ requiredRunRate | number:'1.2-2' }})</span>
            </div>

            <!-- Live: Show ONLY current over balls clearly -->
            <div class="flex items-center gap-2 flex-wrap" *ngIf="match()!.status === 'Live'">
              <span class="text-xs font-black uppercase tracking-wider text-slate-700 mr-1">
                This Over (Ov {{ currentOverNumber }}):
              </span>
              <span
                *ngFor="let b of currentOverBalls"
                class="min-w-7 h-7 px-2 rounded-full text-xs font-black flex items-center justify-center shadow-xs"
                [ngClass]="{
                  'bg-red-600 text-white': b === 'W' || b === 'w',
                  'bg-purple-600 text-white': b === '6',
                  'bg-blue-600 text-white': b === '4',
                  'bg-amber-100 text-amber-800 border border-amber-300': b.toLowerCase().includes('wd') || b.toLowerCase().includes('nb'),
                  'bg-slate-200 text-slate-700': b === '0',
                  'bg-green-100 text-green-800 border border-green-200': b !== '0' && b !== '4' && b !== '6' && b.toUpperCase() !== 'W' && !b.toLowerCase().includes('wd') && !b.toLowerCase().includes('nb')
                }"
              >
                {{ b }}
              </span>
              <span *ngIf="currentOverBalls.length === 0" class="text-xs font-semibold text-slate-400">
                Over starting...
              </span>
            </div>

            <!-- Completed Result Highlight -->
            <p class="font-black text-green-800 text-base sm:text-lg" *ngIf="match()!.status === 'Completed'">
              {{ match()!.result?.margin || match()!.result?.summary }}
            </p>
            <p class="font-semibold text-slate-600" *ngIf="match()!.status === 'Upcoming' && match()!.toss">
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
export class MatchDetailComponent implements OnInit, OnDestroy {
  private readonly matchService = inject(MatchService);
  readonly liveScoreHub = inject(LiveScoreHubService);
  private readonly http = inject(HttpClient);
  private readonly playerService = inject(PlayerService);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly platformId = inject(PLATFORM_ID);

  private matchId: string | null = null;
  private pollTimer: ReturnType<typeof setInterval> | null = null;
  private tvTimer: ReturnType<typeof setTimeout> | null = null;
  private tvKey = 0;

  readonly isSuperAdmin = this.authService.isSuperAdmin;
  readonly avatar = getAvatarDataUrl;
  readonly onImgError = applyAvatarFallback;

  readonly match = signal<Match | null>(null);
  readonly tvEvent = signal<TvEvent | null>(null);
  readonly activeTab = signal<'summary' | 'scorecard' | 'commentary' | 'playing-xi' | 'statistics'>('summary');

  readonly tabs = [
    { id: 'summary' as const, label: 'Summary' },
    { id: 'scorecard' as const, label: 'Full Scorecard' },
    { id: 'commentary' as const, label: 'Commentary' },
    { id: 'playing-xi' as const, label: 'Playing XI' },
    { id: 'statistics' as const, label: 'Match Info' }
  ];

  get currentInnings(): Innings {
    const m = this.match()!;
    return m.innings[(m.currentInningsNumber || 1) - 1] || m.innings[0];
  }

  get strikerCard(): BattingScorecardItem | null {
    const m = this.match();
    if (!m) return null;
    const inn = this.currentInnings;
    if (m.currentStrikerId) {
      const found = inn.battingScores.find((b) => b.playerId === m.currentStrikerId);
      if (found) return found;
    }
    return inn.battingScores.find((b) => b.isStriker && !b.isOut) || inn.battingScores.find((b) => !b.isOut) || null;
  }

  get nonStrikerCard(): BattingScorecardItem | null {
    const m = this.match();
    if (!m) return null;
    const inn = this.currentInnings;
    const strikerId = this.strikerCard?.playerId;
    if (m.currentNonStrikerId && m.currentNonStrikerId !== strikerId) {
      const found = inn.battingScores.find((b) => b.playerId === m.currentNonStrikerId);
      if (found) return found;
    }
    return inn.battingScores.find((b) => !b.isOut && b.playerId !== strikerId) || null;
  }

  get bowlerCard(): BowlingScorecardItem | null {
    const m = this.match();
    if (!m) return null;
    const inn = this.currentInnings;
    if (m.currentBowlerId) {
      const found = inn.bowlingScores.find((b) => b.playerId === m.currentBowlerId);
      if (found) return found;
    }
    return inn.bowlingScores.find((b) => b.isCurrentlyBowling) || inn.bowlingScores[inn.bowlingScores.length - 1] || null;
  }

  get targetRuns(): number {
    const m = this.match();
    if (!m) return 0;
    return m.innings[1]?.target || (m.innings[0]?.totalRuns || 0) + 1;
  }

  get chasingTeamName(): string {
    const m = this.match();
    if (!m) return '';
    return m.innings[1]?.battingTeamName || m.innings[0]?.bowlingTeamName || m.teamBName;
  }

  get runsNeeded(): number {
    const m = this.match();
    if (!m) return 0;
    return Math.max(0, this.targetRuns - (m.innings[1]?.totalRuns || 0));
  }

  get ballsRemaining(): number {
    const m = this.match();
    if (!m) return 0;
    const maxBalls = (m.totalOvers || 20) * 6;
    const bowled = m.status === 'Innings Break' ? 0 : (m.innings[1]?.legalBalls || 0);
    return Math.max(0, maxBalls - bowled);
  }

  get requiredRunRate(): number {
    const balls = this.ballsRemaining;
    if (balls <= 0) return 0;
    const runs = this.match()?.status === 'Innings Break' ? this.targetRuns : this.runsNeeded;
    return (runs / balls) * 6;
  }

  get currentOverNumber(): number {
    const m = this.match();
    if (!m) return 1;
    return Math.floor((this.currentInnings.legalBalls || 0) / 6) + 1;
  }

  get currentOverBalls(): string[] {
    const m = this.match();
    if (!m) return [];
    const inn = this.currentInnings;
    const legalInThisOver = (inn.legalBalls || 0) % 6;
    const events = inn.ballEvents || [];
    if (events.length === 0) return [];

    // Newest-first list: collect extras + exactly legalInThisOver legal balls
    const result: string[] = [];
    let legalCount = 0;
    for (const e of events) {
      const label = String(e.displayBall || '0');
      const isExtra =
        e.extraType === 'wide' ||
        e.extraType === 'no-ball' ||
        label.toLowerCase().includes('wd') ||
        label.toLowerCase().includes('nb');

      if (!isExtra) {
        if (legalCount >= legalInThisOver) break;
        legalCount++;
      } else if (legalInThisOver === 0 && legalCount > 0) {
        break;
      }
      result.push(label);
    }
    return result.reverse();
  }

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
    this.matchId = this.route.snapshot.paramMap.get('id');
    this.refreshMatch();

    // Check query param or sub-route
    const sub = this.route.snapshot.url[this.route.snapshot.url.length - 1]?.path;
    if (sub && ['scorecard', 'commentary', 'playing-xi'].includes(sub)) {
      this.activeTab.set(sub as any);
    }

    if (isPlatformBrowser(this.platformId) && this.matchId) {
      this.connectLiveUpdates(this.matchId);
      this.startPollingFallback(this.matchId);
    }
  }

  ngOnDestroy(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    if (this.tvTimer) {
      clearTimeout(this.tvTimer);
      this.tvTimer = null;
    }
    if (isPlatformBrowser(this.platformId) && this.matchId) {
      void this.liveScoreHub.leaveMatch(this.matchId);
    }
  }

  private triggerTvEvent(type: TvEvent['type'], title: string, subtitle?: string): void {
    if (this.tvTimer) {
      clearTimeout(this.tvTimer);
    }
    const duration = type === 'striker' || type === 'bowler' ? 2300 : 2000;
    this.tvKey += 1;
    // Reset briefly if same event fires twice in a row so CSS animation replays
    this.tvEvent.set(null);
    setTimeout(() => {
      this.tvEvent.set({ type, title, subtitle, key: this.tvKey });
      this.tvTimer = setTimeout(() => this.tvEvent.set(null), duration);
    }, 15);
  }

  private detectLiveTvEvent(prev: Match, next: Match, lastBallLabel?: string): void {
    const prevInn = prev.innings[(prev.currentInningsNumber || 1) - 1] || prev.innings[0];
    const nextInn = next.innings[(next.currentInningsNumber || 1) - 1] || next.innings[0];
    if (!prevInn || !nextInn) return;

    const runsDiff = (nextInn.totalRuns ?? 0) - (prevInn.totalRuns ?? 0);
    const wicketsDiff = (nextInn.wickets ?? 0) - (prevInn.wickets ?? 0);
    const ballsDiff = (nextInn.legalBalls ?? 0) - (prevInn.legalBalls ?? 0);
    const normLabel = (lastBallLabel || '').trim().toUpperCase();

    const strikerName =
      nextInn.battingScores.find((b) => b.playerId === next.currentStrikerId)?.playerName ||
      prevInn.battingScores.find((b) => b.playerId === prev.currentStrikerId)?.playerName ||
      '';
    const bowlerName =
      nextInn.bowlingScores.find((b) => b.playerId === next.currentBowlerId)?.playerName || '';

    if (wicketsDiff > 0 || (ballsDiff > 0 && normLabel === 'W')) {
      this.triggerTvEvent('wicket', 'OUT!', strikerName ? `${strikerName} departs` : 'Wicket falls!');
      return;
    }
    if (normLabel === '6' || (runsDiff === 6 && ballsDiff >= 1)) {
      this.triggerTvEvent('six', 'SIX!', strikerName ? `${strikerName} launches it!` : 'Huge maximum!');
      return;
    }
    if (normLabel === '4' || (runsDiff === 4 && ballsDiff >= 1)) {
      this.triggerTvEvent('four', 'FOUR!', strikerName ? `${strikerName} finds the gap!` : 'Brilliant boundary!');
      return;
    }
    if (next.currentBowlerId && prev.currentBowlerId && next.currentBowlerId !== prev.currentBowlerId) {
      this.triggerTvEvent('bowler', 'New Bowler', bowlerName || 'Bowler changed');
      return;
    }
    if (next.currentStrikerId && prev.currentStrikerId && next.currentStrikerId !== prev.currentStrikerId) {
      this.triggerTvEvent('striker', 'On Strike', strikerName || 'Batter on strike');
    }
  }

  private connectLiveUpdates(matchId: string): void {
    void this.liveScoreHub.joinMatch(matchId, (payload: ScoreUpdatedPayload) => {
      if (payload.matchId !== matchId) return;
      if (payload.scoreboard) {
        this.applyScoreboardUpdate(payload.scoreboard);
      }
      this.fetchScorecard(matchId);
    });
  }

  private startPollingFallback(matchId: string): void {
    this.pollTimer = setInterval(() => {
      const m = this.match();
      if (!m || m.status === 'Completed' || m.status === 'Abandoned') return;
      if (this.liveScoreHub.connectionState() === 'connected') return;
      this.fetchScorecard(matchId);
      this.matchService.getMatchById(matchId).subscribe({
        next: (updated) => {
          if (updated) {
            this.mergeMatchPreservingScorecard(updated);
          }
        },
        error: () => {},
      });
    }, 8000);
  }

  refreshMatch(): void {
    const id = this.matchId || this.route.snapshot.paramMap.get('id');
    if (!id) return;
    this.matchService.getMatchById(id).subscribe({
      next: (m) => {
        if (m) {
          this.match.set(m);
          if (isPlatformBrowser(this.platformId)) {
            this.fetchScorecard(id);
          }
        }
      },
      error: () => {},
    });
  }

  private fetchScorecard(matchId: string): void {
    this.http
      .get<BackendMatchScorecardDto>(API_ENDPOINTS.LIVE_SCORE.SCORECARD(matchId))
      .subscribe({
        next: (sc) => {
          if (sc) this.applyScorecardUpdate(sc);
        },
        error: () => {},
      });
  }

  private mergeMatchPreservingScorecard(updated: Match): void {
    const current = this.match();
    if (!current) {
      this.match.set(updated);
      return;
    }
    const mergedInnings: [Innings, Innings] = [
      {
        ...updated.innings[0],
        battingScores: updated.innings[0].battingScores.length ? updated.innings[0].battingScores : current.innings[0].battingScores,
        bowlingScores: updated.innings[0].bowlingScores.length ? updated.innings[0].bowlingScores : current.innings[0].bowlingScores,
        fallOfWickets: updated.innings[0].fallOfWickets.length ? updated.innings[0].fallOfWickets : current.innings[0].fallOfWickets,
      },
      {
        ...updated.innings[1],
        battingScores: updated.innings[1].battingScores.length ? updated.innings[1].battingScores : current.innings[1].battingScores,
        bowlingScores: updated.innings[1].bowlingScores.length ? updated.innings[1].bowlingScores : current.innings[1].bowlingScores,
        fallOfWickets: updated.innings[1].fallOfWickets.length ? updated.innings[1].fallOfWickets : current.innings[1].fallOfWickets,
      },
    ];
    this.match.set({ ...updated, innings: mergedInnings });
  }

  private parseLegalBalls(oversVal: number): number {
    const ov = Number(oversVal) || 0;
    const completed = Math.floor(ov);
    const balls = Math.round((ov - completed) * 10);
    return completed * 6 + balls;
  }

  private mapMatchStatus(raw?: string | null, fallback?: MatchStatus): MatchStatus {
    const s = (raw || '').toLowerCase();
    if (s.includes('complete') || s.includes('finish')) return 'Completed';
    if (s.includes('break')) return 'Innings Break';
    if (s.includes('live') || s.includes('progress')) return 'Live';
    if (s.includes('abandon') || s.includes('cancel')) return 'Abandoned';
    if (s.includes('upcoming') || s.includes('sched')) return 'Upcoming';
    return fallback || 'Upcoming';
  }

  private applyScoreboardUpdate(sb: BackendScoreboardDto): void {
    const current = this.match();
    if (!current) return;

    const inningsCopy: [Innings, Innings] = [{ ...current.innings[0] }, { ...current.innings[1] }];
    const activeIdx: 0 | 1 = sb.innings?.some((i) => i.inningsNumber === 2 && ((i.totalRuns ?? 0) > 0 || (i.totalOvers ?? 0) > 0)) ? 1 : 0;

    if (Array.isArray(sb.innings)) {
      for (const sbi of sb.innings) {
        const idx = (sbi.inningsNumber === 2 ? 1 : 0) as 0 | 1;
        inningsCopy[idx] = {
          ...inningsCopy[idx],
          battingTeamId: sbi.battingTeamId || inningsCopy[idx].battingTeamId,
          battingTeamName: sbi.battingTeamName || inningsCopy[idx].battingTeamName,
          bowlingTeamId: sbi.bowlingTeamId || inningsCopy[idx].bowlingTeamId,
          bowlingTeamName: sbi.bowlingTeamName || inningsCopy[idx].bowlingTeamName,
          totalRuns: sbi.totalRuns ?? inningsCopy[idx].totalRuns,
          wickets: sbi.totalWickets ?? inningsCopy[idx].wickets,
          overs: sbi.totalOvers ?? inningsCopy[idx].overs,
          legalBalls: this.parseLegalBalls(sbi.totalOvers ?? inningsCopy[idx].overs),
          isCompleted: sbi.isCompleted ?? inningsCopy[idx].isCompleted,
        };
      }
    } else {
      inningsCopy[activeIdx] = {
        ...inningsCopy[activeIdx],
        totalRuns: sb.totalRuns ?? inningsCopy[activeIdx].totalRuns,
        wickets: sb.totalWickets ?? inningsCopy[activeIdx].wickets,
        overs: sb.currentOvers ?? inningsCopy[activeIdx].overs,
        legalBalls: this.parseLegalBalls(sb.currentOvers ?? inningsCopy[activeIdx].overs),
      };
    }

    // Upsert live striker, nonStriker & currentBowler immediately so player changes show live even at 0 (0)
    const activeInn = inningsCopy[activeIdx];
    const battingList = (activeInn.battingScores || []).map((b) => ({ ...b, isStriker: false }));
    const upsertLiveBatter = (p: BackendScoreboardDto['striker'], isStriker: boolean) => {
      if (!p?.playerId) return;
      const existingIdx = battingList.findIndex((b) => b.playerId === p.playerId);
      const patch = {
        playerId: p.playerId,
        playerName: p.playerName || (existingIdx >= 0 ? battingList[existingIdx].playerName : 'Batter'),
        runs: p.runsScored ?? 0,
        balls: p.ballsFaced ?? 0,
        fours: p.fours ?? 0,
        sixes: p.sixes ?? 0,
        strikeRate: p.strikeRate ?? 0,
        isOut: !!p.isOut,
        isCurrentlyBatting: !p.isOut,
        isStriker,
        dismissal: p.dismissalType || (existingIdx >= 0 ? battingList[existingIdx].dismissal : 'not out'),
      };
      if (existingIdx >= 0) {
        battingList[existingIdx] = { ...battingList[existingIdx], ...patch };
      } else {
        battingList.push({ ...patch, order: battingList.length + 1 });
      }
    };
    upsertLiveBatter(sb.striker, true);
    upsertLiveBatter(sb.nonStriker, false);
    activeInn.battingScores = battingList;

    if (sb.currentBowler?.playerId) {
      const bo = sb.currentBowler;
      const bowlingList = (activeInn.bowlingScores || []).map((b) => ({ ...b, isCurrentlyBowling: false }));
      const bIdx = bowlingList.findIndex((b) => b.playerId === bo.playerId);
      const bPatch = {
        playerId: bo.playerId,
        playerName: bo.playerName || (bIdx >= 0 ? bowlingList[bIdx].playerName : 'Bowler'),
        overs: bo.oversBowled ?? 0,
        balls: bo.legalBallsBowled ?? this.parseLegalBalls(bo.oversBowled ?? 0),
        maidens: bo.maidenOvers ?? 0,
        runs: bo.runsConceded ?? 0,
        wickets: bo.wicketsTaken ?? 0,
        economy: bo.economyRate ?? 0,
        wides: bo.wides ?? 0,
        noBalls: bo.noBalls ?? 0,
        dots: bIdx >= 0 ? bowlingList[bIdx].dots : 0,
        isCurrentlyBowling: true,
      };
      if (bIdx >= 0) {
        bowlingList[bIdx] = { ...bowlingList[bIdx], ...bPatch };
      } else {
        bowlingList.push(bPatch);
      }
      activeInn.bowlingScores = bowlingList;
    }

    // Update recent ball commentary entries immediately
    if (Array.isArray(sb.recentBalls) && sb.recentBalls.length > 0) {
      const inn = inningsCopy[activeIdx];
      const currentOverNum = Math.floor(inn.legalBalls / 6);
      inn.ballEvents = sb.recentBalls.slice(-12).map((label, idx) => ({
        id: `sb_${current.id}_${idx}`,
        matchId: current.id,
        inningsNumber: (activeIdx + 1) as 1 | 2,
        overNumber: currentOverNum,
        ballInOver: idx + 1,
        strikerId: sb.striker?.playerId || '',
        strikerName: sb.striker?.playerName || '',
        nonStrikerId: sb.nonStriker?.playerId || '',
        nonStrikerName: sb.nonStriker?.playerName || '',
        bowlerId: sb.currentBowler?.playerId || '',
        bowlerName: sb.currentBowler?.playerName || '',
        runsBat: Number(label) || 0,
        runsExtra: 0,
        extraType: 'none' as const,
        isLegalBall: !String(label).toLowerCase().includes('w') && !String(label).toLowerCase().includes('nb'),
        isBoundaryFour: label === '4',
        isBoundarySix: label === '6',
        isWicket: String(label).toUpperCase() === 'W',
        commentary: sb.latestCommentary?.[idx] || `${label}`,
        displayBall: String(label),
        timestamp: new Date().toISOString(),
      })).reverse();
    }

    const updatedMatch: Match = {
      ...current,
      status: this.mapMatchStatus(sb.matchStatus, current.status),
      currentInningsNumber: (activeIdx + 1) as 1 | 2,
      currentStrikerId: sb.striker?.playerId || current.currentStrikerId,
      currentNonStrikerId: sb.nonStriker?.playerId || current.currentNonStrikerId,
      currentBowlerId: sb.currentBowler?.playerId || current.currentBowlerId,
      result: sb.resultSummary ? { ...current.result, summary: sb.resultSummary } : current.result,
      innings: inningsCopy,
    };
    const lastBallLabel = Array.isArray(sb.recentBalls) && sb.recentBalls.length > 0
      ? sb.recentBalls[sb.recentBalls.length - 1]
      : undefined;
    this.detectLiveTvEvent(current, updatedMatch, lastBallLabel);
    this.match.set(updatedMatch);
  }

  private applyScorecardUpdate(sc: BackendMatchScorecardDto): void {
    const current = this.match();
    if (!current) return;

    const inningsCopy: [Innings, Innings] = [{ ...current.innings[0] }, { ...current.innings[1] }];
    let activeInnNum: 1 | 2 = current.currentInningsNumber;

    for (const sci of sc.inningsScorecards || []) {
      const idx = (sci.inningsNumber === 2 ? 1 : 0) as 0 | 1;
      if (sci.inningsNumber === 2) activeInnNum = 2;

      const battingScores: BattingScorecardItem[] = (sci.battingCard || []).map((b, i) => ({
        playerId: b.playerId,
        playerName: b.playerName,
        runs: b.runs || 0,
        balls: b.balls || 0,
        fours: b.fours || 0,
        sixes: b.sixes || 0,
        strikeRate: b.strikeRate || 0,
        isOut: !!b.isOut,
        isCurrentlyBatting: !b.isOut && (b.playerId === current.currentStrikerId || b.playerId === current.currentNonStrikerId),
        isStriker: b.playerId === current.currentStrikerId,
        dismissal: b.dismissalText || (b.isOut ? 'out' : 'not out'),
        order: i + 1,
      }));

      // Preserve live striker / non-striker (e.g. 0 (0) before first ball faced) if omitted by /scorecard
      for (const activeId of [current.currentStrikerId, current.currentNonStrikerId]) {
        if (activeId && !battingScores.some((b) => b.playerId === activeId)) {
          const prevEntry = current.innings[idx]?.battingScores?.find((b) => b.playerId === activeId);
          if (prevEntry) {
            battingScores.push({
              ...prevEntry,
              isCurrentlyBatting: !prevEntry.isOut,
              isStriker: activeId === current.currentStrikerId,
              order: battingScores.length + 1,
            });
          }
        }
      }

      const bowlingScores: BowlingScorecardItem[] = (sci.bowlingCard || []).map((bw) => ({
        playerId: bw.playerId,
        playerName: bw.playerName,
        overs: bw.overs || 0,
        balls: this.parseLegalBalls(bw.overs || 0),
        maidens: bw.maidens || 0,
        runs: bw.runs || 0,
        wickets: bw.wickets || 0,
        economy: bw.economy || 0,
        wides: bw.wides || 0,
        noBalls: bw.noBalls || 0,
        dots: 0,
        isCurrentlyBowling: bw.playerId === current.currentBowlerId,
      }));

      // Preserve live bowler if omitted by /scorecard before first delivery
      if (current.currentBowlerId && !bowlingScores.some((b) => b.playerId === current.currentBowlerId)) {
        const prevBowler = current.innings[idx]?.bowlingScores?.find((b) => b.playerId === current.currentBowlerId);
        if (prevBowler) {
          bowlingScores.push({ ...prevBowler, isCurrentlyBowling: true });
        }
      }

      const fallOfWickets: FallOfWicket[] = (sci.fallOfWickets || []).map((fow, i) => ({
        wicketNumber: fow.wicketNumber ?? i + 1,
        runs: fow.runs ?? fow.score ?? 0,
        overs: String(fow.overs ?? '0.0'),
        playerOutName: fow.playerOutName || fow.playerName || 'Batter',
        playerId: fow.playerId || '',
      }));

      inningsCopy[idx] = {
        ...inningsCopy[idx],
        battingTeamId: sci.battingTeamId || inningsCopy[idx].battingTeamId,
        battingTeamName: sci.battingTeamName || inningsCopy[idx].battingTeamName,
        bowlingTeamId: sci.bowlingTeamId || inningsCopy[idx].bowlingTeamId,
        bowlingTeamName: sci.bowlingTeamName || inningsCopy[idx].bowlingTeamName,
        totalRuns: sci.totalRuns ?? inningsCopy[idx].totalRuns,
        wickets: sci.totalWickets ?? inningsCopy[idx].wickets,
        overs: sci.totalOvers ?? inningsCopy[idx].overs,
        legalBalls: this.parseLegalBalls(sci.totalOvers ?? inningsCopy[idx].overs),
        isCompleted: sci.isCompleted ?? inningsCopy[idx].isCompleted,
        extras: {
          wides: sci.wides || 0,
          noBalls: sci.noBalls || 0,
          byes: sci.byes || 0,
          legByes: sci.legByes || 0,
          penalty: 0,
          total: sci.extras || 0,
        },
        battingScores,
        bowlingScores,
        fallOfWickets,
      };
    }

    this.match.set({
      ...current,
      status: this.mapMatchStatus(sc.matchStatus, current.status),
      currentInningsNumber: activeInnNum,
      result: sc.resultSummary ? { ...current.result, summary: sc.resultSummary } : current.result,
      innings: inningsCopy,
    });
  }
}

