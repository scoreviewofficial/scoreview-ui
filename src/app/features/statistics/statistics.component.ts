import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { TeamService } from '../../core/services/team.service';
import { PlayerService } from '../../core/services/player.service';
import { StatisticsService } from '../../core/services/statistics.service';
import { PlayerStatLeader } from '../../core/models/statistics.model';
import { Team } from '../../core/models/team.model';
import { Player } from '../../core/models/player.model';
import { IconComponent } from '../../shared/components/icon/icon.component';

@Component({
  selector: 'app-statistics',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="space-y-6 pb-12">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Cricket Analytics & Records</h1>
          <p class="text-xs sm:text-sm text-slate-500 font-medium">Comprehensive team win rates, batting averages and bowling figures</p>
        </div>
      </div>

      <!-- Tab selection -->
      <div class="flex items-center gap-2 border-b border-slate-200 pb-2 text-xs sm:text-sm font-extrabold">
        <button
          (click)="activeTab.set('batting')"
          class="px-4 py-2 rounded-xl transition-all"
          [ngClass]="activeTab() === 'batting' ? 'bg-green-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
        >
          Batting Records
        </button>
        <button
          (click)="activeTab.set('bowling')"
          class="px-4 py-2 rounded-xl transition-all"
          [ngClass]="activeTab() === 'bowling' ? 'bg-green-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
        >
          Bowling Records
        </button>
        <button
          (click)="activeTab.set('teams')"
          class="px-4 py-2 rounded-xl transition-all"
          [ngClass]="activeTab() === 'teams' ? 'bg-green-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
        >
          Team Standings & Form
        </button>
      </div>

      <!-- Tab: Batting Records -->
      <div *ngIf="activeTab() === 'batting'" class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Most Runs -->
        <div class="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-6 space-y-4">
          <h3 class="font-black text-base text-slate-900 flex items-center gap-2">
            <span class="w-3 h-3 rounded-full bg-amber-500"></span> Leading Run Scorers
          </h3>
          <div class="space-y-3">
            <div *ngFor="let p of topBatters()" class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-extrabold text-slate-900">{{ p.playerName }} ({{ p.teamName }})</span>
                <span class="font-black text-green-700">{{ p.metricValue }} runs</span>
              </div>
              <!-- Visual Bar -->
              <div class="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  class="h-full bg-gradient-to-r from-green-500 to-emerald-400 rounded-full"
                  [style.width.%]="(Number(p.metricValue) / maxRuns) * 100"
                ></div>
              </div>
              <span class="text-[10px] text-slate-400">Avg: {{ p.secondaryValue }}</span>
            </div>
          </div>
        </div>

        <!-- Highest Strike Rates (Min 300 runs) -->
        <div class="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-6 space-y-4">
          <h3 class="font-black text-base text-slate-900 flex items-center gap-2">
            <span class="w-3 h-3 rounded-full bg-purple-600"></span> Highest Strike Rates
          </h3>
          <div class="space-y-3">
            <div *ngFor="let p of topStrikeRates" class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-extrabold text-slate-900">{{ p.fullName }} ({{ p.teamName }})</span>
                <span class="font-black text-purple-700">{{ p.battingStats.strikeRate }} SR</span>
              </div>
              <div class="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  class="h-full bg-gradient-to-r from-purple-500 to-indigo-500 rounded-full"
                  [style.width.%]="(p.battingStats.strikeRate / 200) * 100"
                ></div>
              </div>
              <span class="text-[10px] text-slate-400">{{ p.battingStats.sixes }} sixes &bull; {{ p.battingStats.fours }} fours</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Tab: Bowling Records -->
      <div *ngIf="activeTab() === 'bowling'" class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <!-- Most Wickets -->
        <div class="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-6 space-y-4">
          <h3 class="font-black text-base text-slate-900 flex items-center gap-2">
            <span class="w-3 h-3 rounded-full bg-blue-600"></span> Most Wickets
          </h3>
          <div class="space-y-3">
            <div *ngFor="let p of topBowlers()" class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-extrabold text-slate-900">{{ p.playerName }} ({{ p.teamName }})</span>
                <span class="font-black text-blue-700">{{ p.metricValue }} wickets</span>
              </div>
              <div class="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  class="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full"
                  [style.width.%]="(Number(p.metricValue) / maxWickets) * 100"
                ></div>
              </div>
              <span class="text-[10px] text-slate-400">Economy: {{ p.secondaryValue }}</span>
            </div>
          </div>
        </div>

        <!-- Best Economy Rates -->
        <div class="bg-white rounded-3xl border border-slate-200/90 shadow-xs p-6 space-y-4">
          <h3 class="font-black text-base text-slate-900 flex items-center gap-2">
            <span class="w-3 h-3 rounded-full bg-emerald-600"></span> Most Economical Bowlers
          </h3>
          <div class="space-y-3">
            <div *ngFor="let p of bestEconomies" class="space-y-1">
              <div class="flex items-center justify-between text-xs">
                <span class="font-extrabold text-slate-900">{{ p.fullName }} ({{ p.teamName }})</span>
                <span class="font-black text-emerald-700">{{ p.bowlingStats.economy.toFixed(2) }} RPO</span>
              </div>
              <div class="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  class="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full"
                  [style.width.%]="(p.bowlingStats.economy / 12) * 100"
                ></div>
              </div>
              <span class="text-[10px] text-slate-400">Overs: {{ p.bowlingStats.overs }} &bull; BBI: {{ p.bowlingStats.bestBowling }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Tab: Teams -->
      <div *ngIf="activeTab() === 'teams'" class="space-y-6">
        <div class="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div class="p-5 border-b border-slate-100">
            <h3 class="font-extrabold text-base text-slate-900">Team Head-to-Head Win Rates</h3>
          </div>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs sm:text-sm">
              <thead class="bg-slate-50 border-b border-slate-200 text-slate-400 font-bold uppercase text-[10px]">
                <tr>
                  <th class="py-3 px-4">Team</th>
                  <th class="py-3 px-3 text-center">Matches</th>
                  <th class="py-3 px-3 text-center">Won</th>
                  <th class="py-3 px-3 text-center">Lost</th>
                  <th class="py-3 px-3 text-center">Ties</th>
                  <th class="py-3 px-4 text-right">Win %</th>
                  <th class="py-3 px-4 text-center">Win Rate Graph</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 font-medium">
                <tr *ngFor="let t of teams" class="hover:bg-slate-50/60 transition-colors">
                  <td class="py-3.5 px-4 font-black text-slate-900 whitespace-nowrap">{{ t.name }}</td>
                  <td class="py-3.5 px-3 text-center font-bold text-slate-700">{{ t.stats.matches }}</td>
                  <td class="py-3.5 px-3 text-center font-black text-green-600">{{ t.stats.wins }}</td>
                  <td class="py-3.5 px-3 text-center text-red-500">{{ t.stats.losses }}</td>
                  <td class="py-3.5 px-3 text-center text-slate-400">{{ t.stats.ties }}</td>
                  <td class="py-3.5 px-4 text-right font-black text-slate-900">{{ t.stats.winPercentage }}%</td>
                  <td class="py-3.5 px-4">
                    <div class="w-32 bg-slate-100 rounded-full h-2 overflow-hidden mx-auto">
                      <div class="h-full bg-green-600 rounded-full" [style.width.%]="t.stats.winPercentage"></div>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `
})
export class StatisticsComponent implements OnInit {
  protected readonly Number = Number;

  private readonly teamService = inject(TeamService);
  private readonly playerService = inject(PlayerService);
  private readonly statsService = inject(StatisticsService);

  readonly activeTab = signal<'batting' | 'bowling' | 'teams'>('batting');
  readonly topBatters = signal<PlayerStatLeader[]>([]);
  readonly topBowlers = signal<PlayerStatLeader[]>([]);

  get teams(): Team[] {
    return [...this.teamService.teams()].sort((a, b) => b.stats.winPercentage - a.stats.winPercentage);
  }

  get maxRuns(): number {
    return Math.max(...this.playerService.players().map((p) => p.battingStats.runs), 100);
  }

  get maxWickets(): number {
    return Math.max(...this.playerService.players().map((p) => p.bowlingStats.wickets), 10);
  }

  get topStrikeRates(): Player[] {
    return [...this.playerService.players()]
      .filter((p) => p.battingStats.runs > 200)
      .sort((a, b) => b.battingStats.strikeRate - a.battingStats.strikeRate)
      .slice(0, 5);
  }

  get bestEconomies(): Player[] {
    return [...this.playerService.players()]
      .filter((p) => p.bowlingStats.overs >= 4)
      .sort((a, b) => a.bowlingStats.economy - b.bowlingStats.economy)
      .slice(0, 5);
  }

  ngOnInit(): void {
    this.statsService.getTopBatters(5).subscribe((b) => this.topBatters.set(b));
    this.statsService.getTopBowlers(5).subscribe((b) => this.topBowlers.set(b));
  }
}
