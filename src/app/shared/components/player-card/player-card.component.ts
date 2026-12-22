import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Player } from '../../../core/models/player.model';
import { IconComponent } from '../icon/icon.component';
import { AuthService } from '../../../core/services/auth.service';
import { getAvatarDataUrl, applyAvatarFallback } from '../../utils/avatar.util';

@Component({
  selector: 'app-player-card',
  standalone: true,
  imports: [CommonModule, RouterModule, IconComponent],
  template: `
    <div class="bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden group">
      <div class="p-5">
        <div class="flex items-start gap-3.5">
          <!-- Player Avatar with Jersey # badge -->
          <div class="relative shrink-0">
            <img
              [src]="player.photoUrl || avatar(player.fullName)"
              (error)="onImgError($event, player.fullName)"
              alt="{{ player.fullName }}"
              class="w-14 h-14 rounded-2xl object-cover ring-2 ring-slate-100 shadow-xs"
            />
            <span
              *ngIf="player.jerseyNumber"
              class="absolute -bottom-1.5 -right-1.5 px-1.5 py-0.2 rounded-md bg-slate-900 text-white font-black text-[10px] shadow-xs"
            >
              #{{ player.jerseyNumber }}
            </span>
          </div>

          <!-- Name & Role -->
          <div class="flex-1 min-w-0">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span
                class="px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider"
                [ngClass]="getRoleBadgeClass(player.role)"
              >
                {{ player.role }}
              </span>
              <span *ngIf="player.isCaptain" class="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-100 text-amber-800">C</span>
              <span *ngIf="player.isViceCaptain" class="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-blue-100 text-blue-800">VC</span>
              <span *ngIf="player.isWicketKeeper" class="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-purple-100 text-purple-800">WK</span>
            </div>

            <h4 class="font-extrabold text-base text-slate-900 truncate mt-1 group-hover:text-green-600 transition-colors">
              {{ player.fullName }}
            </h4>
            <p class="text-xs font-semibold text-slate-500 truncate">
              {{ player.teamName || 'Free Agent / Club' }} &bull; {{ player.city }}
            </p>
          </div>
        </div>

        <!-- Styles Info -->
        <div class="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-1">
          <div class="flex items-center justify-between">
            <span class="text-slate-400">Batting</span>
            <span class="font-semibold text-slate-800">{{ player.battingStyle }}</span>
          </div>
          <div class="flex items-center justify-between">
            <span class="text-slate-400">Bowling</span>
            <span class="font-semibold text-slate-800">{{ player.bowlingStyle }}</span>
          </div>
        </div>

        <!-- Career Snapshot -->
        <div class="mt-3 grid grid-cols-3 gap-1.5 p-2 bg-slate-50 rounded-xl text-center">
          <div>
            <span class="text-[10px] text-slate-400 uppercase font-semibold">Matches</span>
            <p class="font-extrabold text-xs text-slate-900">{{ player.battingStats.matches }}</p>
          </div>
          <div>
            <span class="text-[10px] text-green-600 uppercase font-semibold">Runs</span>
            <p class="font-extrabold text-xs text-green-600">{{ player.battingStats.runs }}</p>
          </div>
          <div>
            <span class="text-[10px] text-blue-600 uppercase font-semibold">Wickets</span>
            <p class="font-extrabold text-xs text-blue-600">{{ player.bowlingStats.wickets }}</p>
          </div>
        </div>
      </div>

      <!-- Action Footer -->
      <div class="p-4 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
        <a
          [routerLink]="['/players', player.id]"
          class="flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-green-600 hover:text-white text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors min-h-[38px]"
        >
          <app-icon name="eye" [size]="14"></app-icon> Profile
        </a>
        <a
          *ngIf="isSuperAdmin()"
          [routerLink]="['/players', player.id, 'edit']"
          class="p-2 rounded-xl text-slate-500 hover:text-green-600 hover:bg-slate-100 transition-colors min-h-[38px] min-w-[38px] flex items-center justify-center"
          title="Edit Player"
        >
          <app-icon name="edit" [size]="16"></app-icon>
        </a>
        <button
          *ngIf="isSuperAdmin()"
          (click)="delete.emit(player.id)"
          class="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors min-h-[38px] min-w-[38px] flex items-center justify-center"
          title="Delete Player"
        >
          <app-icon name="trash" [size]="16"></app-icon>
        </button>
      </div>
    </div>
  `
})
export class PlayerCardComponent {
  private readonly authService = inject(AuthService);

  @Input({ required: true }) player!: Player;
  @Output() delete = new EventEmitter<string>();

  readonly isSuperAdmin = this.authService.isSuperAdmin;
  readonly avatar = getAvatarDataUrl;
  readonly onImgError = applyAvatarFallback;

  getRoleBadgeClass(role: string): string {
    switch (role) {
      case 'Batter':
        return 'bg-blue-50 text-blue-700 border border-blue-200';
      case 'Bowler':
        return 'bg-emerald-50 text-emerald-700 border border-emerald-200';
      case 'All-rounder':
        return 'bg-purple-50 text-purple-700 border border-purple-200';
      case 'Wicketkeeper':
        return 'bg-amber-50 text-amber-700 border border-amber-200';
      default:
        return 'bg-slate-100 text-slate-700';
    }
  }
}

