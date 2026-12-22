import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, ActivatedRoute } from '@angular/router';
import { PlayerService } from '../../../core/services/player.service';
import { MatchService } from '../../../core/services/match.service';
import { AuthService } from '../../../core/services/auth.service';
import { Player } from '../../../core/models/player.model';
import { Match } from '../../../core/models/match.model';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { getAvatarDataUrl, applyAvatarFallback } from '../../../shared/utils/avatar.util';

@Component({
  selector: 'app-player-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, IconComponent],
  template: `
    <div class="space-y-6 pb-12" *ngIf="player()">
      <!-- Player Hero Card -->
      <div class="bg-white rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden">
        <div class="h-28 sm:h-36 bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 relative">
          <div class="absolute top-4 right-4 flex items-center gap-2" *ngIf="isSuperAdmin()">
            <a
              [routerLink]="['/players', player()!.id, 'edit']"
              class="px-3.5 py-1.5 rounded-xl bg-white/90 hover:bg-white text-slate-800 font-bold text-xs backdrop-blur-xs flex items-center gap-1.5 shadow-sm transition-all"
            >
              <app-icon name="edit" [size]="14"></app-icon> Edit Profile
            </a>
          </div>
        </div>

        <div class="px-6 pb-6 pt-0 relative flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div class="flex items-end gap-4 -mt-12 sm:-mt-14">
            <div class="relative">
              <img
                [src]="player()!.photoUrl || avatar(player()!.fullName)"
                (error)="onImgError($event, player()!.fullName)"
                alt="{{ player()!.fullName }}"
                class="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl object-cover ring-4 ring-white shadow-xl bg-white"
              />
              <span
                *ngIf="player()!.jerseyNumber"
                class="absolute -bottom-1.5 -right-1.5 px-2 py-0.5 rounded-lg bg-slate-900 text-white font-black text-xs shadow-md"
              >
                #{{ player()!.jerseyNumber }}
              </span>
            </div>

            <div class="mb-1">
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-green-50 text-green-700 border border-green-200">
                  {{ player()!.role }}
                </span>
                <span *ngIf="player()!.isCaptain" class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                  Captain
                </span>
                <span *ngIf="player()!.isViceCaptain" class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                  Vice-Captain
                </span>
                <span *ngIf="player()!.isWicketKeeper" class="px-2 py-0.5 rounded-full text-[11px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                  Wicketkeeper
                </span>
              </div>
              <h1 class="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-1">
                {{ player()!.fullName }}
              </h1>
              <p class="text-xs font-semibold text-slate-500">
                {{ player()!.teamName || 'Free Agent' }} &bull; {{ player()!.city }} &bull; {{ player()!.battingStyle }}
              </p>
            </div>
          </div>

          <!-- Quick Stat Metrics -->
          <div class="flex items-center gap-2 bg-slate-50 p-2 rounded-2xl border border-slate-100 self-start sm:self-auto">
            <div class="px-3 text-center">
              <span class="text-[10px] text-slate-400 font-bold uppercase block">Matches</span>
              <span class="font-extrabold text-sm text-slate-900">{{ player()!.battingStats.matches }}</span>
            </div>
            <div class="px-3 text-center border-l border-slate-200">
              <span class="text-[10px] text-green-600 font-bold uppercase block">Runs</span>
              <span class="font-extrabold text-sm text-green-600">{{ player()!.battingStats.runs }}</span>
            </div>
            <div class="px-3 text-center border-l border-slate-200">
              <span class="text-[10px] text-blue-600 font-bold uppercase block">Wickets</span>
              <span class="font-extrabold text-sm text-blue-600">{{ player()!.bowlingStats.wickets }}</span>
            </div>
            <div class="px-3 text-center border-l border-slate-200">
              <span class="text-[10px] text-slate-400 font-bold uppercase block">Bat Avg</span>
              <span class="font-extrabold text-sm text-slate-900">{{ player()!.battingStats.average }}</span>
            </div>
          </div>
        </div>

        <!-- Navigation Tabs -->
        <div class="px-6 border-t border-slate-100 flex items-center gap-6 overflow-x-auto text-xs sm:text-sm font-bold">
          <button
            *ngFor="let tab of tabs"
            (click)="activeTab.set(tab.id)"
            class="py-3 border-b-2 whitespace-nowrap transition-colors"
            [ngClass]="{
              'border-green-600 text-green-600': activeTab() === tab.id,
              'border-transparent text-slate-500 hover:text-slate-800': activeTab() !== tab.id
            }"
          >
            {{ tab.label }}
          </button>
        </div>
      </div>

      <!-- Tab 1: Profile -->
      <div *ngIf="activeTab() === 'profile'" class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
          <h3 class="font-extrabold text-base text-slate-900">Cricket Attributes</h3>
          <div class="grid grid-cols-2 gap-4 text-xs">
            <div class="p-3 bg-slate-50 rounded-2xl">
              <span class="text-slate-400 uppercase text-[10px] font-bold block">Role</span>
              <span class="font-extrabold text-slate-900 text-sm mt-0.5 block">{{ player()!.role }}</span>
            </div>
            <div class="p-3 bg-slate-50 rounded-2xl">
              <span class="text-slate-400 uppercase text-[10px] font-bold block">Jersey</span>
              <span class="font-extrabold text-slate-900 text-sm mt-0.5 block">#{{ player()!.jerseyNumber || '-' }}</span>
            </div>
            <div class="p-3 bg-slate-50 rounded-2xl">
              <span class="text-slate-400 uppercase text-[10px] font-bold block">Batting Style</span>
              <span class="font-extrabold text-slate-900 text-sm mt-0.5 block">{{ player()!.battingStyle }}</span>
            </div>
            <div class="p-3 bg-slate-50 rounded-2xl">
              <span class="text-slate-400 uppercase text-[10px] font-bold block">Bowling Style</span>
              <span class="font-extrabold text-slate-900 text-sm mt-0.5 block">{{ player()!.bowlingStyle }}</span>
            </div>
          </div>
        </div>

        <div class="bg-white p-6 rounded-3xl border border-slate-200/80 shadow-xs space-y-4">
          <h3 class="font-extrabold text-base text-slate-900">Personal Information</h3>
          <div class="grid grid-cols-2 gap-4 text-xs">
            <div class="p-3 bg-slate-50 rounded-2xl">
              <span class="text-slate-400 uppercase text-[10px] font-bold block">City</span>
              <span class="font-extrabold text-slate-900 text-sm mt-0.5 block">{{ player()!.city }}</span>
            </div>
            <div class="p-3 bg-slate-50 rounded-2xl">
              <span class="text-slate-400 uppercase text-[10px] font-bold block">Date of Birth</span>
              <span class="font-extrabold text-slate-900 text-sm mt-0.5 block">{{ player()!.dateOfBirth || 'N/A' }}</span>
            </div>
            <div class="p-3 bg-slate-50 rounded-2xl">
              <span class="text-slate-400 uppercase text-[10px] font-bold block">Gender</span>
              <span class="font-extrabold text-slate-900 text-sm mt-0.5 block">{{ player()!.gender || 'Male' }}</span>
            </div>
            <div class="p-3 bg-slate-50 rounded-2xl">
              <span class="text-slate-400 uppercase text-[10px] font-bold block">Current Team</span>
              <span class="font-extrabold text-slate-900 text-sm mt-0.5 block">{{ player()!.teamName || 'Free Agent' }}</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Tab 2: Batting Stats -->
      <div *ngIf="activeTab() === 'batting'" class="space-y-6">
        <div class="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div class="bg-white p-4 rounded-2xl border border-slate-200 text-center">
            <span class="text-slate-400 font-bold uppercase text-[10px]">Innings</span>
            <p class="text-2xl font-black text-slate-900 mt-1">{{ player()!.battingStats.innings }}</p>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 text-center">
            <span class="text-green-600 font-bold uppercase text-[10px]">Runs</span>
            <p class="text-2xl font-black text-green-600 mt-1">{{ player()!.battingStats.runs }}</p>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 text-center">
            <span class="text-slate-400 font-bold uppercase text-[10px]">Highest Score</span>
            <p class="text-2xl font-black text-slate-900 mt-1">{{ player()!.battingStats.highestScore }}</p>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 text-center">
            <span class="text-slate-400 font-bold uppercase text-[10px]">Average</span>
            <p class="text-2xl font-black text-slate-900 mt-1">{{ player()!.battingStats.average }}</p>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 text-center">
            <span class="text-slate-400 font-bold uppercase text-[10px]">Strike Rate</span>
            <p class="text-2xl font-black text-slate-900 mt-1">{{ player()!.battingStats.strikeRate }}</p>
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div class="bg-white p-4 rounded-2xl border border-slate-200 text-center">
            <span class="text-slate-400 font-bold uppercase text-[10px]">Fifties (50s)</span>
            <p class="text-2xl font-black text-slate-800 mt-1">{{ player()!.battingStats.fifties }}</p>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 text-center">
            <span class="text-slate-400 font-bold uppercase text-[10px]">Hundreds (100s)</span>
            <p class="text-2xl font-black text-slate-800 mt-1">{{ player()!.battingStats.hundreds }}</p>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 text-center">
            <span class="text-slate-400 font-bold uppercase text-[10px]">Fours (4s)</span>
            <p class="text-2xl font-black text-blue-600 mt-1">{{ player()!.battingStats.fours }}</p>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 text-center">
            <span class="text-slate-400 font-bold uppercase text-[10px]">Sixes (6s)</span>
            <p class="text-2xl font-black text-purple-600 mt-1">{{ player()!.battingStats.sixes }}</p>
          </div>
        </div>
      </div>

      <!-- Tab 3: Bowling Stats -->
      <div *ngIf="activeTab() === 'bowling'" class="space-y-6">
        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div class="bg-white p-4 rounded-2xl border border-slate-200 text-center">
            <span class="text-slate-400 font-bold uppercase text-[10px]">Overs</span>
            <p class="text-2xl font-black text-slate-900 mt-1">{{ player()!.bowlingStats.overs }}</p>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 text-center">
            <span class="text-blue-600 font-bold uppercase text-[10px]">Wickets</span>
            <p class="text-2xl font-black text-blue-600 mt-1">{{ player()!.bowlingStats.wickets }}</p>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 text-center">
            <span class="text-slate-400 font-bold uppercase text-[10px]">Economy</span>
            <p class="text-2xl font-black text-slate-900 mt-1">{{ player()!.bowlingStats.economy }}</p>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 text-center">
            <span class="text-slate-400 font-bold uppercase text-[10px]">Best Bowling</span>
            <p class="text-2xl font-black text-slate-900 mt-1">{{ player()!.bowlingStats.bestBowling }}</p>
          </div>
        </div>

        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div class="bg-white p-4 rounded-2xl border border-slate-200 text-center">
            <span class="text-slate-400 font-bold uppercase text-[10px]">Maidens</span>
            <p class="text-2xl font-black text-slate-800 mt-1">{{ player()!.bowlingStats.maidens }}</p>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 text-center">
            <span class="text-slate-400 font-bold uppercase text-[10px]">Runs Conceded</span>
            <p class="text-2xl font-black text-slate-800 mt-1">{{ player()!.bowlingStats.runsConceded }}</p>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 text-center">
            <span class="text-slate-400 font-bold uppercase text-[10px]">Average</span>
            <p class="text-2xl font-black text-slate-800 mt-1">{{ player()!.bowlingStats.average }}</p>
          </div>
          <div class="bg-white p-4 rounded-2xl border border-slate-200 text-center">
            <span class="text-slate-400 font-bold uppercase text-[10px]">5-Wicket Hauls</span>
            <p class="text-2xl font-black text-green-700 mt-1">{{ player()!.bowlingStats.fiveWicketHauls }}</p>
          </div>
        </div>
      </div>

      <!-- Tab 4: Fielding Stats -->
      <div *ngIf="activeTab() === 'fielding'" class="space-y-6">
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div class="bg-white p-5 rounded-3xl border border-slate-200 text-center">
            <span class="text-slate-400 font-bold uppercase text-xs">Catches</span>
            <p class="text-3xl font-black text-slate-900 mt-1">{{ player()!.fieldingStats.catches }}</p>
          </div>
          <div class="bg-white p-5 rounded-3xl border border-slate-200 text-center">
            <span class="text-slate-400 font-bold uppercase text-xs">Run-Outs</span>
            <p class="text-3xl font-black text-slate-900 mt-1">{{ player()!.fieldingStats.runOuts }}</p>
          </div>
          <div class="bg-white p-5 rounded-3xl border border-slate-200 text-center">
            <span class="text-slate-400 font-bold uppercase text-xs">Stumpings</span>
            <p class="text-3xl font-black text-purple-600 mt-1">{{ player()!.fieldingStats.stumpings }}</p>
          </div>
        </div>
      </div>

      <!-- Tab 5: Match History -->
      <div *ngIf="activeTab() === 'history'" class="space-y-4">
        <div class="bg-white rounded-3xl border border-slate-200/80 p-5 divide-y divide-slate-100">
          <div *ngFor="let m of playerMatches" class="py-3 flex items-center justify-between">
            <div>
              <p class="font-extrabold text-xs text-slate-900">{{ m.title }}</p>
              <span class="text-[11px] text-slate-400">{{ m.scheduledDate }} &bull; {{ m.venue }}</span>
            </div>
            <a [routerLink]="['/matches', m.id, 'scorecard']" class="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-green-600 hover:text-white font-bold text-xs transition-colors">
              Scorecard
            </a>
          </div>
          <div *ngIf="playerMatches.length === 0" class="py-8 text-center text-xs text-slate-400">
            No match appearances recorded for this player yet.
          </div>
        </div>
      </div>
    </div>
  `
})
export class PlayerDetailComponent implements OnInit {
  private readonly playerService = inject(PlayerService);
  private readonly matchService = inject(MatchService);
  private readonly authService = inject(AuthService);
  private readonly route = inject(ActivatedRoute);

  readonly isSuperAdmin = this.authService.isSuperAdmin;
  readonly avatar = getAvatarDataUrl;
  readonly onImgError = applyAvatarFallback;

  readonly player = signal<Player | null>(null);
  readonly activeTab = signal<'profile' | 'batting' | 'bowling' | 'fielding' | 'history'>('profile');

  readonly tabs = [
    { id: 'profile' as const, label: 'Profile' },
    { id: 'batting' as const, label: 'Batting Stats' },
    { id: 'bowling' as const, label: 'Bowling Stats' },
    { id: 'fielding' as const, label: 'Fielding Stats' },
    { id: 'history' as const, label: 'Match History' }
  ];

  get playerMatches(): Match[] {
    const p = this.player();
    if (!p) return [];
    return this.matchService.matches().filter((m) => {
      const playingXI = m.playingXI;
      return playingXI.teamA.includes(p.id) || playingXI.teamB.includes(p.id);
    });
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.playerService.getPlayerById(id).subscribe((p) => this.player.set(p || null));
    }
  }
}

