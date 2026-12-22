import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { MatchService } from '../../../core/services/match.service';
import { ScoringService, RecordBallPayload } from '../../../core/services/scoring.service';
import { PlayerService } from '../../../core/services/player.service';
import { Match } from '../../../core/models/match.model';
import { Player } from '../../../core/models/player.model';
import { LiveScoreBoardComponent } from '../../../shared/components/live-scoreboard/live-scoreboard.component';
import { RunScoringButtonsComponent } from '../../../shared/components/run-scoring-buttons/run-scoring-buttons.component';
import { BallCommentaryComponent } from '../../../shared/components/ball-commentary/ball-commentary.component';
import { ScorecardTableComponent } from '../../../shared/components/scorecard-table/scorecard-table.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { ToastService } from '../../../shared/components/toast/toast-notification.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';

@Component({
  selector: 'app-match-live-scoring',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FormsModule,
    LiveScoreBoardComponent,
    RunScoringButtonsComponent,
    BallCommentaryComponent,
    ScorecardTableComponent,
    ModalComponent,
    IconComponent
  ],
  template: `
    <div class="space-y-6 pb-20 max-w-5xl mx-auto" *ngIf="match()">
      <!-- Top Action Bar & Quick Nav -->
      <div class="flex items-center justify-between bg-white px-4 py-3 rounded-2xl border border-slate-200/80 shadow-xs">
        <a [routerLink]="['/matches', match()!.id]" class="flex items-center gap-2 text-xs font-bold text-slate-600 hover:text-green-600">
          <app-icon name="arrow-left" [size]="16"></app-icon> Match Center
        </a>

        <!-- Innings & Status Badge -->
        <div class="flex items-center gap-2">
          <span
            class="px-2.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5"
            [ngClass]="{
              'bg-red-50 text-red-600 border border-red-200': match()!.status === 'Live',
              'bg-amber-50 text-amber-700 border border-amber-200': match()!.status === 'Innings Break',
              'bg-slate-100 text-slate-700': match()!.status === 'Completed',
              'bg-blue-50 text-blue-700 border border-blue-200': match()!.status === 'Upcoming'
            }"
          >
            <span *ngIf="match()!.status === 'Live'" class="w-2 h-2 rounded-full bg-red-600 animate-ping"></span>
            {{ match()!.status }}
          </span>

          <span class="text-xs font-bold text-slate-400">&bull;</span>
          <span class="text-xs font-bold text-slate-700">Innings {{ match()!.currentInningsNumber }}</span>
        </div>

        <div class="flex items-center gap-2">
          <!-- View Full Scorecard Quick Link -->
          <a
            [routerLink]="['/matches', match()!.id, 'scorecard']"
            class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition-colors"
          >
            <app-icon name="eye" [size]="14"></app-icon>
            <span class="hidden sm:inline">Scorecard</span>
          </a>
        </div>
      </div>

      <!-- Flagship CricHeroes-style Live Scoreboard Card -->
      <app-live-scoreboard [match]="match()!"></app-live-scoreboard>

      <!-- Active Scoring Pad (Live, or Upcoming once Start Match is opened) -->
      <div *ngIf="match()!.status === 'Live' || match()!.status === 'Upcoming'" class="space-y-4">
        <!-- Quick Toss / Match Setup bar before the first ball -->
        <div
          *ngIf="currentInnings.ballEvents.length === 0 && match()!.currentInningsNumber === 1"
          class="bg-blue-50 border border-blue-200 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
        >
          <div class="text-blue-900 font-semibold">
            <span *ngIf="match()!.toss; else noToss">
              Toss: <strong>{{ match()!.toss!.winnerName }}</strong> won and chose to <strong>{{ match()!.toss!.decision }}</strong>.
            </span>
            <ng-template #noToss>
              Toss not recorded yet. {{ match()!.innings[0].battingTeamName }} batting first.
            </ng-template>
          </div>
          <div class="flex items-center gap-2">
            <button
              (click)="openTossModal()"
              class="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-colors"
            >
              {{ match()!.toss ? 'Edit Toss' : 'Set Toss' }}
            </button>
            <button
              (click)="openOversModal()"
              class="px-3 py-1.5 rounded-xl bg-white border border-blue-200 hover:bg-blue-100 text-blue-800 font-bold text-xs transition-colors"
            >
              Overs: {{ match()!.totalOvers }}
            </button>
          </div>
        </div>

        <!-- Over Complete prompt -->
        <div
          *ngIf="isOverJustCompleted"
          class="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-2.5 flex items-center justify-between gap-2 text-xs text-amber-900 font-bold"
        >
          <span>Over {{ currentInnings.legalBalls / 6 }} complete! Switch bowler before the next ball.</span>
          <span class="text-[11px] font-semibold text-amber-700">Use "Change Bowler" below</span>
        </div>

        <!-- If batters or bowler not initialized, show initial selector -->
        <div
          *ngIf="!match()!.currentStrikerId || !match()!.currentNonStrikerId || !match()!.currentBowlerId"
          class="bg-amber-50 border border-amber-200 rounded-3xl p-6 text-center space-y-4"
        >
          <div class="w-12 h-12 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center mx-auto">
            <app-icon name="cricketBat" [size]="24"></app-icon>
          </div>
          <div>
            <h3 class="font-black text-base text-amber-900">Initialize Opening Batters & Bowler</h3>
            <p class="text-xs text-amber-700 max-w-md mx-auto mt-1">
              Select who will face the first ball (striker), non-striker, and opening bowler to start scoring.
            </p>
          </div>
          <div class="flex flex-wrap items-center justify-center gap-2">
            <button
              (click)="openInitModal()"
              class="px-6 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-extrabold text-xs sm:text-sm shadow-md"
            >
              Select Openers
            </button>
            <button
              (click)="openTossModal()"
              class="px-4 py-2.5 rounded-xl bg-white border border-amber-300 text-amber-900 font-bold text-xs sm:text-sm hover:bg-amber-100"
            >
              Set Toss
            </button>
          </div>
        </div>

        <!-- CricHeroes Touch Scoring Controls Pad (always visible so scorer can see all buttons) -->
        <app-run-scoring-buttons
          [match]="match()!"
          [allPlayers]="allPlayers"
          (ballRecorded)="onRecordBall($event)"
          (undo)="onUndo()"
          (swapStrike)="onSwapStrike()"
          (changeBowler)="onChangeBowler($event)"
          (changeBatter)="onChangeBatter($event)"
          (editOvers)="openOversModal()"
          (endInnings)="onEndInnings()"
          (abandonMatch)="onAbandonMatch($event)"
        ></app-run-scoring-buttons>
      </div>

      <!-- INNINGS BREAK SCREEN (If 1st innings finished) -->
      <div
        *ngIf="match()!.status === 'Innings Break'"
        class="bg-white rounded-3xl border border-amber-200 shadow-md p-6 sm:p-8 text-center space-y-4"
      >
        <div class="w-16 h-16 rounded-3xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
          <app-icon name="clock" [size]="32"></app-icon>
        </div>
        <div>
          <span class="text-xs font-bold text-amber-600 uppercase tracking-wider">Mid-Innings Break</span>
          <h2 class="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
            {{ match()!.innings[0].battingTeamName }} scored {{ match()!.innings[0].totalRuns }}/{{ match()!.innings[0].wickets }}
          </h2>
          <p class="text-sm font-semibold text-slate-600 mt-2">
            Target for <strong class="text-green-600">{{ match()!.innings[1].battingTeamName }}</strong>:
            <span class="text-xl font-black text-slate-900 ml-1">{{ match()!.innings[0].totalRuns + 1 }} runs</span>
            in {{ match()!.totalOvers }} overs (RRR: {{ ((match()!.innings[0].totalRuns + 1) / match()!.totalOvers).toFixed(2) }})
          </p>
        </div>

        <button
          (click)="openSecondInningsModal()"
          class="px-6 py-3 rounded-2xl bg-green-600 bg-gradient-to-r from-green-600 to-emerald-500 text-white font-extrabold text-sm shadow-lg shadow-green-600/30 hover:scale-105 active:scale-95 transition-all inline-flex items-center gap-2"
        >
          <app-icon name="play" [size]="16"></app-icon> Start 2nd Innings Run Chase
        </button>
      </div>

      <!-- MATCH RESULT / CONCLUDED SCREEN -->
      <div
        *ngIf="match()!.status === 'Completed'"
        class="bg-slate-900 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 text-white rounded-3xl p-6 sm:p-8 text-center shadow-xl border border-slate-700 relative overflow-hidden space-y-4"
      >
        <div class="w-16 h-16 rounded-3xl bg-amber-400 text-slate-950 flex items-center justify-center mx-auto shadow-lg shadow-amber-400/20">
          <app-icon name="trophy" [size]="32"></app-icon>
        </div>
        <div>
          <span class="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-green-500/20 text-green-400 border border-green-500/30">
            MATCH COMPLETED
          </span>
          <h2 class="text-2xl sm:text-4xl font-black tracking-tight text-white mt-3">
            {{ match()!.result?.margin || match()!.result?.summary }}
          </h2>
          <p class="text-xs sm:text-sm text-slate-300 font-medium max-w-lg mx-auto mt-2">
            {{ match()!.result?.summary }}
          </p>
        </div>

        <div class="pt-2 flex flex-wrap items-center justify-center gap-3">
          <div *ngIf="match()!.result?.manOfTheMatchName" class="px-4 py-2 rounded-2xl bg-white/10 text-xs font-bold backdrop-blur-xs flex items-center gap-2">
            <app-icon name="award" [size]="16" class="text-amber-400"></app-icon>
            Player of the Match: <strong class="text-white">{{ match()!.result?.manOfTheMatchName }}</strong>
          </div>
          <a
            [routerLink]="['/matches', match()!.id, 'scorecard']"
            class="px-5 py-2.5 rounded-2xl bg-green-600 hover:bg-green-500 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-1.5"
          >
            <app-icon name="eye" [size]="16"></app-icon> View Full Scorecard
          </a>
        </div>
      </div>

      <!-- ABANDONED MATCH SCREEN -->
      <div
        *ngIf="match()!.status === 'Abandoned'"
        class="bg-white rounded-3xl border border-red-200 shadow-md p-6 sm:p-8 text-center space-y-4"
      >
        <div class="w-14 h-14 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
          <app-icon name="close" [size]="28"></app-icon>
        </div>
        <div>
          <span class="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-red-50 text-red-600 border border-red-200">
            MATCH ABANDONED
          </span>
          <h2 class="text-2xl font-black text-slate-900 mt-3">
            {{ match()!.result?.margin || 'No Result' }}
          </h2>
          <p class="text-xs sm:text-sm text-slate-600 mt-1">
            {{ match()!.result?.summary || 'Match abandoned / No result' }}
          </p>
        </div>
      </div>

      <!-- Live Commentary & Over Breakdown Tabs -->
      <div class="space-y-4">
        <app-ball-commentary [ballEvents]="currentInnings.ballEvents"></app-ball-commentary>
      </div>

      <!-- Scorecard Drawer / Quick Tab -->
      <div class="pt-4">
        <app-scorecard-table
          [innings1]="match()!.innings[0]"
          [innings2]="match()!.innings[1]"
        ></app-scorecard-table>
      </div>

      <!-- SELECT OPENERS MODAL -->
      <app-modal [isOpen]="showInitModal()" title="Select Opening Batters & Bowler" (close)="showInitModal.set(false)">
        <div class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Striker Batter (Opening)</label>
            <select
              [(ngModel)]="initStrikerId"
              class="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl"
            >
              <option value="">Select Striker...</option>
              <option *ngFor="let p of currentBattingSquad" [value]="p.id">
                {{ p.fullName }} ({{ p.role }})
              </option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Non-Striker Batter</label>
            <select
              [(ngModel)]="initNonStrikerId"
              class="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl"
            >
              <option value="">Select Non-Striker...</option>
              <option *ngFor="let p of currentBattingSquad" [value]="p.id" [disabled]="p.id === initStrikerId">
                {{ p.fullName }} ({{ p.role }})
              </option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Opening Bowler</label>
            <select
              [(ngModel)]="initBowlerId"
              class="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl"
            >
              <option value="">Select Bowler...</option>
              <option *ngFor="let p of currentBowlingSquad" [value]="p.id">
                {{ p.fullName }} ({{ p.bowlingStyle }})
              </option>
            </select>
          </div>

          <div class="pt-2 flex justify-end gap-2">
            <button
              (click)="showInitModal.set(false)"
              class="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs"
            >
              Cancel
            </button>
            <button
              (click)="confirmOpeners()"
              [disabled]="!initStrikerId || !initNonStrikerId || !initBowlerId"
              class="px-5 py-2 rounded-xl bg-green-600 text-white font-bold text-xs hover:bg-green-700 disabled:opacity-50"
            >
              Start Over
            </button>
          </div>
        </div>
      </app-modal>

      <!-- SECOND INNINGS OPENERS MODAL -->
      <app-modal [isOpen]="showSecondInningsModal()" title="Start 2nd Innings — Select Openers" (close)="showSecondInningsModal.set(false)">
        <div class="space-y-4">
          <div class="p-3 rounded-xl bg-green-50 border border-green-200 text-xs text-green-900 font-semibold">
            Target for <strong>{{ match()!.innings[1].battingTeamName }}</strong>:
            <strong>{{ match()!.innings[0].totalRuns + 1 }} runs</strong> in {{ match()!.totalOvers }} overs.
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Striker Batter</label>
            <select
              [(ngModel)]="inn2StrikerId"
              class="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl"
            >
              <option value="">Select Striker...</option>
              <option *ngFor="let p of secondInningsBattingSquad" [value]="p.id">
                {{ p.fullName }} ({{ p.role }})
              </option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Non-Striker Batter</label>
            <select
              [(ngModel)]="inn2NonStrikerId"
              class="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl"
            >
              <option value="">Select Non-Striker...</option>
              <option *ngFor="let p of secondInningsBattingSquad" [value]="p.id" [disabled]="p.id === inn2StrikerId">
                {{ p.fullName }} ({{ p.role }})
              </option>
            </select>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Opening Bowler</label>
            <select
              [(ngModel)]="inn2BowlerId"
              class="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl"
            >
              <option value="">Select Bowler...</option>
              <option *ngFor="let p of secondInningsBowlingSquad" [value]="p.id">
                {{ p.fullName }} ({{ p.bowlingStyle }})
              </option>
            </select>
          </div>

          <div class="pt-2 flex justify-end gap-2">
            <button
              (click)="showSecondInningsModal.set(false)"
              class="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs"
            >
              Cancel
            </button>
            <button
              (click)="confirmSecondInnings()"
              [disabled]="!inn2StrikerId || !inn2NonStrikerId || !inn2BowlerId"
              class="px-5 py-2 rounded-xl bg-green-600 text-white font-bold text-xs hover:bg-green-700 disabled:opacity-50"
            >
              Start 2nd Innings
            </button>
          </div>
        </div>
      </app-modal>

      <!-- TOSS MODAL -->
      <app-modal [isOpen]="showTossModal()" title="Set Match Toss" (close)="showTossModal.set(false)">
        <div class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Toss Winner</label>
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                (click)="tossWinnerId = match()!.teamAId"
                class="p-3 rounded-xl border text-xs font-bold transition-all"
                [ngClass]="{
                  'border-green-600 bg-green-50 text-green-800': tossWinnerId === match()!.teamAId,
                  'border-slate-200 text-slate-700 hover:bg-slate-50': tossWinnerId !== match()!.teamAId
                }"
              >
                {{ match()!.teamAName }}
              </button>
              <button
                type="button"
                (click)="tossWinnerId = match()!.teamBId"
                class="p-3 rounded-xl border text-xs font-bold transition-all"
                [ngClass]="{
                  'border-green-600 bg-green-50 text-green-800': tossWinnerId === match()!.teamBId,
                  'border-slate-200 text-slate-700 hover:bg-slate-50': tossWinnerId !== match()!.teamBId
                }"
              >
                {{ match()!.teamBName }}
              </button>
            </div>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Decision</label>
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                (click)="tossDecision = 'bat'"
                class="p-3 rounded-xl border text-xs font-bold transition-all"
                [ngClass]="{
                  'border-blue-600 bg-blue-50 text-blue-800': tossDecision === 'bat',
                  'border-slate-200 text-slate-700 hover:bg-slate-50': tossDecision !== 'bat'
                }"
              >
                Bat First
              </button>
              <button
                type="button"
                (click)="tossDecision = 'bowl'"
                class="p-3 rounded-xl border text-xs font-bold transition-all"
                [ngClass]="{
                  'border-blue-600 bg-blue-50 text-blue-800': tossDecision === 'bowl',
                  'border-slate-200 text-slate-700 hover:bg-slate-50': tossDecision !== 'bowl'
                }"
              >
                Bowl First
              </button>
            </div>
          </div>

          <div class="pt-2 flex justify-end gap-2">
            <button
              type="button"
              (click)="showTossModal.set(false)"
              class="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs"
            >
              Cancel
            </button>
            <button
              type="button"
              (click)="confirmToss()"
              [disabled]="!tossWinnerId"
              class="px-5 py-2 rounded-xl bg-green-600 text-white font-bold text-xs hover:bg-green-700 disabled:opacity-50"
            >
              Save Toss
            </button>
          </div>
        </div>
      </app-modal>

      <!-- EDIT OVERS MODAL -->
      <app-modal [isOpen]="showOversModal()" title="Edit Total Overs" (close)="showOversModal.set(false)">
        <div class="space-y-4">
          <p class="text-xs text-slate-600">Adjust the total overs per innings for this match (e.g. for shortened matches).</p>
          <input
            type="number"
            min="1"
            max="100"
            [(ngModel)]="editedOvers"
            class="w-full px-3 py-2 text-sm font-bold bg-white border border-slate-200 rounded-xl"
          />
          <div class="flex flex-wrap gap-1.5">
            <button
              *ngFor="let ov of [5, 6, 8, 10, 12, 15, 20, 50]"
              type="button"
              (click)="editedOvers = ov"
              class="px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors"
              [ngClass]="editedOvers === ov ? 'border-green-600 bg-green-50 text-green-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'"
            >
              {{ ov }} ov
            </button>
          </div>
          <div class="pt-2 flex justify-end gap-2">
            <button
              type="button"
              (click)="showOversModal.set(false)"
              class="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs"
            >
              Cancel
            </button>
            <button
              type="button"
              (click)="confirmOvers()"
              [disabled]="!editedOvers || editedOvers < 1"
              class="px-5 py-2 rounded-xl bg-green-600 text-white font-bold text-xs hover:bg-green-700 disabled:opacity-50"
            >
              Update Overs
            </button>
          </div>
        </div>
      </app-modal>
    </div>
  `
})
export class MatchLiveScoringComponent implements OnInit {
  private readonly matchService = inject(MatchService);
  private readonly scoringService = inject(ScoringService);
  private readonly playerService = inject(PlayerService);
  private readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);

  readonly match = signal<Match | null>(null);
  readonly showInitModal = signal(false);
  readonly showSecondInningsModal = signal(false);
  readonly showTossModal = signal(false);
  readonly showOversModal = signal(false);

  initStrikerId = '';
  initNonStrikerId = '';
  initBowlerId = '';

  inn2StrikerId = '';
  inn2NonStrikerId = '';
  inn2BowlerId = '';

  tossWinnerId = '';
  tossDecision: 'bat' | 'bowl' = 'bat';
  editedOvers = 20;

  get allPlayers(): Player[] {
    return this.playerService.players();
  }

  get currentInnings() {
    const m = this.match()!;
    return m.innings[m.currentInningsNumber - 1];
  }

  get isOverJustCompleted(): boolean {
    const inn = this.currentInnings;
    return inn.legalBalls > 0 && inn.legalBalls % 6 === 0 && !inn.isCompleted;
  }

  private getSquadForTeam(teamId: string): Player[] {
    const m = this.match();
    if (!m) return [];
    const xi = teamId === m.teamAId ? m.playingXI.teamA : m.playingXI.teamB;
    return this.allPlayers.filter((p) => p.teamId === teamId || xi.includes(p.id));
  }

  get currentBattingSquad(): Player[] {
    return this.getSquadForTeam(this.currentInnings.battingTeamId);
  }

  get currentBowlingSquad(): Player[] {
    return this.getSquadForTeam(this.currentInnings.bowlingTeamId);
  }

  get secondInningsBattingSquad(): Player[] {
    const m = this.match();
    return m ? this.getSquadForTeam(m.innings[1].battingTeamId) : [];
  }

  get secondInningsBowlingSquad(): Player[] {
    const m = this.match();
    return m ? this.getSquadForTeam(m.innings[1].bowlingTeamId) : [];
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadMatch(id);
    }
  }

  loadMatch(id: string): void {
    this.matchService.getMatchById(id).subscribe((m) => {
      if (m) {
        this.match.set(m);
        this.prefillOpeners();
      }
    });
  }

  private prefillOpeners(): void {
    const m = this.match();
    if (!m) return;
    if (!m.currentStrikerId && this.currentBattingSquad.length >= 2) {
      this.initStrikerId = this.currentBattingSquad[0].id;
      this.initNonStrikerId = this.currentBattingSquad[1].id;
      if (this.currentBowlingSquad.length > 0) {
        this.initBowlerId = this.currentBowlingSquad[0].id;
      }
    }
  }

  openInitModal(): void {
    this.prefillOpeners();
    this.showInitModal.set(true);
  }

  openTossModal(): void {
    const m = this.match();
    if (!m) return;
    this.tossWinnerId = m.toss?.winnerId || m.teamAId;
    this.tossDecision = m.toss?.decision || 'bat';
    this.showTossModal.set(true);
  }

  confirmToss(): void {
    const m = this.match();
    if (!m || !this.tossWinnerId) return;
    this.scoringService.updateToss(m.id, this.tossWinnerId, this.tossDecision).subscribe((updated) => {
      this.match.set({ ...updated });
      this.showTossModal.set(false);
      this.prefillOpeners();
      this.toast.show('Toss saved! Select openers to start scoring.', 'success');
    });
  }

  openOversModal(): void {
    const m = this.match();
    if (!m) return;
    this.editedOvers = m.totalOvers;
    this.showOversModal.set(true);
  }

  confirmOvers(): void {
    const m = this.match();
    if (!m || this.editedOvers < 1) return;
    this.scoringService.updateTotalOvers(m.id, Math.floor(this.editedOvers)).subscribe((updated) => {
      this.match.set({ ...updated });
      this.showOversModal.set(false);
      this.toast.show(`Total overs updated to ${updated.totalOvers}.`, 'info');
    });
  }

  confirmOpeners(): void {
    const m = this.match();
    if (m && this.initStrikerId && this.initNonStrikerId && this.initBowlerId) {
      m.currentStrikerId = this.initStrikerId;
      m.currentNonStrikerId = this.initNonStrikerId;
      m.currentBowlerId = this.initBowlerId;
      m.status = 'Live';

      this.matchService.updateMatch(m.id, m).subscribe((updated) => {
        this.match.set(updated);
        this.showInitModal.set(false);
        this.toast.show('Openers confirmed! Start scoring.', 'success');
      });
    }
  }

  openSecondInningsModal(): void {
    const m = this.match();
    if (!m) return;
    const battingSquad2 = this.secondInningsBattingSquad;
    const bowlingSquad2 = this.secondInningsBowlingSquad;

    this.inn2StrikerId = battingSquad2[0]?.id || '';
    this.inn2NonStrikerId = battingSquad2[1]?.id || '';
    this.inn2BowlerId = bowlingSquad2[0]?.id || '';
    this.showSecondInningsModal.set(true);
  }

  confirmSecondInnings(): void {
    const m = this.match();
    if (!m || !this.inn2StrikerId || !this.inn2NonStrikerId || !this.inn2BowlerId) return;

    this.scoringService
      .startSecondInnings(m.id, this.inn2StrikerId, this.inn2NonStrikerId, this.inn2BowlerId)
      .subscribe((updated) => {
        this.match.set({ ...updated });
        this.showSecondInningsModal.set(false);
        this.toast.show('Second innings underway! Chase is on.', 'success');
      });
  }

  onRecordBall(payload: RecordBallPayload): void {
    const m = this.match();
    if (!m || !m.currentStrikerId || !m.currentNonStrikerId || !m.currentBowlerId) {
      this.toast.show('Select opening batters & bowler first to record runs.', 'info');
      this.openInitModal();
      return;
    }

    this.scoringService.recordBall(payload).subscribe({
      next: (updatedMatch) => {
        this.match.set(updatedMatch);

        if (payload.isWicket) {
          this.toast.show('WICKET recorded!', 'error');
        } else if (payload.isBoundarySix || payload.runsBat === 6) {
          this.toast.show('SIX! Massive hit!', 'success');
        } else if (payload.isBoundaryFour || payload.runsBat === 4) {
          this.toast.show('FOUR! Pierced the gap!', 'success');
        }
      },
      error: (err) => {
        this.toast.show(err.message || 'Error recording ball', 'error');
      }
    });
  }

  onUndo(): void {
    const m = this.match();
    if (!m) return;
    this.scoringService.undoLastBall(m.id).subscribe({
      next: (updatedMatch) => {
        this.match.set(updatedMatch);
        this.toast.show('Undid last ball event.', 'info');
      },
      error: (err) => {
        this.toast.show(err.message || 'Cannot undo', 'error');
      }
    });
  }

  onSwapStrike(): void {
    const m = this.match();
    if (!m) return;
    this.scoringService.swapStrike(m.id).subscribe((updated) => {
      this.match.set(updated);
      this.toast.show('Swapped striker and non-striker.', 'info');
    });
  }

  onChangeBowler(newBowlerId: string): void {
    const m = this.match();
    if (!m) return;
    this.scoringService.changeBowler(m.id, newBowlerId).subscribe((updated) => {
      this.match.set(updated);
      this.toast.show('Bowler changed successfully.', 'info');
    });
  }

  onChangeBatter(event: { role: 'striker' | 'non-striker'; batterId: string }): void {
    const m = this.match();
    if (!m) return;
    this.scoringService.changeBatter(m.id, event.role, event.batterId).subscribe((updated) => {
      this.match.set({ ...updated });
      this.toast.show(
        event.role === 'striker' ? 'Striker batter updated.' : 'Non-striker batter updated.',
        'info'
      );
    });
  }

  onEndInnings(): void {
    const m = this.match();
    if (!m) return;
    this.scoringService.endInnings(m.id).subscribe((updated) => {
      this.match.set(updated);
      this.toast.show(
        updated.status === 'Innings Break' ? 'Innings ended. Set the chase.' : 'Innings ended. Match complete.',
        'info'
      );
    });
  }

  onAbandonMatch(reason: string): void {
    const m = this.match();
    if (!m) return;
    this.scoringService.abandonMatch(m.id, reason).subscribe((updated) => {
      this.match.set(updated);
      this.toast.show('Match marked as abandoned / no result.', 'info');
    });
  }
}
