import { Component, Input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Innings } from '../../../core/models/scoring.model';
import { IconComponent } from '../icon/icon.component';

@Component({
  selector: 'app-scorecard-table',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="space-y-6">
      <!-- Innings Tab Toggle -->
      <div class="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          (click)="selectedInningsNum.set(1)"
          class="px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all"
          [ngClass]="{
            'bg-green-600 text-white shadow-xs': selectedInningsNum() === 1,
            'bg-slate-100 text-slate-600 hover:bg-slate-200': selectedInningsNum() !== 1
          }"
        >
          {{ innings1.battingTeamName }} (1st Inn)
        </button>
        <button
          *ngIf="innings2"
          (click)="selectedInningsNum.set(2)"
          class="px-4 py-2 rounded-xl text-xs sm:text-sm font-extrabold transition-all"
          [ngClass]="{
            'bg-green-600 text-white shadow-xs': selectedInningsNum() === 2,
            'bg-slate-100 text-slate-600 hover:bg-slate-200': selectedInningsNum() !== 2
          }"
        >
          {{ innings2.battingTeamName }} (2nd Inn)
        </button>
      </div>

      <!-- Active Innings Scorecard Container -->
      <div class="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
        <!-- Batting Section -->
        <div class="p-5 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
          <div>
            <h4 class="font-extrabold text-base text-slate-900 tracking-tight">Batting Scorecard</h4>
            <span class="text-xs text-slate-500 font-semibold">{{ currentInnings.battingTeamName }}</span>
          </div>
          <div class="text-right">
            <span class="text-2xl font-black text-slate-900 tracking-tight">
              {{ currentInnings.totalRuns }}/{{ currentInnings.wickets }}
            </span>
            <span class="text-xs text-slate-500 block">({{ currentInnings.overs }} ov)</span>
          </div>
        </div>

        <!-- Batting Table (Responsive) -->
        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs sm:text-sm">
            <thead class="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[11px]">
              <tr>
                <th class="py-3 px-4 sm:px-6">Batter</th>
                <th class="py-3 px-4">Dismissal</th>
                <th class="py-3 px-3 text-right">R</th>
                <th class="py-3 px-3 text-right">B</th>
                <th class="py-3 px-3 text-right">4s</th>
                <th class="py-3 px-3 text-right">6s</th>
                <th class="py-3 px-4 sm:px-6 text-right">SR</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr *ngFor="let b of currentInnings.battingScores" class="hover:bg-slate-50/60 transition-colors">
                <td class="py-3.5 px-4 sm:px-6 font-extrabold text-slate-900 whitespace-nowrap">
                  <span class="flex items-center gap-1.5">
                    {{ b.playerName }}
                    <span *ngIf="b.isStriker" class="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                    <span *ngIf="b.isCaptain" class="text-[10px] text-amber-600 font-bold">(c)</span>
                    <span *ngIf="b.isWicketKeeper" class="text-[10px] text-purple-600 font-bold">(wk)</span>
                  </span>
                </td>
                <td class="py-3.5 px-4 text-xs font-medium text-slate-500 whitespace-nowrap">
                  {{ b.dismissal || (b.isOut ? 'out' : 'not out') }}
                </td>
                <td class="py-3.5 px-3 text-right font-black text-slate-900">{{ b.runs }}</td>
                <td class="py-3.5 px-3 text-right text-slate-500">{{ b.balls }}</td>
                <td class="py-3.5 px-3 text-right text-slate-500">{{ b.fours }}</td>
                <td class="py-3.5 px-3 text-right text-slate-500">{{ b.sixes }}</td>
                <td class="py-3.5 px-4 sm:px-6 text-right font-bold text-slate-800">{{ b.strikeRate }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Extras & Total Strip -->
        <div class="px-4 sm:px-6 py-3 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-2">
          <div class="text-slate-600">
            <span class="font-bold text-slate-800">Extras:</span>
            <span class="ml-1 font-semibold text-slate-900">{{ currentInnings.extras.total }}</span>
            <span class="text-slate-400 ml-1">
              (b {{ currentInnings.extras.byes }}, lb {{ currentInnings.extras.legByes }}, w {{ currentInnings.extras.wides }}, nb {{ currentInnings.extras.noBalls }})
            </span>
          </div>
          <div class="text-slate-700 font-semibold">
            Run Rate: <strong class="text-slate-900">{{ runRate }}</strong>
          </div>
        </div>

        <!-- Fall of Wickets -->
        <div class="px-4 sm:px-6 py-3.5 border-t border-slate-200 text-xs" *ngIf="currentInnings.fallOfWickets.length > 0">
          <span class="font-bold text-slate-800 block mb-1">Fall of Wickets:</span>
          <div class="flex items-center gap-2 flex-wrap text-slate-600">
            <span *ngFor="let fow of currentInnings.fallOfWickets; let i = index" class="inline-flex items-center gap-1 bg-slate-100 px-2 py-1 rounded-lg">
              <strong class="text-slate-900">{{ fow.runs }}-{{ fow.wicketNumber }}</strong>
              <span class="text-slate-500">({{ fow.playerOutName }}, {{ fow.overs }} ov)</span>
            </span>
          </div>
        </div>

        <!-- Bowling Section -->
        <div class="p-5 border-t border-slate-200 bg-slate-50/50">
          <h4 class="font-extrabold text-base text-slate-900 tracking-tight">Bowling Figures</h4>
          <span class="text-xs text-slate-500 font-semibold">{{ currentInnings.bowlingTeamName }}</span>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-xs sm:text-sm">
            <thead class="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase tracking-wider text-[11px]">
              <tr>
                <th class="py-3 px-4 sm:px-6">Bowler</th>
                <th class="py-3 px-3 text-right">O</th>
                <th class="py-3 px-3 text-right">M</th>
                <th class="py-3 px-3 text-right">R</th>
                <th class="py-3 px-3 text-right">W</th>
                <th class="py-3 px-3 text-right">Econ</th>
                <th class="py-3 px-3 text-right">Wd</th>
                <th class="py-3 px-4 sm:px-6 text-right">Nb</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr *ngFor="let bo of currentInnings.bowlingScores" class="hover:bg-slate-50/60 transition-colors">
                <td class="py-3.5 px-4 sm:px-6 font-extrabold text-slate-900 whitespace-nowrap">
                  <span class="flex items-center gap-1.5">
                    {{ bo.playerName }}
                    <span *ngIf="bo.isCurrentlyBowling" class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                  </span>
                </td>
                <td class="py-3.5 px-3 text-right text-slate-700 font-semibold">{{ bo.overs }}</td>
                <td class="py-3.5 px-3 text-right text-slate-500">{{ bo.maidens }}</td>
                <td class="py-3.5 px-3 text-right font-bold text-slate-900">{{ bo.runs }}</td>
                <td class="py-3.5 px-3 text-right font-black text-green-700">{{ bo.wickets }}</td>
                <td class="py-3.5 px-3 text-right font-bold text-slate-800">{{ bo.economy }}</td>
                <td class="py-3.5 px-3 text-right text-slate-400">{{ bo.wides }}</td>
                <td class="py-3.5 px-4 sm:px-6 text-right text-slate-400">{{ bo.noBalls }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `
})
export class ScorecardTableComponent {
  @Input({ required: true }) innings1!: Innings;
  @Input() innings2?: Innings;

  readonly selectedInningsNum = signal<1 | 2>(1);

  get currentInnings(): Innings {
    if (this.selectedInningsNum() === 2 && this.innings2) {
      return this.innings2;
    }
    return this.innings1;
  }

  get runRate(): string {
    const inn = this.currentInnings;
    if (!inn || inn.legalBalls === 0) return '0.00';
    return ((inn.totalRuns / inn.legalBalls) * 6).toFixed(2);
  }
}
