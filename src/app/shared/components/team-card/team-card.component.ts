import { Component, Input, Output, EventEmitter, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { Team } from '../../../core/models/team.model';
import { IconComponent } from '../icon/icon.component';
import { AuthService } from '../../../core/services/auth.service';
import { getAvatarDataUrl, applyAvatarFallback } from '../../utils/avatar.util';

@Component({
  selector: 'app-team-card',
  standalone: true,
  imports: [CommonModule, RouterModule, IconComponent],
  template: `
    <div class="bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition-all flex flex-col justify-between overflow-hidden group">
      <div>
        <!-- Card Header with Team Color Banner & Logo -->
        <div class="h-16 relative" [style.backgroundColor]="team.teamColor || '#16a34a'">
          <div class="absolute -bottom-6 left-5">
            <img
              [src]="team.logoUrl || avatar(team.shortName || team.name, team.teamColor)"
              (error)="onImgError($event, team.shortName || team.name, team.teamColor)"
              alt="{{ team.name }} logo"
              class="w-14 h-14 rounded-2xl object-cover ring-4 ring-white shadow-md bg-white"
            />
          </div>
          <span class="absolute top-3 right-3 px-2 py-0.5 rounded-full text-[11px] font-bold bg-white/90 text-slate-800 shadow-xs backdrop-blur-xs">
            {{ team.category }}
          </span>
        </div>

        <!-- Team Details -->
        <div class="pt-8 px-5 pb-3">
          <div class="flex items-start justify-between gap-2">
            <div>
              <h4 class="font-extrabold text-base text-slate-900 group-hover:text-green-600 transition-colors">
                {{ team.name }}
              </h4>
              <p class="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                {{ team.shortName }} &bull; {{ team.city }}
              </p>
            </div>
          </div>

          <div class="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs text-slate-600">
            <div>
              <span class="text-slate-400 block text-[11px]">Captain</span>
              <span class="font-semibold text-slate-800 truncate block">{{ team.captainName || 'Not Assigned' }}</span>
            </div>
            <div>
              <span class="text-slate-400 block text-[11px]">Squad Size</span>
              <span class="font-semibold text-slate-800">{{ team.playerIds.length }} Players</span>
            </div>
          </div>

          <!-- Quick Stats Pill Grid -->
          <div class="mt-3 grid grid-cols-4 gap-1.5 p-2 bg-slate-50 rounded-xl text-center">
            <div>
              <span class="text-[10px] text-slate-400 uppercase font-semibold">Mat</span>
              <p class="font-extrabold text-xs text-slate-900">{{ team.stats.matches }}</p>
            </div>
            <div>
              <span class="text-[10px] text-green-600 uppercase font-semibold">Won</span>
              <p class="font-extrabold text-xs text-green-600">{{ team.stats.wins }}</p>
            </div>
            <div>
              <span class="text-[10px] text-red-500 uppercase font-semibold">Lost</span>
              <p class="font-extrabold text-xs text-red-500">{{ team.stats.losses }}</p>
            </div>
            <div>
              <span class="text-[10px] text-slate-400 uppercase font-semibold">Win %</span>
              <p class="font-extrabold text-xs text-slate-900">{{ team.stats.winPercentage }}%</p>
            </div>
          </div>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="p-4 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
        <a
          [routerLink]="['/teams', team.id]"
          class="flex-1 py-2 px-3 rounded-xl bg-slate-100 hover:bg-green-600 hover:text-white text-slate-700 font-semibold text-xs flex items-center justify-center gap-1.5 transition-colors min-h-[38px]"
        >
          <app-icon name="eye" [size]="14"></app-icon> View
        </a>
        <a
          *ngIf="isSuperAdmin()"
          [routerLink]="['/teams', team.id, 'edit']"
          class="p-2 rounded-xl text-slate-500 hover:text-green-600 hover:bg-slate-100 transition-colors min-h-[38px] min-w-[38px] flex items-center justify-center"
          title="Edit Team"
        >
          <app-icon name="edit" [size]="16"></app-icon>
        </a>
        <button
          *ngIf="isSuperAdmin()"
          (click)="delete.emit(team.id)"
          class="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors min-h-[38px] min-w-[38px] flex items-center justify-center"
          title="Delete Team"
        >
          <app-icon name="trash" [size]="16"></app-icon>
        </button>
      </div>
    </div>
  `
})
export class TeamCardComponent {
  private readonly authService = inject(AuthService);

  @Input({ required: true }) team!: Team;
  @Output() delete = new EventEmitter<string>();

  readonly isSuperAdmin = this.authService.isSuperAdmin;
  readonly avatar = getAvatarDataUrl;
  readonly onImgError = applyAvatarFallback;
}

