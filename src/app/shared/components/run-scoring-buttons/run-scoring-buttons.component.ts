import { Component, Input, Output, EventEmitter, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Match } from '../../../core/models/match.model';
import { ExtraType, DismissalType } from '../../../core/models/scoring.model';
import { RecordBallPayload } from '../../../core/services/scoring.service';
import { Player } from '../../../core/models/player.model';
import { IconComponent } from '../icon/icon.component';
import { ModalComponent } from '../modal/modal.component';

@Component({
  selector: 'app-run-scoring-buttons',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent, ModalComponent],
  template: `
    <div class="bg-white rounded-3xl border border-slate-200/90 shadow-md p-4 sm:p-5 space-y-4">
      <!-- 1. Quick Score Run Buttons (Large CricHeroes-style touch targets) -->
      <div>
        <div class="flex items-center justify-between mb-2">
          <span class="text-xs font-bold text-slate-500 uppercase tracking-wider">Runs Scoring</span>
          <span class="text-[11px] text-slate-400 font-semibold">Touch friendly</span>
        </div>
        <div class="grid grid-cols-7 gap-1.5 sm:gap-2">
          <!-- Dot ball 0 -->
          <button
            (click)="scoreRun(0)"
            class="min-h-[50px] sm:min-h-[56px] rounded-2xl bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-700 font-black text-lg transition-all shadow-xs flex items-center justify-center border border-slate-200/70"
            title="Dot Ball"
          >
            0
          </button>

          <!-- 1 Run -->
          <button
            (click)="scoreRun(1)"
            class="min-h-[50px] sm:min-h-[56px] rounded-2xl bg-slate-100 hover:bg-green-100 hover:text-green-800 active:scale-95 text-slate-800 font-black text-lg transition-all shadow-xs flex items-center justify-center border border-slate-200/70"
          >
            1
          </button>

          <!-- 2 Runs -->
          <button
            (click)="scoreRun(2)"
            class="min-h-[50px] sm:min-h-[56px] rounded-2xl bg-slate-100 hover:bg-green-100 hover:text-green-800 active:scale-95 text-slate-800 font-black text-lg transition-all shadow-xs flex items-center justify-center border border-slate-200/70"
          >
            2
          </button>

          <!-- 3 Runs -->
          <button
            (click)="scoreRun(3)"
            class="min-h-[50px] sm:min-h-[56px] rounded-2xl bg-slate-100 hover:bg-green-100 hover:text-green-800 active:scale-95 text-slate-800 font-black text-lg transition-all shadow-xs flex items-center justify-center border border-slate-200/70"
          >
            3
          </button>

          <!-- 4 (FOUR!) -->
          <button
            (click)="scoreRun(4, true, false)"
            class="min-h-[50px] sm:min-h-[56px] rounded-2xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-black text-lg sm:text-xl transition-all shadow-md shadow-blue-600/30 flex items-center justify-center"
          >
            4
          </button>

          <!-- 5 Runs -->
          <button
            (click)="scoreRun(5)"
            class="min-h-[50px] sm:min-h-[56px] rounded-2xl bg-slate-100 hover:bg-green-100 active:scale-95 text-slate-800 font-black text-lg transition-all shadow-xs flex items-center justify-center border border-slate-200/70"
          >
            5
          </button>

          <!-- 6 (SIX!) -->
          <button
            (click)="scoreRun(6, false, true)"
            class="min-h-[50px] sm:min-h-[56px] rounded-2xl bg-purple-600 hover:bg-purple-700 active:scale-95 text-white font-black text-lg sm:text-xl transition-all shadow-md shadow-purple-600/30 flex items-center justify-center"
          >
            6
          </button>
        </div>
      </div>

      <!-- 2. Extras & Wickets Row -->
      <div class="grid grid-cols-2 sm:grid-cols-5 gap-2">
        <!-- Wide -->
        <button
          (click)="scoreExtra('wide', 1)"
          class="min-h-[46px] rounded-xl bg-amber-50 hover:bg-amber-100 active:scale-95 border border-amber-300 text-amber-800 font-bold text-xs sm:text-sm flex items-center justify-center gap-1 transition-all"
        >
          <span>Wide (+1)</span>
        </button>

        <!-- No Ball -->
        <button
          (click)="scoreExtra('no-ball', 1)"
          class="min-h-[46px] rounded-xl bg-orange-50 hover:bg-orange-100 active:scale-95 border border-orange-300 text-orange-800 font-bold text-xs sm:text-sm flex items-center justify-center gap-1 transition-all"
        >
          <span>No Ball (+1)</span>
        </button>

        <!-- Bye -->
        <button
          (click)="scoreExtra('bye', 1)"
          class="min-h-[46px] rounded-xl bg-slate-50 hover:bg-slate-100 active:scale-95 border border-slate-300 text-slate-700 font-bold text-xs sm:text-sm flex items-center justify-center gap-1 transition-all"
        >
          <span>Bye (+1)</span>
        </button>

        <!-- Leg Bye -->
        <button
          (click)="scoreExtra('leg-bye', 1)"
          class="min-h-[46px] rounded-xl bg-slate-50 hover:bg-slate-100 active:scale-95 border border-slate-300 text-slate-700 font-bold text-xs sm:text-sm flex items-center justify-center gap-1 transition-all"
        >
          <span>Leg Bye (+1)</span>
        </button>

        <!-- WICKET BUTTON (Large Red prominent) -->
        <button
          (click)="openWicketModal()"
          class="col-span-2 sm:col-span-1 min-h-[46px] rounded-xl bg-red-600 hover:bg-red-700 active:scale-95 text-white font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-md shadow-red-600/30 transition-all uppercase tracking-wider"
        >
          <app-icon name="trash" [size]="16"></app-icon>
          <span>OUT / WICKET</span>
        </button>
      </div>

      <!-- 3. Utility Controls Row (Undo, Swap Strike, Change Bowler, Custom Note) -->
      <div class="pt-2 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        <!-- Undo Last Ball -->
        <button
          (click)="undo.emit()"
          class="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold flex items-center justify-center gap-1.5 transition-colors"
          title="Reverse last ball"
        >
          <app-icon name="undo" [size]="16" class="text-slate-500"></app-icon>
          <span>Undo Ball</span>
        </button>

        <!-- Swap Strike -->
        <button
          (click)="swapStrike.emit()"
          class="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold flex items-center justify-center gap-1.5 transition-colors"
          title="Manually switch striker and non-striker"
        >
          <app-icon name="refresh" [size]="16" class="text-slate-500"></app-icon>
          <span>Swap Strike</span>
        </button>

        <!-- Change Bowler -->
        <button
          (click)="openBowlerModal()"
          class="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold flex items-center justify-center gap-1.5 transition-colors"
          title="Assign next bowler"
        >
          <app-icon name="cricketBall" [size]="16" class="text-amber-600"></app-icon>
          <span>Change Bowler</span>
        </button>

        <!-- Custom Commentary -->
        <button
          (click)="showCommentaryModal.set(true)"
          class="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold flex items-center justify-center gap-1.5 transition-colors"
        >
          <app-icon name="edit" [size]="16" class="text-green-600"></app-icon>
          <span>Add Note</span>
        </button>
      </div>
    </div>

    <!-- WICKET MODAL -->
    <app-modal [isOpen]="showWicketModal()" title="Record Dismissal" (close)="showWicketModal.set(false)">
      <div class="space-y-4">
        <!-- Dismissal Type Selection -->
        <div>
          <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Dismissal Type</label>
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              *ngFor="let dt of dismissalTypes"
              type="button"
              (click)="selectedDismissalType = dt.value"
              class="p-2.5 rounded-xl border text-xs font-bold capitalize transition-all"
              [ngClass]="{
                'border-red-600 bg-red-50 text-red-700': selectedDismissalType === dt.value,
                'border-slate-200 text-slate-700 hover:bg-slate-50': selectedDismissalType !== dt.value
              }"
            >
              {{ dt.label }}
            </button>
          </div>
        </div>

        <!-- Who is Out? -->
        <div>
          <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Batter Out</label>
          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              (click)="selectedPlayerOutId = match.currentStrikerId || ''"
              class="p-2.5 rounded-xl border text-xs font-bold transition-all"
              [ngClass]="{
                'border-red-600 bg-red-50 text-red-700': selectedPlayerOutId === match.currentStrikerId,
                'border-slate-200 text-slate-700': selectedPlayerOutId !== match.currentStrikerId
              }"
            >
              Striker: {{ strikerName }}
            </button>
            <button
              type="button"
              (click)="selectedPlayerOutId = match.currentNonStrikerId || ''"
              class="p-2.5 rounded-xl border text-xs font-bold transition-all"
              [ngClass]="{
                'border-red-600 bg-red-50 text-red-700': selectedPlayerOutId === match.currentNonStrikerId,
                'border-slate-200 text-slate-700': selectedPlayerOutId !== match.currentNonStrikerId
              }"
            >
              Non-Striker: {{ nonStrikerName }}
            </button>
          </div>
        </div>

        <!-- Fielder involved (for Caught, Run Out, Stumped) -->
        <div *ngIf="isFielderRequired()">
          <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Fielder (Catch / Run-out)</label>
          <select
            [(ngModel)]="selectedFielderId"
            class="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20"
          >
            <option value="">None / Unassisted</option>
            <option *ngFor="let p of bowlingSquadPlayers" [value]="p.id">
              {{ p.fullName }}
            </option>
          </select>
        </div>

        <!-- Next Batter Selection -->
        <div>
          <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Incoming New Batter</label>
          <select
            [(ngModel)]="selectedNewBatterId"
            class="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20"
          >
            <option value="">Select Next Batter...</option>
            <option *ngFor="let p of availableBatters" [value]="p.id">
              {{ p.fullName }} ({{ p.role }})
            </option>
          </select>
        </div>

        <div class="pt-2 flex justify-end gap-2">
          <button
            type="button"
            (click)="showWicketModal.set(false)"
            class="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs"
          >
            Cancel
          </button>
          <button
            type="button"
            (click)="confirmWicket()"
            class="px-5 py-2 rounded-xl bg-red-600 text-white font-bold text-xs shadow-sm hover:bg-red-700"
          >
            Confirm Wicket
          </button>
        </div>
      </div>
    </app-modal>

    <!-- CHANGE BOWLER MODAL -->
    <app-modal [isOpen]="showBowlerModal()" title="Select Next Bowler" (close)="showBowlerModal.set(false)">
      <div class="space-y-3">
        <p class="text-xs text-slate-500">Pick a bowler from the bowling squad. Note: Bowler cannot bowl consecutive overs.</p>
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto">
          <button
            *ngFor="let b of bowlingSquadPlayers"
            type="button"
            (click)="selectBowler(b.id)"
            [disabled]="b.id === match.currentBowlerId"
            class="p-3 rounded-2xl border text-left flex items-center justify-between transition-all"
            [ngClass]="{
              'opacity-40 cursor-not-allowed bg-slate-100 border-slate-200': b.id === match.currentBowlerId,
              'border-slate-200 hover:border-green-500 hover:bg-green-50/50': b.id !== match.currentBowlerId
            }"
          >
            <div>
              <p class="font-extrabold text-xs text-slate-900">{{ b.fullName }}</p>
              <p class="text-[11px] text-slate-500">{{ b.bowlingStyle }}</p>
            </div>
            <span *ngIf="b.id === match.currentBowlerId" class="text-[10px] font-bold text-slate-400">Current</span>
          </button>
        </div>
      </div>
    </app-modal>

    <!-- CUSTOM COMMENTARY NOTE MODAL -->
    <app-modal [isOpen]="showCommentaryModal()" title="Add Custom Commentary" (close)="showCommentaryModal.set(false)">
      <div class="space-y-3">
        <textarea
          [(ngModel)]="customNote"
          rows="3"
          placeholder="e.g. Edged and dropped at slip! Or sensational reverse sweep!"
          class="w-full p-3 text-xs sm:text-sm border border-slate-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-green-500/20"
        ></textarea>
        <div class="flex justify-end gap-2">
          <button
            (click)="showCommentaryModal.set(false)"
            class="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs"
          >
            Cancel
          </button>
          <button
            (click)="saveCustomNote()"
            class="px-4 py-2 rounded-xl bg-green-600 text-white font-bold text-xs hover:bg-green-700"
          >
            Save Note
          </button>
        </div>
      </div>
    </app-modal>
  `
})
export class RunScoringButtonsComponent {
  @Input({ required: true }) match!: Match;
  @Input({ required: true }) allPlayers: Player[] = [];

  @Output() ballRecorded = new EventEmitter<RecordBallPayload>();
  @Output() undo = new EventEmitter<void>();
  @Output() swapStrike = new EventEmitter<void>();
  @Output() changeBowler = new EventEmitter<string>();

  readonly showWicketModal = signal(false);
  readonly showBowlerModal = signal(false);
  readonly showCommentaryModal = signal(false);

  selectedDismissalType: DismissalType = 'caught';
  selectedPlayerOutId: string = '';
  selectedFielderId: string = '';
  selectedNewBatterId: string = '';
  customNote: string = '';

  readonly dismissalTypes: { label: string; value: DismissalType }[] = [
    { label: 'Bowled', value: 'bowled' },
    { label: 'Caught', value: 'caught' },
    { label: 'LBW', value: 'lbw' },
    { label: 'Run Out', value: 'run-out' },
    { label: 'Stumped', value: 'stumped' },
    { label: 'Hit Wicket', value: 'hit-wicket' },
    { label: 'Retired Out', value: 'retired-out' },
    { label: 'Obstructing', value: 'obstructing-the-field' }
  ];

  get currentInnings() {
    return this.match.innings[this.match.currentInningsNumber - 1];
  }

  get strikerName(): string {
    return this.allPlayers.find((p) => p.id === this.match.currentStrikerId)?.fullName || 'Striker';
  }

  get nonStrikerName(): string {
    return this.allPlayers.find((p) => p.id === this.match.currentNonStrikerId)?.fullName || 'Non-Striker';
  }

  get bowlingSquadPlayers(): Player[] {
    const bowlingTeamId = this.currentInnings.bowlingTeamId;
    return this.allPlayers.filter((p) => p.teamId === bowlingTeamId);
  }

  get availableBatters(): Player[] {
    const battingTeamId = this.currentInnings.battingTeamId;
    const dismissedIds = this.currentInnings.fallOfWickets.map((f) => f.playerId);
    const battingNowIds = [this.match.currentStrikerId, this.match.currentNonStrikerId];

    return this.allPlayers.filter(
      (p) => p.teamId === battingTeamId && !dismissedIds.includes(p.id) && !battingNowIds.includes(p.id)
    );
  }

  scoreRun(runs: number, isFour: boolean = false, isSix: boolean = false): void {
    this.ballRecorded.emit({
      matchId: this.match.id,
      runsBat: runs,
      runsExtra: 0,
      extraType: 'none',
      isBoundaryFour: isFour,
      isBoundarySix: isSix
    });
  }

  scoreExtra(type: ExtraType, runsExtra: number): void {
    this.ballRecorded.emit({
      matchId: this.match.id,
      runsBat: 0,
      runsExtra,
      extraType: type
    });
  }

  openWicketModal(): void {
    this.selectedPlayerOutId = this.match.currentStrikerId || '';
    this.selectedDismissalType = 'caught';
    this.selectedFielderId = '';
    this.selectedNewBatterId = '';
    this.showWicketModal.set(true);
  }

  isFielderRequired(): boolean {
    return (
      this.selectedDismissalType === 'caught' ||
      this.selectedDismissalType === 'run-out' ||
      this.selectedDismissalType === 'stumped'
    );
  }

  confirmWicket(): void {
    this.ballRecorded.emit({
      matchId: this.match.id,
      runsBat: 0,
      runsExtra: 0,
      extraType: 'none',
      isWicket: true,
      wicket: {
        type: this.selectedDismissalType,
        playerOutId: this.selectedPlayerOutId || this.match.currentStrikerId || '',
        fielderId: this.selectedFielderId || undefined,
        newBatterId: this.selectedNewBatterId || undefined
      }
    });
    this.showWicketModal.set(false);
  }

  openBowlerModal(): void {
    this.showBowlerModal.set(true);
  }

  selectBowler(bowlerId: string): void {
    this.changeBowler.emit(bowlerId);
    this.showBowlerModal.set(false);
  }

  saveCustomNote(): void {
    if (this.customNote.trim()) {
      this.ballRecorded.emit({
        matchId: this.match.id,
        runsBat: 0,
        runsExtra: 0,
        extraType: 'none',
        customCommentary: this.customNote.trim()
      });
      this.customNote = '';
      this.showCommentaryModal.set(false);
    }
  }
}

