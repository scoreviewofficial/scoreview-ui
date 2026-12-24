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

      <!-- 2. Extras: every run amount a scorer needs -->
      <div class="space-y-2">
        <div>
          <span class="text-[11px] font-bold text-amber-700 uppercase tracking-wider">Wide</span>
          <div class="grid grid-cols-3 sm:grid-cols-6 gap-1.5 mt-1">
            <button
              *ngFor="let n of wideRuns"
              (click)="scoreExtra('wide', n)"
              class="min-h-[42px] rounded-xl bg-amber-50 hover:bg-amber-100 active:scale-95 border border-amber-300 text-amber-800 font-black text-xs transition-all"
            >
              {{ n === 1 ? 'Wd' : 'Wd+' + (n - 1) }}
            </button>
          </div>
        </div>

        <div>
          <span class="text-[11px] font-bold text-orange-700 uppercase tracking-wider">No Ball <span class="font-semibold normal-case text-orange-500">(+1 extra, bat runs below)</span></span>
          <div class="grid grid-cols-4 sm:grid-cols-7 gap-1.5 mt-1">
            <button
              *ngFor="let n of noBallBatRuns"
              (click)="scoreNoBall(n)"
              class="min-h-[42px] rounded-xl bg-orange-50 hover:bg-orange-100 active:scale-95 border border-orange-300 text-orange-800 font-black text-xs transition-all"
            >
              {{ n === 0 ? 'NB' : 'NB+' + n }}
            </button>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div>
            <span class="text-[11px] font-bold text-slate-600 uppercase tracking-wider">Bye</span>
            <div class="grid grid-cols-3 sm:grid-cols-6 gap-1.5 mt-1">
              <button
                *ngFor="let n of byeRuns"
                (click)="scoreExtra('bye', n)"
                class="min-h-[42px] rounded-xl bg-slate-50 hover:bg-slate-100 active:scale-95 border border-slate-300 text-slate-700 font-black text-xs transition-all"
              >
                {{ n }}B
              </button>
            </div>
          </div>
          <div>
            <span class="text-[11px] font-bold text-slate-600 uppercase tracking-wider">Leg Bye</span>
            <div class="grid grid-cols-3 sm:grid-cols-6 gap-1.5 mt-1">
              <button
                *ngFor="let n of byeRuns"
                (click)="scoreExtra('leg-bye', n)"
                class="min-h-[42px] rounded-xl bg-slate-50 hover:bg-slate-100 active:scale-95 border border-slate-300 text-slate-700 font-black text-xs transition-all"
              >
                {{ n }}LB
              </button>
            </div>
          </div>
        </div>

        <div>
          <span class="text-[11px] font-bold text-slate-600 uppercase tracking-wider">Penalty</span>
          <div class="grid grid-cols-3 gap-1.5 mt-1">
            <button
              *ngFor="let n of penaltyRuns"
              (click)="scoreExtra('penalty', n)"
              class="min-h-[42px] rounded-xl bg-slate-50 hover:bg-slate-100 active:scale-95 border border-slate-300 text-slate-700 font-black text-xs transition-all"
            >
              +{{ n }} Penalty
            </button>
          </div>
        </div>
      </div>

      <!-- Wicket -->
      <button
        (click)="openWicketModal()"
        class="w-full min-h-[50px] rounded-xl bg-red-600 hover:bg-red-700 active:scale-[0.99] text-white font-black text-sm flex items-center justify-center gap-1.5 shadow-md shadow-red-600/30 transition-all uppercase tracking-wider"
      >
        <app-icon name="trash" [size]="16"></app-icon>
        <span>Out / Wicket</span>
      </button>

      <!-- Match controls -->
      <div class="pt-2 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
        <button
          (click)="undo.emit()"
          class="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold flex items-center justify-center gap-1.5 transition-colors"
          title="Reverse last ball"
        >
          <app-icon name="undo" [size]="16" class="text-slate-500"></app-icon>
          <span>Undo Ball</span>
        </button>

        <button
          (click)="swapStrike.emit()"
          class="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold flex items-center justify-center gap-1.5 transition-colors"
          title="Manually switch striker and non-striker"
        >
          <app-icon name="refresh" [size]="16" class="text-slate-500"></app-icon>
          <span>Swap Strike</span>
        </button>

        <button
          (click)="openBowlerModal()"
          class="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold flex items-center justify-center gap-1.5 transition-colors"
          title="Assign next bowler"
        >
          <app-icon name="cricketBall" [size]="16" class="text-amber-600"></app-icon>
          <span>Change Bowler</span>
        </button>

        <button
          (click)="openBatterModal()"
          class="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold flex items-center justify-center gap-1.5 transition-colors"
          title="Manually change striker or non-striker"
        >
          <app-icon name="cricketBat" [size]="16" class="text-blue-600"></app-icon>
          <span>Change Batter</span>
        </button>

        <button
          (click)="showCommentaryModal.set(true)"
          class="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold flex items-center justify-center gap-1.5 transition-colors"
        >
          <app-icon name="edit" [size]="16" class="text-green-600"></app-icon>
          <span>Add Note</span>
        </button>

        <button
          (click)="openRetiredModal()"
          class="min-h-[44px] rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold flex items-center justify-center gap-1.5 transition-colors"
        >
          <span>Retired Hurt</span>
        </button>

        <button
          (click)="editOvers.emit()"
          class="min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold flex items-center justify-center gap-1.5 transition-colors"
          title="Adjust total overs for this match"
        >
          <span>Overs ({{ match.totalOvers }})</span>
        </button>

        <button
          (click)="showEndInningsConfirm.set(true)"
          class="min-h-[44px] rounded-xl border border-slate-800 bg-slate-900 hover:bg-slate-800 text-white font-bold flex items-center justify-center gap-1.5 transition-colors"
        >
          <span>End Innings</span>
        </button>

        <button
          (click)="showAbandonConfirm.set(true)"
          class="min-h-[44px] rounded-xl border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 font-bold flex items-center justify-center gap-1.5 transition-colors"
        >
          <span>Abandon Match</span>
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

        <!-- Optional Runs & Extra on Wicket Ball -->
        <div class="grid grid-cols-2 gap-3" *ngIf="selectedDismissalType !== 'retired-hurt' && selectedDismissalType !== 'retired-out'">
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Extra on Ball</label>
            <select
              [(ngModel)]="selectedWicketExtraType"
              class="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20"
            >
              <option value="none">None (Legal Ball)</option>
              <option value="wide">Wide (+1 extra)</option>
              <option value="no-ball">No Ball (+1 extra)</option>
              <option value="bye">Bye</option>
              <option value="leg-bye">Leg Bye</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              {{ selectedWicketExtraType === 'bye' || selectedWicketExtraType === 'leg-bye' ? 'Extra Runs' : 'Bat Runs' }}
            </label>
            <select
              [(ngModel)]="selectedWicketRuns"
              class="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20"
            >
              <option [ngValue]="0">0</option>
              <option [ngValue]="1">1</option>
              <option [ngValue]="2">2</option>
              <option [ngValue]="3">3</option>
              <option [ngValue]="4">4</option>
            </select>
          </div>
        </div>

        <!-- Next Batter Selection (Visual Tap Cards) -->
        <div class="pt-2 border-t border-slate-100">
          <div class="flex items-center justify-between mb-2">
            <label class="flex items-center gap-1.5 text-xs font-black text-green-700 uppercase tracking-wider">
              <img src="/images/cricket-bat.png" alt="Batter" class="w-4 h-4 object-contain" />
              Choose Next Batter {{ availableBatters.length > 0 ? '*' : '' }}
            </label>
            <span *ngIf="selectedNewBatterId" class="text-[11px] font-bold text-green-600">Selected ✓</span>
          </div>

          <div
            *ngIf="availableBatters.length > 0"
            class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1"
          >
            <button
              *ngFor="let p of availableBatters"
              type="button"
              (click)="selectedNewBatterId = p.id"
              class="flex items-center gap-2.5 p-2.5 rounded-2xl border-2 text-left transition-all cursor-pointer active:scale-95"
              [ngClass]="selectedNewBatterId === p.id
                ? 'border-green-600 bg-green-50 text-green-900 shadow-xs'
                : 'border-slate-200 bg-white hover:border-green-400 hover:bg-green-50/40 text-slate-800'"
            >
              <span
                class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-black shrink-0"
                [ngClass]="selectedNewBatterId === p.id ? 'bg-green-600 text-white' : 'bg-slate-800 text-white'"
              >
                {{ (p.fullName || 'P').slice(0, 2).toUpperCase() }}
              </span>
              <div class="min-w-0 flex-1">
                <p class="font-extrabold text-xs text-slate-900 truncate">{{ p.fullName }}</p>
                <p class="text-[10px] text-slate-500 truncate">{{ p.role }}</p>
              </div>
              <span *ngIf="selectedNewBatterId === p.id" class="text-green-600 font-black text-sm">✓</span>
            </button>
          </div>

          <p
            *ngIf="availableBatters.length === 0"
            class="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl p-3"
          >
            No remaining batters available (all out / last wicket).
          </p>
        </div>

        <div class="pt-2 flex justify-end gap-2">
          <button
            type="button"
            (click)="showWicketModal.set(false)"
            class="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            (click)="confirmWicket()"
            [disabled]="availableBatters.length > 0 && !selectedNewBatterId"
            class="px-5 py-2.5 rounded-xl bg-red-600 text-white font-extrabold text-xs shadow-sm hover:bg-red-700 disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer"
          >
            Confirm Wicket & Continue →
          </button>
        </div>
      </div>
    </app-modal>

    <!-- CHANGE BATTER MODAL -->
    <app-modal [isOpen]="showBatterModal()" title="Change Batter" (close)="showBatterModal.set(false)">
      <div class="space-y-4">
        <div>
          <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Which End?</label>
          <div class="grid grid-cols-2 gap-2">
            <button
              type="button"
              (click)="batterRoleToChange = 'striker'"
              class="p-2.5 rounded-xl border text-xs font-bold transition-all"
              [ngClass]="{
                'border-blue-600 bg-blue-50 text-blue-700': batterRoleToChange === 'striker',
                'border-slate-200 text-slate-700': batterRoleToChange !== 'striker'
              }"
            >
              Striker: {{ strikerName }}
            </button>
            <button
              type="button"
              (click)="batterRoleToChange = 'non-striker'"
              class="p-2.5 rounded-xl border text-xs font-bold transition-all"
              [ngClass]="{
                'border-blue-600 bg-blue-50 text-blue-700': batterRoleToChange === 'non-striker',
                'border-slate-200 text-slate-700': batterRoleToChange !== 'non-striker'
              }"
            >
              Non-Striker: {{ nonStrikerName }}
            </button>
          </div>
        </div>

        <div>
          <label class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Select Batter</label>
          <select
            [(ngModel)]="replacementBatterId"
            class="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-green-500/20"
          >
            <option value="">Choose Batter...</option>
            <option *ngFor="let p of availableBatters" [value]="p.id">
              {{ p.fullName }} ({{ p.role }})
            </option>
          </select>
        </div>

        <div class="pt-2 flex justify-end gap-2">
          <button
            type="button"
            (click)="showBatterModal.set(false)"
            class="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs"
          >
            Cancel
          </button>
          <button
            type="button"
            (click)="confirmChangeBatter()"
            [disabled]="!replacementBatterId"
            class="px-5 py-2 rounded-xl bg-blue-600 text-white font-bold text-xs hover:bg-blue-700 disabled:opacity-50"
          >
            Update Batter
          </button>
        </div>
      </div>
    </app-modal>

    <!-- END INNINGS CONFIRMATION -->
    <app-modal [isOpen]="showEndInningsConfirm()" title="End Current Innings?" (close)="showEndInningsConfirm.set(false)">
      <div class="space-y-4">
        <p class="text-xs sm:text-sm text-slate-600">
          Are you sure you want to end <strong>Innings {{ match.currentInningsNumber }}</strong> ({{ currentInnings.battingTeamName }}: {{ currentInnings.totalRuns }}/{{ currentInnings.wickets }} in {{ currentInnings.overs }} ov)?
        </p>
        <div class="flex justify-end gap-2">
          <button
            type="button"
            (click)="showEndInningsConfirm.set(false)"
            class="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs"
          >
            Cancel
          </button>
          <button
            type="button"
            (click)="confirmEndInnings()"
            class="px-5 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800"
          >
            End Innings
          </button>
        </div>
      </div>
    </app-modal>

    <!-- ABANDON MATCH CONFIRMATION -->
    <app-modal [isOpen]="showAbandonConfirm()" title="Abandon Match?" (close)="showAbandonConfirm.set(false)">
      <div class="space-y-4">
        <p class="text-xs sm:text-sm text-slate-600">
          This will mark the match as <strong>Abandoned / No Result</strong>. You can provide a short reason below.
        </p>
        <input
          type="text"
          [(ngModel)]="abandonReason"
          placeholder="e.g. Rain interruption / Bad light"
          class="w-full px-3 py-2 text-xs font-semibold bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500/20"
        />
        <div class="flex justify-end gap-2">
          <button
            type="button"
            (click)="showAbandonConfirm.set(false)"
            class="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs"
          >
            Cancel
          </button>
          <button
            type="button"
            (click)="confirmAbandonMatch()"
            class="px-5 py-2 rounded-xl bg-red-600 text-white font-bold text-xs hover:bg-red-700"
          >
            Abandon Match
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
  @Output() changeBatter = new EventEmitter<{ role: 'striker' | 'non-striker'; batterId: string }>();
  @Output() editOvers = new EventEmitter<void>();
  @Output() endInnings = new EventEmitter<void>();
  @Output() abandonMatch = new EventEmitter<string>();

  readonly showWicketModal = signal(false);
  readonly showBowlerModal = signal(false);
  readonly showBatterModal = signal(false);
  readonly showCommentaryModal = signal(false);
  readonly showEndInningsConfirm = signal(false);
  readonly showAbandonConfirm = signal(false);

  selectedDismissalType: DismissalType = 'caught';
  selectedPlayerOutId: string = '';
  selectedFielderId: string = '';
  selectedNewBatterId: string = '';
  selectedWicketExtraType: ExtraType = 'none';
  selectedWicketRuns: number = 0;
  batterRoleToChange: 'striker' | 'non-striker' = 'striker';
  replacementBatterId: string = '';
  abandonReason: string = '';
  customNote: string = '';

  readonly dismissalTypes: { label: string; value: DismissalType }[] = [
    { label: 'Bowled', value: 'bowled' },
    { label: 'Caught', value: 'caught' },
    { label: 'LBW', value: 'lbw' },
    { label: 'Run Out', value: 'run-out' },
    { label: 'Stumped', value: 'stumped' },
    { label: 'Hit Wicket', value: 'hit-wicket' },
    { label: 'Retired Out', value: 'retired-out' },
    { label: 'Retired Hurt', value: 'retired-hurt' },
    { label: 'Obstructing', value: 'obstructing-the-field' }
  ];

  readonly wideRuns = [1, 2, 3, 4, 5, 6];
  readonly noBallBatRuns = [0, 1, 2, 3, 4, 5, 6];
  readonly byeRuns = [1, 2, 3, 4, 5, 6];
  readonly penaltyRuns = [1, 2, 5];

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
    const xi =
      bowlingTeamId === this.match.teamAId ? this.match.playingXI.teamA : this.match.playingXI.teamB;
    return this.allPlayers.filter((p) => p.teamId === bowlingTeamId || xi.includes(p.id));
  }

  get availableBatters(): Player[] {
    const battingTeamId = this.currentInnings.battingTeamId;
    const xi =
      battingTeamId === this.match.teamAId ? this.match.playingXI.teamA : this.match.playingXI.teamB;
    const dismissedIds = new Set([
      ...this.currentInnings.fallOfWickets.map((f) => f.playerId),
      ...this.currentInnings.battingScores.filter((b) => b.isOut).map((b) => b.playerId),
    ]);
    const battingNowIds = [this.match.currentStrikerId, this.match.currentNonStrikerId];

    const teamBatters = this.allPlayers.filter(
      (p) =>
        (p.teamId === battingTeamId || xi.includes(p.id)) &&
        !dismissedIds.has(p.id) &&
        !battingNowIds.includes(p.id)
    );
    if (teamBatters.length > 0) return teamBatters;

    // Fallback if teamId mapping isn't hydrated yet
    return this.allPlayers.filter(
      (p) => !dismissedIds.has(p.id) && !battingNowIds.includes(p.id)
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

  scoreNoBall(batRuns: number): void {
    this.ballRecorded.emit({
      matchId: this.match.id,
      runsBat: batRuns,
      runsExtra: 1,
      extraType: 'no-ball',
      isBoundaryFour: batRuns === 4,
      isBoundarySix: batRuns === 6
    });
  }

  openRetiredModal(): void {
    this.selectedPlayerOutId = this.match.currentStrikerId || '';
    this.selectedDismissalType = 'retired-hurt';
    this.selectedFielderId = '';
    this.selectedNewBatterId = '';
    this.selectedWicketExtraType = 'none';
    this.selectedWicketRuns = 0;
    this.showWicketModal.set(true);
  }

  openWicketModal(): void {
    this.selectedPlayerOutId = this.match.currentStrikerId || '';
    this.selectedDismissalType = 'caught';
    this.selectedFielderId = '';
    this.selectedNewBatterId = '';
    this.selectedWicketExtraType = 'none';
    this.selectedWicketRuns = 0;
    this.showWicketModal.set(true);
  }

  openBatterModal(): void {
    this.batterRoleToChange = 'striker';
    this.replacementBatterId = '';
    this.showBatterModal.set(true);
  }

  confirmChangeBatter(): void {
    if (this.replacementBatterId) {
      this.changeBatter.emit({
        role: this.batterRoleToChange,
        batterId: this.replacementBatterId
      });
      this.showBatterModal.set(false);
    }
  }

  confirmEndInnings(): void {
    this.showEndInningsConfirm.set(false);
    this.endInnings.emit();
  }

  confirmAbandonMatch(): void {
    const reason = this.abandonReason.trim() || 'Match abandoned / No result';
    this.abandonReason = '';
    this.showAbandonConfirm.set(false);
    this.abandonMatch.emit(reason);
  }

  isFielderRequired(): boolean {
    return (
      this.selectedDismissalType === 'caught' ||
      this.selectedDismissalType === 'run-out' ||
      this.selectedDismissalType === 'stumped'
    );
  }

  confirmWicket(): void {
    const isRetired =
      this.selectedDismissalType === 'retired-hurt' || this.selectedDismissalType === 'retired-out';
    const extraType: ExtraType = isRetired ? 'none' : this.selectedWicketExtraType;
    const rawRuns = isRetired ? 0 : Number(this.selectedWicketRuns || 0);

    let runsBat = 0;
    let runsExtra = 0;
    if (extraType === 'wide') {
      runsExtra = 1;
      runsBat = rawRuns;
    } else if (extraType === 'no-ball') {
      runsExtra = 1;
      runsBat = rawRuns;
    } else if (extraType === 'bye' || extraType === 'leg-bye') {
      runsExtra = rawRuns;
    } else {
      runsBat = rawRuns;
    }

    this.ballRecorded.emit({
      matchId: this.match.id,
      runsBat,
      runsExtra,
      extraType,
      isBoundaryFour: runsBat === 4,
      isBoundarySix: runsBat === 6,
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

