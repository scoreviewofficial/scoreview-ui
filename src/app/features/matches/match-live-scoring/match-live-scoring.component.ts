import { Component, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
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
import { getAvatarDataUrl, applyAvatarFallback } from '../../../shared/utils/avatar.util';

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
    <!-- START MATCH: SIMPLE, MOBILE-FRIENDLY 3-STEP SCREEN -->
    <div
      *ngIf="match() && showStartSteps"
      class="max-w-lg mx-auto px-1 py-4 sm:py-8 space-y-4"
    >
      <!-- Minimal Top Bar -->
      <div class="flex items-center justify-between gap-2">
        <a
          routerLink="/matches"
          class="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs sm:text-sm shadow-xs"
        >
          <app-icon name="arrow-left" [size]="16"></app-icon> Back
        </a>
        <span class="text-xs font-black px-3 py-1.5 rounded-full bg-slate-900 text-white">
          {{ match()!.totalOvers }} Overs
        </span>
      </div>

      <!-- Match Teams Header -->
      <div class="bg-slate-950 text-white rounded-3xl p-4 sm:p-5 flex items-center justify-between gap-3 shadow-lg">
        <div class="flex items-center gap-2.5 min-w-0">
          <img
            [src]="match()!.teamALogoUrl || avatar(match()!.teamAShortName || match()!.teamAName)"
            (error)="onImgError($event, match()!.teamAShortName || match()!.teamAName)"
            [alt]="match()!.teamAName"
            class="w-11 h-11 rounded-xl object-cover ring-2 ring-slate-700 shrink-0"
          />
          <span class="font-black text-base sm:text-lg truncate">{{ match()!.teamAName }}</span>
        </div>
        <span class="text-[11px] font-black px-2 py-1 rounded-lg bg-slate-800 text-slate-300 shrink-0">VS</span>
        <div class="flex items-center gap-2.5 min-w-0">
          <span class="font-black text-base sm:text-lg truncate">{{ match()!.teamBName }}</span>
          <img
            [src]="match()!.teamBLogoUrl || avatar(match()!.teamBShortName || match()!.teamBName)"
            (error)="onImgError($event, match()!.teamBShortName || match()!.teamBName)"
            [alt]="match()!.teamBName"
            class="w-11 h-11 rounded-xl object-cover ring-2 ring-slate-700 shrink-0"
          />
        </div>
      </div>

      <!-- 3 Ultra-Simple Tap Steps -->
      <div class="space-y-3">
        <!-- STEP 1: TOSS -->
        <button
          type="button"
          (click)="openTossModal()"
          class="w-full flex items-center justify-between gap-3 p-4 sm:p-5 rounded-3xl border-2 text-left transition-all active:scale-[0.98]"
          [ngClass]="match()!.toss
            ? 'bg-green-50 border-green-500'
            : 'bg-white border-blue-500 shadow-md'"
        >
          <div class="flex items-center gap-3.5 min-w-0">
            <div
              class="w-12 h-12 rounded-2xl flex items-center justify-center font-black text-xl shrink-0"
              [ngClass]="match()!.toss ? 'bg-green-600 text-white' : 'bg-blue-600 text-white'"
            >
              {{ match()!.toss ? '✓' : '1' }}
            </div>
            <div class="min-w-0">
              <p class="text-lg sm:text-xl font-black text-slate-900">Toss</p>
              <p class="text-xs sm:text-sm font-bold truncate" [ngClass]="match()!.toss ? 'text-green-700' : 'text-slate-500'">
                {{ match()!.toss ? (match()!.toss!.winnerName + ' • ' + (match()!.toss!.decision === 'bat' ? 'Bat' : 'Bowl')) : 'Tap to set' }}
              </p>
            </div>
          </div>
          <span
            class="px-4 py-2 rounded-2xl text-xs sm:text-sm font-black shrink-0"
            [ngClass]="match()!.toss ? 'bg-white text-green-700 border border-green-300' : 'bg-blue-600 text-white'"
          >
            {{ match()!.toss ? 'Edit' : 'Start →' }}
          </span>
        </button>

        <!-- STEP 2: PICK PLAYERS -->
        <button
          type="button"
          (click)="openInitModal()"
          [disabled]="!match()!.toss"
          class="w-full flex items-center justify-between gap-3 p-4 sm:p-5 rounded-3xl border-2 text-left transition-all active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed"
          [ngClass]="hasOpeners
            ? 'bg-green-50 border-green-500'
            : (match()!.toss ? 'bg-white border-amber-500 shadow-md' : 'bg-slate-50 border-slate-200')"
        >
          <div class="flex items-center gap-3.5 min-w-0">
            <div
              class="w-12 h-12 rounded-2xl flex items-center justify-center font-black text-xl shrink-0"
              [ngClass]="hasOpeners ? 'bg-green-600 text-white' : (match()!.toss ? 'bg-amber-500 text-white' : 'bg-slate-300 text-slate-600')"
            >
              {{ hasOpeners ? '✓' : '2' }}
            </div>
            <div class="min-w-0">
              <p class="text-lg sm:text-xl font-black text-slate-900">Players</p>
              <p class="text-xs sm:text-sm font-bold text-slate-500 truncate">
                2 Batters &bull; 1 Bowler
              </p>
            </div>
          </div>
          <span
            class="px-4 py-2 rounded-2xl text-xs sm:text-sm font-black shrink-0"
            [ngClass]="hasOpeners ? 'bg-white text-green-700 border border-green-300' : (match()!.toss ? 'bg-amber-500 text-white' : 'bg-slate-200 text-slate-600')"
          >
            {{ hasOpeners ? 'Edit' : 'Pick →' }}
          </span>
        </button>

        <!-- STEP 3: SCORE -->
        <div class="w-full flex items-center justify-between gap-3 p-4 sm:p-5 rounded-3xl border-2 bg-slate-50 border-slate-200">
          <div class="flex items-center gap-3.5 min-w-0">
            <div class="w-12 h-12 rounded-2xl bg-slate-300 text-slate-600 flex items-center justify-center font-black text-xl shrink-0">
              3
            </div>
            <div class="min-w-0">
              <p class="text-lg sm:text-xl font-black text-slate-700">Score</p>
              <p class="text-xs sm:text-sm font-bold text-slate-400">Opens after Step 2</p>
            </div>
          </div>
          <span class="px-3 py-1.5 rounded-2xl bg-slate-200 text-slate-600 text-xs font-black shrink-0">
            Auto
          </span>
        </div>
      </div>
    </div>

    <div class="space-y-3 pb-20 max-w-5xl mx-auto" *ngIf="match() && !showStartSteps">
      <!-- Simple Back link only (Scoreboard sits right at the top) -->
      <a
        routerLink="/matches"
        class="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-600 hover:text-green-600 transition-colors"
      >
        <app-icon name="arrow-left" [size]="16"></app-icon> Back to Matches
      </a>

      <!-- Sticky Compact Live Scoreboard Card -->
      <div class="sticky top-16 z-10 pt-1 pb-2 bg-slate-50/95 backdrop-blur-xs mb-3">
        <app-live-scoreboard [match]="match()!"></app-live-scoreboard>
      </div>

      <!-- Active Scoring Pad (Live, or Upcoming once Start Match is opened) -->
      <div *ngIf="match()!.status === 'Live' || match()!.status === 'Upcoming'" class="space-y-4">
        <!-- Over Complete prompt (clickable to open mandatory next bowler popup) -->
        <div
          *ngIf="isOverJustCompleted && !nextOverBowlerConfirmed()"
          class="bg-amber-50 border-2 border-amber-400 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900 font-bold"
        >
          <span>Over {{ currentInnings.legalBalls / 6 }} complete! You must select the next bowler to continue.</span>
          <button
            type="button"
            (click)="openNextBowlerModal()"
            class="px-4 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-xs transition-colors"
          >
            Select Bowler →
          </button>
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
    </div>

    <!-- MODALS (Available in both Start Steps and Live Scoring views) -->
    <ng-container *ngIf="match()">
      <!-- SELECT OPENERS MODAL — Visual Card Picker (Mobile-Friendly, No Dropdowns) -->
      <app-modal [isOpen]="showInitModal()" title="Pick Players" maxWidthClass="max-w-lg" (close)="showInitModal.set(false)">
        <div class="space-y-4">
          <!-- 3 Visual Step Tabs with Bat & Ball Icons -->
          <div class="grid grid-cols-3 gap-2">
            <button
              type="button"
              (click)="openerPickTab.set('striker')"
              class="p-2.5 rounded-2xl border-2 text-center transition-all"
              [ngClass]="openerPickTab() === 'striker'
                ? 'border-green-600 bg-green-50 text-green-900'
                : (initStrikerId ? 'border-green-300 bg-green-50/40 text-green-800' : 'border-slate-200 bg-white text-slate-600')"
            >
              <span class="inline-flex items-center justify-center gap-1 text-[10px] font-black uppercase">
                <img src="/images/cricket-bat.png" alt="Batter 1" class="w-4 h-4 object-contain" />
                Batter 1
              </span>
              <span class="block text-xs font-extrabold truncate mt-0.5">
                {{ getPlayerName(initStrikerId) || 'Select' }}
              </span>
            </button>

            <button
              type="button"
              (click)="openerPickTab.set('non-striker')"
              class="p-2.5 rounded-2xl border-2 text-center transition-all"
              [ngClass]="openerPickTab() === 'non-striker'
                ? 'border-blue-600 bg-blue-50 text-blue-900'
                : (initNonStrikerId ? 'border-blue-300 bg-blue-50/40 text-blue-800' : 'border-slate-200 bg-white text-slate-600')"
            >
              <span class="inline-flex items-center justify-center gap-1 text-[10px] font-black uppercase">
                <img src="/images/cricket-bat.png" alt="Batter 2" class="w-4 h-4 object-contain" />
                Batter 2
              </span>
              <span class="block text-xs font-extrabold truncate mt-0.5">
                {{ getPlayerName(initNonStrikerId) || 'Select' }}
              </span>
            </button>

            <button
              type="button"
              (click)="openerPickTab.set('bowler')"
              class="p-2.5 rounded-2xl border-2 text-center transition-all"
              [ngClass]="openerPickTab() === 'bowler'
                ? 'border-amber-500 bg-amber-50 text-amber-900'
                : (initBowlerId ? 'border-amber-300 bg-amber-50/40 text-amber-800' : 'border-slate-200 bg-white text-slate-600')"
            >
              <span class="inline-flex items-center justify-center gap-1 text-[10px] font-black uppercase">
                <img src="/images/cricket-ball.png" alt="Bowler" class="w-4 h-4 object-contain" />
                Bowler
              </span>
              <span class="block text-xs font-extrabold truncate mt-0.5">
                {{ getPlayerName(initBowlerId) || 'Select' }}
              </span>
            </button>
          </div>

          <!-- Batter 1 Cards -->
          <div *ngIf="openerPickTab() === 'striker'" class="space-y-2">
            <p class="text-xs font-black text-green-700 uppercase tracking-wider">
              {{ match()!.innings[0].battingTeamName }} — Tap Batter 1
            </p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
              <button
                *ngFor="let p of currentBattingSquad"
                type="button"
                (click)="selectOpener('striker', p.id)"
                class="flex items-center gap-3 p-3 rounded-2xl border-2 text-left transition-all active:scale-95 min-h-[56px]"
                [ngClass]="initStrikerId === p.id
                  ? 'border-green-600 bg-green-50'
                  : 'border-slate-200 bg-white hover:border-green-400'"
              >
                <img
                  [src]="p.photoUrl || avatar(p.fullName)"
                  (error)="onImgError($event, p.fullName)"
                  [alt]="p.fullName"
                  class="w-9 h-9 rounded-xl object-cover shrink-0"
                />
                <div class="min-w-0 flex-1">
                  <p class="font-extrabold text-sm text-slate-900 truncate">{{ p.fullName }}</p>
                  <p class="text-[11px] font-semibold text-slate-500">{{ p.role }}</p>
                </div>
                <span *ngIf="initStrikerId === p.id" class="w-6 h-6 rounded-full bg-green-600 text-white text-xs font-black flex items-center justify-center shrink-0">✓</span>
              </button>
            </div>
          </div>

          <!-- Batter 2 Cards -->
          <div *ngIf="openerPickTab() === 'non-striker'" class="space-y-2">
            <p class="text-xs font-black text-blue-700 uppercase tracking-wider">
              {{ match()!.innings[0].battingTeamName }} — Tap Batter 2
            </p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
              <button
                *ngFor="let p of currentBattingSquad"
                type="button"
                (click)="selectOpener('non-striker', p.id)"
                [disabled]="p.id === initStrikerId"
                class="flex items-center gap-3 p-3 rounded-2xl border-2 text-left transition-all active:scale-95 min-h-[56px] disabled:opacity-40 disabled:cursor-not-allowed"
                [ngClass]="initNonStrikerId === p.id
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-slate-200 bg-white hover:border-blue-400'"
              >
                <img
                  [src]="p.photoUrl || avatar(p.fullName)"
                  (error)="onImgError($event, p.fullName)"
                  [alt]="p.fullName"
                  class="w-9 h-9 rounded-xl object-cover shrink-0"
                />
                <div class="min-w-0 flex-1">
                  <p class="font-extrabold text-sm text-slate-900 truncate">{{ p.fullName }}</p>
                  <p class="text-[11px] font-semibold text-slate-500">
                    {{ p.id === initStrikerId ? 'Batter 1' : p.role }}
                  </p>
                </div>
                <span *ngIf="initNonStrikerId === p.id" class="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-black flex items-center justify-center shrink-0">✓</span>
              </button>
            </div>
          </div>

          <!-- Bowler Cards -->
          <div *ngIf="openerPickTab() === 'bowler'" class="space-y-2">
            <p class="text-xs font-black text-amber-700 uppercase tracking-wider">
              {{ match()!.innings[0].bowlingTeamName }} — Tap Bowler
            </p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
              <button
                *ngFor="let p of currentBowlingSquad"
                type="button"
                (click)="selectOpener('bowler', p.id)"
                class="flex items-center gap-3 p-3 rounded-2xl border-2 text-left transition-all active:scale-95 min-h-[56px]"
                [ngClass]="initBowlerId === p.id
                  ? 'border-amber-500 bg-amber-50'
                  : 'border-slate-200 bg-white hover:border-amber-400'"
              >
                <img
                  [src]="p.photoUrl || avatar(p.fullName)"
                  (error)="onImgError($event, p.fullName)"
                  [alt]="p.fullName"
                  class="w-9 h-9 rounded-xl object-cover shrink-0"
                />
                <div class="min-w-0 flex-1">
                  <p class="font-extrabold text-sm text-slate-900 truncate">{{ p.fullName }}</p>
                  <p class="text-[11px] font-semibold text-slate-500">{{ p.bowlingStyle }}</p>
                </div>
                <span *ngIf="initBowlerId === p.id" class="w-6 h-6 rounded-full bg-amber-500 text-white text-xs font-black flex items-center justify-center shrink-0">✓</span>
              </button>
            </div>
          </div>

          <div class="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              (click)="showInitModal.set(false)"
              class="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs"
            >
              Cancel
            </button>
            <button
              type="button"
              (click)="confirmOpeners()"
              [disabled]="!initStrikerId || !initNonStrikerId || !initBowlerId"
              class="flex-1 sm:flex-none px-6 py-3 rounded-xl bg-green-600 hover:bg-green-700 text-white font-black text-sm disabled:opacity-40 shadow-md"
            >
              Start Match →
            </button>
          </div>
        </div>
      </app-modal>

      <!-- SECOND INNINGS OPENERS MODAL — Visual Card Picker (No Dropdowns) -->
      <app-modal [isOpen]="showSecondInningsModal()" title="Start 2nd Innings — Pick Players" maxWidthClass="max-w-lg" (close)="showSecondInningsModal.set(false)">
        <div class="space-y-4">
          <div class="p-3 rounded-2xl bg-green-50 border border-green-200 text-xs sm:text-sm text-green-900 font-bold text-center">
            Target for <strong>{{ match()!.innings[1].battingTeamName }}</strong>:
            <strong class="text-base">{{ match()!.innings[0].totalRuns + 1 }} runs</strong> in {{ match()!.totalOvers }} overs
          </div>

          <!-- 3 Visual Step Tabs with Bat & Ball Icons -->
          <div class="grid grid-cols-3 gap-2">
            <button
              type="button"
              (click)="inn2PickTab.set('striker')"
              class="p-2.5 rounded-2xl border-2 text-center transition-all"
              [ngClass]="inn2PickTab() === 'striker'
                ? 'border-green-600 bg-green-50 text-green-900'
                : (inn2StrikerId ? 'border-green-300 bg-green-50/40 text-green-800' : 'border-slate-200 bg-white text-slate-600')"
            >
              <span class="inline-flex items-center justify-center gap-1 text-[10px] font-black uppercase">
                <img src="/images/cricket-bat.png" alt="Batter 1" class="w-4 h-4 object-contain" />
                Batter 1
              </span>
              <span class="block text-xs font-extrabold truncate mt-0.5">
                {{ getPlayerName(inn2StrikerId) || 'Select' }}
              </span>
            </button>

            <button
              type="button"
              (click)="inn2PickTab.set('non-striker')"
              class="p-2.5 rounded-2xl border-2 text-center transition-all"
              [ngClass]="inn2PickTab() === 'non-striker'
                ? 'border-blue-600 bg-blue-50 text-blue-900'
                : (inn2NonStrikerId ? 'border-blue-300 bg-blue-50/40 text-blue-800' : 'border-slate-200 bg-white text-slate-600')"
            >
              <span class="inline-flex items-center justify-center gap-1 text-[10px] font-black uppercase">
                <img src="/images/cricket-bat.png" alt="Batter 2" class="w-4 h-4 object-contain" />
                Batter 2
              </span>
              <span class="block text-xs font-extrabold truncate mt-0.5">
                {{ getPlayerName(inn2NonStrikerId) || 'Select' }}
              </span>
            </button>

            <button
              type="button"
              (click)="inn2PickTab.set('bowler')"
              class="p-2.5 rounded-2xl border-2 text-center transition-all"
              [ngClass]="inn2PickTab() === 'bowler'
                ? 'border-amber-500 bg-amber-50 text-amber-900'
                : (inn2BowlerId ? 'border-amber-300 bg-amber-50/40 text-amber-800' : 'border-slate-200 bg-white text-slate-600')"
            >
              <span class="inline-flex items-center justify-center gap-1 text-[10px] font-black uppercase">
                <img src="/images/cricket-ball.png" alt="Bowler" class="w-4 h-4 object-contain" />
                Bowler
              </span>
              <span class="block text-xs font-extrabold truncate mt-0.5">
                {{ getPlayerName(inn2BowlerId) || 'Select' }}
              </span>
            </button>
          </div>

          <!-- Batter 1 Cards -->
          <div *ngIf="inn2PickTab() === 'striker'" class="space-y-2">
            <p class="text-xs font-black text-green-700 uppercase tracking-wider">
              {{ match()!.innings[1].battingTeamName }} — Tap Batter 1
            </p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
              <button
                *ngFor="let p of secondInningsBattingSquad"
                type="button"
                (click)="selectInn2Opener('striker', p.id)"
                class="flex items-center gap-3 p-3 rounded-2xl border-2 text-left transition-all active:scale-95 min-h-[56px]"
                [ngClass]="inn2StrikerId === p.id
                  ? 'border-green-600 bg-green-50'
                  : 'border-slate-200 bg-white hover:border-green-400'"
              >
                <img
                  [src]="p.photoUrl || avatar(p.fullName)"
                  (error)="onImgError($event, p.fullName)"
                  [alt]="p.fullName"
                  class="w-9 h-9 rounded-xl object-cover shrink-0"
                />
                <div class="min-w-0 flex-1">
                  <p class="font-extrabold text-sm text-slate-900 truncate">{{ p.fullName }}</p>
                  <p class="text-[11px] font-semibold text-slate-500">{{ p.role }}</p>
                </div>
                <span *ngIf="inn2StrikerId === p.id" class="w-6 h-6 rounded-full bg-green-600 text-white text-xs font-black flex items-center justify-center shrink-0">✓</span>
              </button>
            </div>
          </div>

          <!-- Batter 2 Cards -->
          <div *ngIf="inn2PickTab() === 'non-striker'" class="space-y-2">
            <p class="text-xs font-black text-blue-700 uppercase tracking-wider">
              {{ match()!.innings[1].battingTeamName }} — Tap Batter 2
            </p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
              <button
                *ngFor="let p of secondInningsBattingSquad"
                type="button"
                (click)="selectInn2Opener('non-striker', p.id)"
                [disabled]="p.id === inn2StrikerId"
                class="flex items-center gap-3 p-3 rounded-2xl border-2 text-left transition-all active:scale-95 min-h-[56px] disabled:opacity-40 disabled:cursor-not-allowed"
                [ngClass]="inn2NonStrikerId === p.id
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-slate-200 bg-white hover:border-blue-400'"
              >
                <img
                  [src]="p.photoUrl || avatar(p.fullName)"
                  (error)="onImgError($event, p.fullName)"
                  [alt]="p.fullName"
                  class="w-9 h-9 rounded-xl object-cover shrink-0"
                />
                <div class="min-w-0 flex-1">
                  <p class="font-extrabold text-sm text-slate-900 truncate">{{ p.fullName }}</p>
                  <p class="text-[11px] font-semibold text-slate-500">
                    {{ p.id === inn2StrikerId ? 'Batter 1' : p.role }}
                  </p>
                </div>
                <span *ngIf="inn2NonStrikerId === p.id" class="w-6 h-6 rounded-full bg-blue-600 text-white text-xs font-black flex items-center justify-center shrink-0">✓</span>
              </button>
            </div>
          </div>

          <!-- Bowler Cards -->
          <div *ngIf="inn2PickTab() === 'bowler'" class="space-y-2">
            <p class="text-xs font-black text-amber-700 uppercase tracking-wider">
              {{ match()!.innings[1].bowlingTeamName }} — Tap Bowler
            </p>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-60 overflow-y-auto pr-1">
              <button
                *ngFor="let p of secondInningsBowlingSquad"
                type="button"
                (click)="selectInn2Opener('bowler', p.id)"
                class="flex items-center gap-3 p-3 rounded-2xl border-2 text-left transition-all active:scale-95 min-h-[56px]"
                [ngClass]="inn2BowlerId === p.id
                  ? 'border-amber-500 bg-amber-50'
                  : 'border-slate-200 bg-white hover:border-amber-400'"
              >
                <img
                  [src]="p.photoUrl || avatar(p.fullName)"
                  (error)="onImgError($event, p.fullName)"
                  [alt]="p.fullName"
                  class="w-9 h-9 rounded-xl object-cover shrink-0"
                />
                <div class="min-w-0 flex-1">
                  <p class="font-extrabold text-sm text-slate-900 truncate">{{ p.fullName }}</p>
                  <p class="text-[11px] font-semibold text-slate-500">{{ p.bowlingStyle }}</p>
                </div>
                <span *ngIf="inn2BowlerId === p.id" class="w-6 h-6 rounded-full bg-amber-500 text-white text-xs font-black flex items-center justify-center shrink-0">✓</span>
              </button>
            </div>
          </div>

          <div class="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              (click)="showSecondInningsModal.set(false)"
              class="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-bold text-xs"
            >
              Cancel
            </button>
            <button
              type="button"
              (click)="confirmSecondInnings()"
              [disabled]="!inn2StrikerId || !inn2NonStrikerId || !inn2BowlerId"
              class="flex-1 sm:flex-none px-6 py-3 rounded-xl bg-green-600 hover:bg-green-700 text-white font-black text-sm disabled:opacity-40 shadow-md"
            >
              Start 2nd Innings →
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

      <!-- MANDATORY OVER COMPLETE — SELECT NEXT BOWLER DIALOG (Cannot be skipped) -->
      <div
        *ngIf="showNextBowlerModal()"
        class="fixed inset-0 z-[60] bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4"
      >
        <div class="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden">
          <div class="px-6 py-4 bg-amber-50 border-b border-amber-200">
            <p class="text-[11px] font-black uppercase tracking-widest text-amber-700">Mandatory Step</p>
            <h3 class="text-lg sm:text-xl font-black text-slate-900">
              Over {{ completedOverNumber }} Complete — Choose Next Bowler
            </h3>
          </div>

          <div class="p-6 space-y-4">
            <p class="text-xs sm:text-sm font-semibold text-slate-600">
              Score: <strong class="text-slate-900">{{ currentInnings.totalRuns }}/{{ currentInnings.wickets }}</strong> ({{ currentInnings.overs }} ov).
              You must pick a bowler for <strong>Over {{ completedOverNumber + 1 }}</strong> to continue scoring.
            </p>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
              <button
                *ngFor="let b of currentBowlingSquad"
                type="button"
                (click)="nextBowlerId = b.id"
                [disabled]="b.id === lastBowlerId && currentBowlingSquad.length > 1"
                class="p-3.5 rounded-2xl border-2 text-left flex items-center justify-between gap-2 transition-all"
                [ngClass]="{
                  'opacity-45 cursor-not-allowed bg-slate-100 border-slate-200': b.id === lastBowlerId && currentBowlingSquad.length > 1,
                  'border-green-600 bg-green-50': nextBowlerId === b.id,
                  'border-slate-200 hover:border-green-400 hover:bg-green-50/40': nextBowlerId !== b.id && !(b.id === lastBowlerId && currentBowlingSquad.length > 1)
                }"
              >
                <div class="min-w-0">
                  <p class="font-extrabold text-sm text-slate-900 truncate">{{ b.fullName }}</p>
                  <p class="text-[11px] text-slate-500 truncate">{{ b.bowlingStyle }}</p>
                </div>
                <div class="text-right shrink-0">
                  <span *ngIf="b.id === lastBowlerId" class="text-[10px] font-bold text-amber-700 block">Just Bowled</span>
                  <span *ngIf="getBowlerSummary(b.id)" class="text-[10px] font-bold text-slate-600 block">
                    {{ getBowlerSummary(b.id) }}
                  </span>
                </div>
              </button>
            </div>

            <button
              type="button"
              (click)="confirmNextBowler()"
              [disabled]="!nextBowlerId"
              class="w-full py-3.5 rounded-2xl bg-green-600 hover:bg-green-700 disabled:opacity-40 text-white font-black text-sm sm:text-base shadow-md transition-all"
            >
              Start Over {{ completedOverNumber + 1 }} →
            </button>
          </div>
        </div>
      </div>
    </ng-container>
  `
})
export class MatchLiveScoringComponent implements OnInit {
  private readonly matchService = inject(MatchService);
  private readonly scoringService = inject(ScoringService);
  private readonly playerService = inject(PlayerService);
  readonly route = inject(ActivatedRoute);
  private readonly toast = inject(ToastService);
  private readonly platformId = inject(PLATFORM_ID);
  readonly avatar = getAvatarDataUrl;
  readonly onImgError = applyAvatarFallback;

  readonly match = signal<Match | null>(null);
  readonly showInitModal = signal(false);
  readonly showSecondInningsModal = signal(false);
  readonly showTossModal = signal(false);
  readonly showOversModal = signal(false);
  readonly showNextBowlerModal = signal(false);
  readonly nextOverBowlerConfirmed = signal(false);
  readonly editingTossInSetup = signal(false);
  readonly openerPickTab = signal<'striker' | 'non-striker' | 'bowler'>('striker');
  readonly inn2PickTab = signal<'striker' | 'non-striker' | 'bowler'>('striker');

  setupTossWinnerId = '';
  setupTossDecision: 'bat' | 'bowl' = 'bat';

  initStrikerId = '';
  initNonStrikerId = '';
  initBowlerId = '';

  inn2StrikerId = '';
  inn2NonStrikerId = '';
  inn2BowlerId = '';

  tossWinnerId = '';
  tossDecision: 'bat' | 'bowl' = 'bat';
  editedOvers = 20;
  nextBowlerId = '';
  lastBowlerId = '';
  completedOverNumber = 0;

  get allPlayers(): Player[] {
    return this.playerService.players();
  }

  get currentInnings() {
    const m = this.match()!;
    return m.innings[m.currentInningsNumber - 1];
  }

  get hasOpeners(): boolean {
    const m = this.match();
    return !!(m && m.currentStrikerId && m.currentNonStrikerId && m.currentBowlerId);
  }

  get showStartSteps(): boolean {
    const m = this.match();
    if (!m) return false;
    if (m.currentInningsNumber !== 1) return false;
    if (m.status === 'Completed' || m.status === 'Abandoned' || m.status === 'Innings Break') {
      return false;
    }
    const inn = m.innings[0];
    return inn.ballEvents.length === 0 && (!m.toss || !this.hasOpeners);
  }

  startEditTossInSetup(): void {
    const m = this.match();
    if (!m) return;
    this.setupTossWinnerId = m.toss?.winnerId || m.teamAId;
    this.setupTossDecision = m.toss?.decision || 'bat';
    this.editingTossInSetup.set(true);
  }

  saveFullscreenToss(): void {
    const m = this.match();
    if (!m || !this.setupTossWinnerId) return;
    this.scoringService
      .updateToss(m.id, this.setupTossWinnerId, this.setupTossDecision)
      .subscribe((updated) => {
        this.match.set({ ...updated });
        this.editingTossInSetup.set(false);
        this.prefillOpeners();
        this.toast.show('Toss saved! Select opening players to start scoring.', 'success');
      });
  }

  get isOverJustCompleted(): boolean {
    const inn = this.currentInnings;
    return inn.legalBalls > 0 && inn.legalBalls % 6 === 0 && !inn.isCompleted;
  }

  private getSquadForTeam(teamId: string): Player[] {
    const m = this.match();
    if (!m) return [];
    const xi = teamId === m.teamAId ? m.playingXI.teamA : m.playingXI.teamB;
    const filtered = this.allPlayers.filter((p) => p.teamId === teamId || xi.includes(p.id));
    if (filtered.length > 0) return filtered;

    // Fallback: if teamId mapping isn't hydrated yet, show any loaded players so user is never trapped
    return this.allPlayers;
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
    if (isPlatformBrowser(this.platformId)) {
      this.playerService.getPlayers().subscribe({ error: () => {} });
    }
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
    // Keep Batter 1, Batter 2, and Bowler unselected until the user taps a player
    const m = this.match();
    if (!m) return;
    if (!m.currentStrikerId) this.initStrikerId = '';
    if (!m.currentNonStrikerId) this.initNonStrikerId = '';
    if (!m.currentBowlerId) this.initBowlerId = '';
  }

  openInitModal(preserveExisting = false): void {
    const m = this.match();
    if (preserveExisting && m) {
      this.initStrikerId = m.currentStrikerId || '';
      this.initNonStrikerId = m.currentNonStrikerId || '';
      this.initBowlerId = m.currentBowlerId || '';
      if (!this.initStrikerId) {
        this.openerPickTab.set('striker');
      } else if (!this.initNonStrikerId) {
        this.openerPickTab.set('non-striker');
      } else {
        this.openerPickTab.set('bowler');
      }
    } else {
      this.initStrikerId = '';
      this.initNonStrikerId = '';
      this.initBowlerId = '';
      this.openerPickTab.set('striker');
    }
    this.playerService.getPlayers().subscribe({ error: () => {} });
    this.showInitModal.set(true);
  }

  getPlayerName(id: string): string {
    if (!id) return '';
    return this.allPlayers.find((p) => p.id === id)?.fullName || '';
  }

  selectOpener(role: 'striker' | 'non-striker' | 'bowler', id: string): void {
    if (role === 'striker') {
      this.initStrikerId = id;
      if (this.initNonStrikerId === id) this.initNonStrikerId = '';
      this.openerPickTab.set('non-striker');
    } else if (role === 'non-striker') {
      if (id === this.initStrikerId) return;
      this.initNonStrikerId = id;
      this.openerPickTab.set('bowler');
    } else {
      this.initBowlerId = id;
    }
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
    // Start unselected — user picks Batter 1, Batter 2, and Bowler explicitly from API list
    this.inn2StrikerId = '';
    this.inn2NonStrikerId = '';
    this.inn2BowlerId = '';
    this.inn2PickTab.set('striker');
    this.playerService.getPlayers().subscribe({ error: () => {} });
    this.showSecondInningsModal.set(true);
  }

  selectInn2Opener(role: 'striker' | 'non-striker' | 'bowler', id: string): void {
    if (role === 'striker') {
      this.inn2StrikerId = id;
      if (this.inn2NonStrikerId === id) this.inn2NonStrikerId = '';
      this.inn2PickTab.set('non-striker');
    } else if (role === 'non-striker') {
      if (id === this.inn2StrikerId) return;
      this.inn2NonStrikerId = id;
      this.inn2PickTab.set('bowler');
    } else {
      this.inn2BowlerId = id;
    }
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

  getBowlerSummary(bowlerId: string): string {
    const stats = this.currentInnings.bowlingScores.find((b) => b.playerId === bowlerId);
    if (!stats || (stats.balls === 0 && stats.runs === 0 && stats.wickets === 0)) return '';
    return `${stats.wickets}-${stats.runs} (${stats.overs})`;
  }

  openNextBowlerModal(): void {
    const m = this.match();
    if (!m) return;
    this.completedOverNumber = Math.floor(this.currentInnings.legalBalls / 6);
    this.lastBowlerId = m.currentBowlerId || '';
    if (this.currentBowlingSquad.length === 0 && isPlatformBrowser(this.platformId)) {
      this.playerService.getPlayers().subscribe({
        next: () => {
          if (!this.nextBowlerId) {
            const c = this.currentBowlingSquad.find((b) => b.id !== this.lastBowlerId) || this.currentBowlingSquad[0];
            this.nextBowlerId = c?.id || '';
          }
        },
        error: () => {},
      });
    }
    const candidate = this.currentBowlingSquad.find((b) => b.id !== this.lastBowlerId) || this.currentBowlingSquad[0];
    this.nextBowlerId = candidate?.id || '';
    this.showNextBowlerModal.set(true);
  }

  confirmNextBowler(): void {
    const m = this.match();
    if (!m || !this.nextBowlerId) return;
    this.scoringService.changeBowler(m.id, this.nextBowlerId).subscribe((updated) => {
      this.match.set({ ...updated });
      this.nextOverBowlerConfirmed.set(true);
      this.showNextBowlerModal.set(false);
      this.toast.show(`Bowler updated for Over ${this.completedOverNumber + 1}!`, 'success');
    });
  }

  onRecordBall(payload: RecordBallPayload): void {
    const m = this.match();
    if (!m || !m.currentStrikerId || !m.currentNonStrikerId || !m.currentBowlerId) {
      if (m && m.currentStrikerId && !m.currentNonStrikerId && m.currentBowlerId) {
        this.toast.show('Please pick the Non-Striker to continue scoring.', 'info');
      } else if (m && m.currentStrikerId && m.currentNonStrikerId && !m.currentBowlerId) {
        this.toast.show('Please pick the Bowler to continue scoring.', 'info');
      } else {
        this.toast.show('Select opening batters & bowler first to record runs.', 'info');
      }
      this.openInitModal(true);
      return;
    }

    // If an over just ended and scorer hasn't picked the next bowler yet, prompt first
    if (this.isOverJustCompleted && !this.nextOverBowlerConfirmed()) {
      this.toast.show('Over complete! Please select the next bowler first.', 'info');
      this.openNextBowlerModal();
      return;
    }

    const prevMatchSnapshot = JSON.parse(JSON.stringify(m)) as Match;
    const prevInn = m.innings[m.currentInningsNumber - 1];
    const prevLegalBalls = prevInn.legalBalls;
    const prevBowlerId = m.currentBowlerId;
    const prevBowlerConfirmed = this.nextOverBowlerConfirmed();

    const applyLocalEffects = (updatedMatch: Match) => {
      this.match.set(updatedMatch);
      const updatedInn = updatedMatch.innings[updatedMatch.currentInningsNumber - 1];
      const isLegalDelivered = updatedInn.legalBalls > prevLegalBalls;
      if (isLegalDelivered) {
        this.nextOverBowlerConfirmed.set(false);
      }

      if (payload.isWicket) {
        this.toast.show('WICKET recorded!', 'error');
      } else if (payload.isBoundarySix || payload.runsBat === 6) {
        this.toast.show('SIX! Massive hit!', 'success');
      } else if (payload.isBoundaryFour || payload.runsBat === 4) {
        this.toast.show('FOUR! Pierced the gap!', 'success');
      }

      if (updatedMatch.status === 'Completed' || updatedMatch.status === 'Innings Break' || updatedMatch.status === 'Abandoned') {
        this.showNextBowlerModal.set(false);
      }

      const overJustFinished =
        isLegalDelivered &&
        updatedInn.legalBalls % 6 === 0 &&
        !updatedInn.isCompleted &&
        updatedMatch.status === 'Live';

      if (overJustFinished) {
        this.completedOverNumber = Math.floor(updatedInn.legalBalls / 6);
        this.lastBowlerId = prevBowlerId || '';
        if (this.currentBowlingSquad.length === 0 && isPlatformBrowser(this.platformId)) {
          this.playerService.getPlayers().subscribe({
            next: () => {
              if (!this.nextBowlerId) {
                const c = this.currentBowlingSquad.find((b) => b.id !== this.lastBowlerId) || this.currentBowlingSquad[0];
                this.nextBowlerId = c?.id || '';
              }
            },
            error: () => {},
          });
        }
        const nextCandidate =
          this.currentBowlingSquad.find((b) => b.id !== this.lastBowlerId) || this.currentBowlingSquad[0];
        this.nextBowlerId = nextCandidate?.id || '';
        this.showNextBowlerModal.set(true);
      }
    };

    this.scoringService.recordBall(payload, applyLocalEffects, m).subscribe({
      next: (reconciledMatch) => {
        // Silently reconcile UI with server's authoritative scoreboard response
        this.match.set(reconciledMatch);
      },
      error: (err) => {
        // Roll back optimistic UI on API failure
        this.match.set(prevMatchSnapshot);
        this.nextOverBowlerConfirmed.set(prevBowlerConfirmed);
        this.showNextBowlerModal.set(false);
        this.toast.show(
          err?.error?.message || err?.error?.exception || 'Failed to save ball. Score reverted.',
          'error'
        );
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
      this.nextOverBowlerConfirmed.set(true);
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
