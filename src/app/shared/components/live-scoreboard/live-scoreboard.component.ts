import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Match } from '../../../core/models/match.model';
import { IconComponent } from '../icon/icon.component';
import { getAvatarDataUrl, applyAvatarFallback } from '../../utils/avatar.util';

@Component({
  selector: 'app-live-scoreboard',
  standalone: true,
  imports: [CommonModule, IconComponent],
  template: `
    <div class="bg-slate-950 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white rounded-3xl p-4 sm:p-6 border border-slate-800 shadow-xl relative overflow-hidden">
      <!-- Background subtle pitch accents -->
      <div class="absolute -right-10 -bottom-10 w-64 h-64 bg-green-500/5 rounded-full blur-3xl pointer-events-none"></div>

      <!-- Header: Match Title & Innings Indicator -->
      <div class="flex items-center justify-between pb-3 border-b border-slate-800/80 text-xs text-slate-400">
        <div class="flex items-center gap-2 truncate">
          <span *ngIf="match.status === 'Live'" class="w-2 h-2 rounded-full bg-red-500 animate-ping shrink-0"></span>
          <span *ngIf="match.status === 'Completed'" class="w-2 h-2 rounded-full bg-green-400 shrink-0"></span>
          <span *ngIf="match.status === 'Innings Break'" class="w-2 h-2 rounded-full bg-amber-400 shrink-0"></span>
          <span
            class="font-bold uppercase tracking-wider text-[11px]"
            [ngClass]="{
              'text-red-400': match.status === 'Live',
              'text-green-400': match.status === 'Completed',
              'text-amber-400': match.status === 'Innings Break',
              'text-blue-400': match.status === 'Upcoming',
              'text-slate-300': match.status === 'Abandoned'
            }"
          >{{ match.status }}</span>
          <span class="text-slate-500">&bull;</span>
          <span class="truncate">{{ match.title }}</span>
        </div>
        <span class="font-bold px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700/60 text-[10px] uppercase shrink-0">
          {{ match.status === 'Completed' ? 'Final' : (match.status === 'Abandoned' ? 'No Result' : 'Innings ' + match.currentInningsNumber) }}
        </span>
      </div>

      <!-- Teams Header: Avatars + Full Team Names -->
      <div class="py-3 border-b border-slate-800/80 flex items-center justify-between gap-3">
        <div class="flex items-center gap-2.5 min-w-0 flex-1">
          <img
            [src]="match.teamALogoUrl || avatar(match.teamAShortName || match.teamAName)"
            (error)="onImgError($event, match.teamAShortName || match.teamAName)"
            [alt]="match.teamAName"
            class="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover ring-2 ring-slate-700 shrink-0"
          />
          <div class="min-w-0">
            <p class="text-sm sm:text-base font-black text-white truncate">{{ match.teamAName }}</p>
            <p class="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400">
              {{ match.teamAShortName }}
              <span *ngIf="match.status === 'Live' && currentInnings.battingTeamId === match.teamAId" class="ml-1 text-green-400">&bull; Batting</span>
              <span *ngIf="match.status === 'Live' && currentInnings.bowlingTeamId === match.teamAId" class="ml-1 text-amber-400">&bull; Bowling</span>
            </p>
          </div>
        </div>

        <span class="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-[10px] font-black text-slate-300 uppercase shrink-0">
          VS
        </span>

        <div class="flex items-center justify-end gap-2.5 min-w-0 flex-1 text-right">
          <div class="min-w-0">
            <p class="text-sm sm:text-base font-black text-white truncate">{{ match.teamBName }}</p>
            <p class="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <span *ngIf="match.status === 'Live' && currentInnings.battingTeamId === match.teamBId" class="mr-1 text-green-400">Batting &bull;</span>
              <span *ngIf="match.status === 'Live' && currentInnings.bowlingTeamId === match.teamBId" class="mr-1 text-amber-400">Bowling &bull;</span>
              {{ match.teamBShortName }}
            </p>
          </div>
          <img
            [src]="match.teamBLogoUrl || avatar(match.teamBShortName || match.teamBName)"
            (error)="onImgError($event, match.teamBShortName || match.teamBName)"
            [alt]="match.teamBName"
            class="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover ring-2 ring-slate-700 shrink-0"
          />
        </div>
      </div>

      <!-- Main Scoreboard Hero Section -->
      <div class="py-4 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
        <!-- Batting Team Score -->
        <div class="space-y-1">
          <div class="flex items-center gap-2.5">
            <span class="text-xs font-bold text-green-400 uppercase tracking-wider">
              {{ currentInnings.battingTeamName }}
            </span>
            <span *ngIf="match.status === 'Live'" class="text-[10px] px-1.5 py-0.2 rounded bg-green-500/20 text-green-300 font-bold">Batting</span>
            <span *ngIf="match.status === 'Completed'" class="text-[10px] px-1.5 py-0.2 rounded bg-slate-700 text-slate-200 font-bold">Final</span>
          </div>

          <div class="flex items-baseline gap-3">
            <h1 class="text-4xl sm:text-5xl font-black tracking-tight text-white">
              {{ currentInnings.totalRuns }}<span class="text-green-500">/{{ currentInnings.wickets }}</span>
            </h1>
            <span class="text-lg sm:text-xl font-bold text-slate-400">
              ({{ currentInnings.overs }}/{{ match.totalOvers }} ov)
            </span>
          </div>

          <div class="flex items-center gap-4 text-xs font-semibold text-slate-300 pt-1">
            <span>CRR: <strong class="text-white">{{ currentRunRate }}</strong></span>
            <span *ngIf="match.currentInningsNumber === 2">RRR: <strong class="text-amber-400">{{ requiredRunRate }}</strong></span>
            <span *ngIf="match.currentInningsNumber === 2">Target: <strong class="text-white">{{ currentInnings.target }}</strong></span>
          </div>
        </div>

        <!-- Target / Equation Banner -->
        <div class="bg-slate-900/90 border border-slate-800 rounded-2xl p-3 sm:p-4 text-center md:text-right flex flex-col justify-center">
          <p class="text-xs text-slate-400 font-medium">Match Equation</p>
          <p class="text-sm sm:text-base font-extrabold text-green-400 tracking-tight mt-0.5">
            {{ matchEquation }}
          </p>
          <div class="mt-2 flex items-center justify-center md:justify-end gap-1.5 overflow-x-auto py-1">
            <span class="text-[10px] text-slate-400 font-semibold mr-1">This Over:</span>
            <span
              *ngFor="let b of currentOverBalls"
              class="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 border"
              [ngClass]="getBallClass(b.displayBall)"
            >
              {{ b.displayBall }}
            </span>
            <span *ngIf="currentOverBalls.length === 0" class="text-xs text-slate-500">Over starting...</span>
          </div>
        </div>
      </div>

      <!-- Current Batters & Bowler Mini Grid -->
      <div class="pt-4 border-t border-slate-800/80 grid grid-cols-1 lg:grid-cols-3 gap-3 text-xs">
        <!-- Striker Batter -->
        <div
          class="p-3 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between"
          [ngClass]="{ 'ring-1 ring-green-500/60 bg-green-950/20': true }"
        >
          <div class="min-w-0 pr-2">
            <div class="flex items-center gap-1.5">
              <span class="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
              <span class="font-extrabold text-white truncate text-sm">{{ strikerName }} *</span>
            </div>
            <span class="text-[11px] text-slate-400">Striker</span>
          </div>
          <div class="text-right shrink-0">
            <span class="text-sm font-black text-white">{{ strikerStats?.runs || 0 }}</span>
            <span class="text-slate-400 text-[11px]"> ({{ strikerStats?.balls || 0 }}b)</span>
            <p class="text-[10px] text-slate-400">SR: {{ strikerStats?.strikeRate || 0 }} &bull; 4s: {{ strikerStats?.fours || 0 }} &bull; 6s: {{ strikerStats?.sixes || 0 }}</p>
          </div>
        </div>

        <!-- Non-Striker Batter -->
        <div class="p-3 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
          <div class="min-w-0 pr-2">
            <div class="flex items-center gap-1.5">
              <span class="w-2 h-2 rounded-full bg-slate-500"></span>
              <span class="font-bold text-slate-200 truncate text-sm">{{ nonStrikerName }}</span>
            </div>
            <span class="text-[11px] text-slate-400">Non-Striker</span>
          </div>
          <div class="text-right shrink-0">
            <span class="text-sm font-black text-white">{{ nonStrikerStats?.runs || 0 }}</span>
            <span class="text-slate-400 text-[11px]"> ({{ nonStrikerStats?.balls || 0 }}b)</span>
            <p class="text-[10px] text-slate-400">SR: {{ nonStrikerStats?.strikeRate || 0 }} &bull; 4s: {{ nonStrikerStats?.fours || 0 }} &bull; 6s: {{ nonStrikerStats?.sixes || 0 }}</p>
          </div>
        </div>

        <!-- Current Bowler -->
        <div class="p-3 rounded-2xl bg-slate-900/60 border border-slate-800 flex items-center justify-between">
          <div class="min-w-0 pr-2">
            <div class="flex items-center gap-1.5">
              <app-icon name="cricketBall" [size]="14" class="text-amber-400"></app-icon>
              <span class="font-extrabold text-white truncate text-sm">{{ bowlerName }}</span>
            </div>
            <span class="text-[11px] text-slate-400">Bowling</span>
          </div>
          <div class="text-right shrink-0">
            <span class="text-sm font-black text-amber-400">{{ bowlerStats?.wickets || 0 }}-{{ bowlerStats?.runs || 0 }}</span>
            <span class="text-slate-400 text-[11px]"> ({{ bowlerStats?.overs || 0 }} ov)</span>
            <p class="text-[10px] text-slate-400">Econ: {{ bowlerStats?.economy || 0 }} &bull; M: {{ bowlerStats?.maidens || 0 }}</p>
          </div>
        </div>
      </div>
    </div>
  `
})
export class LiveScoreBoardComponent {
  @Input({ required: true }) match!: Match;
  readonly avatar = getAvatarDataUrl;
  readonly onImgError = applyAvatarFallback;

  get currentInnings() {
    return this.match.innings[this.match.currentInningsNumber - 1];
  }

  get currentRunRate(): string {
    const inn = this.currentInnings;
    if (!inn || inn.legalBalls === 0) return '0.00';
    return ((inn.totalRuns / inn.legalBalls) * 6).toFixed(2);
  }

  get requiredRunRate(): string {
    if (this.match.currentInningsNumber !== 2) return '0.00';
    const inn = this.currentInnings;
    const target = inn.target || (this.match.innings[0].totalRuns + 1);
    const runsNeeded = target - inn.totalRuns;
    const ballsRemaining = this.match.totalOvers * 6 - inn.legalBalls;
    if (runsNeeded <= 0) return '0.00';
    if (ballsRemaining <= 0) return 'N/A';
    return ((runsNeeded / ballsRemaining) * 6).toFixed(2);
  }

  get matchEquation(): string {
    if (this.match.status === 'Completed') {
      return this.match.result?.margin || this.match.result?.summary || 'Match Completed';
    }
    if (this.match.status === 'Abandoned') {
      return this.match.result?.summary || 'Match Abandoned / No Result';
    }
    if (this.match.status === 'Innings Break') {
      const target = this.match.innings[1]?.target || this.match.innings[0].totalRuns + 1;
      return `Innings Break • Target: ${target} runs`;
    }
    if (this.match.currentInningsNumber === 2) {
      const inn2 = this.currentInnings;
      const target = inn2.target || (this.match.innings[0].totalRuns + 1);
      const runsNeeded = target - inn2.totalRuns;
      const ballsRemaining = this.match.totalOvers * 6 - inn2.legalBalls;

      if (runsNeeded <= 0) return `${inn2.battingTeamName} has won the match!`;
      return `${inn2.battingTeamName} needs ${runsNeeded} runs in ${ballsRemaining} balls to win`;
    }
    return `1st Innings in progress • Projected: ${Math.round(parseFloat(this.currentRunRate) * this.match.totalOvers)}`;
  }

  get strikerStats() {
    return this.currentInnings.battingScores.find((b) => b.playerId === this.match.currentStrikerId);
  }

  get nonStrikerStats() {
    return this.currentInnings.battingScores.find((b) => b.playerId === this.match.currentNonStrikerId);
  }

  get bowlerStats() {
    return this.currentInnings.bowlingScores.find((b) => b.playerId === this.match.currentBowlerId);
  }

  get strikerName(): string {
    return this.strikerStats?.playerName || 'Striker';
  }

  get nonStrikerName(): string {
    return this.nonStrikerStats?.playerName || 'Non-Striker';
  }

  get bowlerName(): string {
    return this.bowlerStats?.playerName || 'Bowler';
  }

  get currentOverBalls() {
    const currentOverNum = Math.floor(this.currentInnings.legalBalls / 6);
    // Take recent balls in current over
    return this.currentInnings.ballEvents
      .filter((b) => b.inningsNumber === this.match.currentInningsNumber && b.overNumber === currentOverNum)
      .reverse();
  }

  getBallClass(display: string): string {
    if (display === 'W') return 'bg-red-600 text-white border-red-500';
    if (display === '6') return 'bg-purple-600 text-white border-purple-500';
    if (display === '4') return 'bg-blue-600 text-white border-blue-500';
    if (display.includes('Wd') || display.includes('Nb')) return 'bg-amber-600 text-white border-amber-500';
    if (display === '0') return 'bg-slate-800 text-slate-400 border-slate-700';
    return 'bg-green-600 text-white border-green-500';
  }
}

