import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Match } from '../../../core/models/match.model';
import { getAvatarDataUrl, applyAvatarFallback } from '../../utils/avatar.util';

@Component({
  selector: 'app-live-scoreboard',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="bg-slate-950 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white rounded-2xl p-3 sm:p-4 border border-slate-800 shadow-lg relative overflow-hidden">
      <!-- Compact Header: Status + Teams + Innings -->
      <div class="flex items-center justify-between gap-2 pb-2 border-b border-slate-800/80 text-xs">
        <div class="flex items-center gap-2 min-w-0">
          <span *ngIf="match.status === 'Live'" class="w-2 h-2 rounded-full bg-red-500 animate-ping shrink-0"></span>
          <span *ngIf="match.status === 'Completed'" class="w-2 h-2 rounded-full bg-green-400 shrink-0"></span>
          <span *ngIf="match.status === 'Innings Break'" class="w-2 h-2 rounded-full bg-amber-400 shrink-0"></span>
          <span
            class="font-black uppercase tracking-wider text-[10px] shrink-0"
            [ngClass]="{
              'text-red-400': match.status === 'Live',
              'text-green-400': match.status === 'Completed',
              'text-amber-400': match.status === 'Innings Break',
              'text-blue-400': match.status === 'Upcoming',
              'text-slate-300': match.status === 'Abandoned'
            }"
          >{{ match.status }}</span>
          <span class="text-slate-600">&bull;</span>
          <div class="flex items-center gap-1.5 min-w-0">
            <img
              [src]="match.teamALogoUrl || avatar(match.teamAShortName || match.teamAName)"
              (error)="onImgError($event, match.teamAShortName || match.teamAName)"
              [alt]="match.teamAName"
              class="w-6 h-6 rounded-md object-cover ring-1 ring-slate-700 shrink-0"
            />
            <span class="font-extrabold text-white text-xs sm:text-sm truncate">{{ match.teamAName }}</span>
            <span class="text-[10px] font-bold text-slate-500 shrink-0">vs</span>
            <img
              [src]="match.teamBLogoUrl || avatar(match.teamBShortName || match.teamBName)"
              (error)="onImgError($event, match.teamBShortName || match.teamBName)"
              [alt]="match.teamBName"
              class="w-6 h-6 rounded-md object-cover ring-1 ring-slate-700 shrink-0"
            />
            <span class="font-extrabold text-white text-xs sm:text-sm truncate">{{ match.teamBName }}</span>
          </div>
        </div>
        <span class="font-bold px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700/60 text-[10px] uppercase shrink-0">
          {{ match.status === 'Completed' ? 'Final' : (match.status === 'Abandoned' ? 'No Result' : 'Inn ' + match.currentInningsNumber) }}
        </span>
      </div>

      <!-- Compact Main Score Row -->
      <div class="py-2.5 flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-baseline gap-2.5">
          <span class="text-xs font-bold text-green-400 uppercase tracking-wider">
            {{ currentInnings.battingTeamName }}
          </span>
          <h1 class="text-3xl sm:text-4xl font-black tracking-tight text-white">
            {{ currentInnings.totalRuns }}<span class="text-green-500">/{{ currentInnings.wickets }}</span>
          </h1>
          <span class="text-sm sm:text-base font-bold text-slate-400">
            ({{ currentInnings.overs }}/{{ match.totalOvers }})
          </span>
        </div>

        <div class="flex flex-wrap items-center gap-3 text-[11px] sm:text-xs font-semibold text-slate-300">
          <span>CRR: <strong class="text-white">{{ currentRunRate }}</strong></span>
          <span *ngIf="match.currentInningsNumber === 2">RRR: <strong class="text-amber-400">{{ requiredRunRate }}</strong></span>
          <span *ngIf="match.currentInningsNumber === 2">Target: <strong class="text-white">{{ currentInnings.target }}</strong></span>
          <span class="font-extrabold text-green-400">{{ matchEquation }}</span>
        </div>
      </div>

      <!-- Compact Current Batters & Bowler Row -->
      <div class="pt-2.5 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
        <!-- Striker Batter -->
        <div class="px-3 py-2 rounded-xl bg-green-950/25 border border-green-500/40 flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <img src="/images/cricket-bat.png" alt="Batter" class="w-5 h-5 object-contain shrink-0" />
            <span class="font-extrabold text-white truncate">{{ strikerName }} *</span>
          </div>
          <span class="font-black text-white shrink-0">
            {{ strikerStats?.runs || 0 }}<span class="text-slate-400 font-semibold text-[11px]"> ({{ strikerStats?.balls || 0 }})</span>
          </span>
        </div>

        <!-- Non-Striker Batter -->
        <div class="px-3 py-2 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <img src="/images/cricket-bat.png" alt="Batter" class="w-5 h-5 object-contain opacity-70 shrink-0" />
            <span class="font-bold text-slate-200 truncate">{{ nonStrikerName }}</span>
          </div>
          <span class="font-black text-white shrink-0">
            {{ nonStrikerStats?.runs || 0 }}<span class="text-slate-400 font-semibold text-[11px]"> ({{ nonStrikerStats?.balls || 0 }})</span>
          </span>
        </div>

        <!-- Current Bowler -->
        <div class="px-3 py-2 rounded-xl bg-slate-900/60 border border-slate-800 flex items-center justify-between gap-2">
          <div class="flex items-center gap-2 min-w-0">
            <img src="/images/cricket-ball.png" alt="Bowler" class="w-4.5 h-4.5 object-contain shrink-0" />
            <span class="font-extrabold text-white truncate">{{ bowlerName }}</span>
          </div>
          <span class="font-black text-amber-400 shrink-0">
            {{ bowlerStats?.wickets || 0 }}-{{ bowlerStats?.runs || 0 }}<span class="text-slate-400 font-semibold text-[11px]"> ({{ bowlerStats?.overs || 0 }})</span>
          </span>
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

