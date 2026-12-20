import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CricketMastersService } from '../../../core/services/cricket-masters.service';
import { ToastService } from '../../../shared/components/toast/toast-notification.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { extractApiErrorMessage } from '../../../core/utils/api-error.util';

type MasterTab = 'grounds' | 'ballTypes' | 'pitchTypes' | 'matchTypes' | 'categories';

@Component({
  selector: 'app-cricket-masters',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent],
  template: `
    <div class="space-y-6 pb-12">
      <div>
        <h1 class="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Cricket Masters</h1>
        <p class="text-xs sm:text-sm text-slate-500 font-medium">
          Manage Grounds, Ball Types, Pitch Types, Match Types & Tournament Categories used across the app
        </p>
      </div>

      <!-- Tabs -->
      <div class="flex items-center gap-2 overflow-x-auto pb-2 border-b border-slate-200 text-xs font-extrabold">
        <button
          *ngFor="let t of tabs"
          (click)="activeTab.set(t.id)"
          class="px-4 py-2 rounded-xl whitespace-nowrap transition-all"
          [ngClass]="activeTab() === t.id ? 'bg-green-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'"
        >
          {{ t.label }}
        </button>
      </div>

      <!-- Grounds Tab -->
      <div *ngIf="activeTab() === 'grounds'" class="space-y-5">
        <form (ngSubmit)="addGround()" class="bg-white rounded-3xl border border-slate-200 p-5 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Ground Name *</label>
            <input [(ngModel)]="groundForm.name" name="gName" required placeholder="e.g. MA Chidambaram Stadium" class="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl" />
          </div>
          <div>
            <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">City *</label>
            <input [(ngModel)]="groundForm.city" name="gCity" required placeholder="e.g. Chennai" class="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl" />
          </div>
          <div>
            <label class="block text-[11px] font-bold uppercase text-slate-500 mb-1">Pitches</label>
            <input type="number" [(ngModel)]="groundForm.pitchCount" name="gPitch" min="1" class="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl" />
          </div>
          <button type="submit" class="px-4 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-extrabold text-xs">
            + Add Ground
          </button>
        </form>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div *ngFor="let g of masters.grounds()" class="bg-white rounded-2xl border border-slate-200 p-4 flex items-start justify-between gap-3">
            <div>
              <h4 class="font-extrabold text-sm text-slate-900">{{ g.name }}</h4>
              <p class="text-xs text-slate-500">{{ g.city }} &bull; {{ g.pitchCount }} Pitch(es)</p>
              <span *ngIf="g.hasFloodLights" class="mt-1 inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700">Floodlights</span>
            </div>
            <button (click)="deleteGround(g.id)" class="p-2 rounded-lg text-red-500 hover:bg-red-50">
              <app-icon name="trash" [size]="15"></app-icon>
            </button>
          </div>
          <div *ngIf="masters.grounds().length === 0" class="col-span-full p-8 text-center bg-white rounded-2xl border border-slate-200 text-xs text-slate-400">
            No grounds added yet. Add a ground above to use when creating tournaments and matches.
          </div>
        </div>
      </div>

      <!-- Ball Types Tab -->
      <div *ngIf="activeTab() === 'ballTypes'" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div *ngFor="let b of masters.ballTypes()" class="bg-white rounded-2xl border border-slate-200 p-4 space-y-1">
          <div class="flex items-center justify-between">
            <h4 class="font-extrabold text-sm text-slate-900">{{ b.name }}</h4>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">{{ b.code }}</span>
          </div>
          <p class="text-xs text-slate-500">{{ b.description || 'Standard cricket ball' }}</p>
        </div>
      </div>

      <!-- Pitch Types Tab -->
      <div *ngIf="activeTab() === 'pitchTypes'" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div *ngFor="let p of masters.pitchTypes()" class="bg-white rounded-2xl border border-slate-200 p-4 space-y-1">
          <div class="flex items-center justify-between">
            <h4 class="font-extrabold text-sm text-slate-900">{{ p.name }}</h4>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">{{ p.code }}</span>
          </div>
          <p class="text-xs text-slate-500">{{ p.surface || p.description || 'Pitch surface' }}</p>
        </div>
      </div>

      <!-- Match Types Tab -->
      <div *ngIf="activeTab() === 'matchTypes'" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div *ngFor="let m of masters.matchTypes()" class="bg-white rounded-2xl border border-slate-200 p-4 space-y-1.5">
          <div class="flex items-center justify-between">
            <h4 class="font-extrabold text-sm text-slate-900">{{ m.name }}</h4>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-green-100 text-green-700">{{ m.defaultOvers }} Overs</span>
          </div>
          <p class="text-xs text-slate-500">
            Max {{ m.maxOversPerBowler }} overs/bowler &bull; PP: {{ m.powerplayOvers }} overs
          </p>
        </div>
      </div>

      <!-- Tournament Categories Tab -->
      <div *ngIf="activeTab() === 'categories'" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <div *ngFor="let c of masters.tournamentCategories()" class="bg-white rounded-2xl border border-slate-200 p-4 space-y-1">
          <div class="flex items-center justify-between">
            <h4 class="font-extrabold text-sm text-slate-900">{{ c.name }}</h4>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">{{ c.code }}</span>
          </div>
          <p class="text-xs text-slate-500">{{ c.description || 'Tournament category' }}</p>
        </div>
      </div>
    </div>
  `,
})
export class CricketMastersComponent implements OnInit {
  readonly masters = inject(CricketMastersService);
  private readonly toast = inject(ToastService);

  readonly activeTab = signal<MasterTab>('grounds');
  readonly tabs: { id: MasterTab; label: string }[] = [
    { id: 'grounds', label: 'Grounds' },
    { id: 'ballTypes', label: 'Ball Types' },
    { id: 'pitchTypes', label: 'Pitch Types' },
    { id: 'matchTypes', label: 'Match Types' },
    { id: 'categories', label: 'Categories' },
  ];

  groundForm = { name: '', city: 'Chennai', pitchCount: 2 };

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.masters.loadAll().subscribe({
      error: (err) => this.toast.show(extractApiErrorMessage(err, 'Failed to load masters.'), 'error'),
    });
  }

  addGround(): void {
    if (!this.groundForm.name.trim() || !this.groundForm.city.trim()) return;
    this.masters
      .createGround({
        name: this.groundForm.name.trim(),
        city: this.groundForm.city.trim(),
        pitchCount: this.groundForm.pitchCount || 1,
        hasFloodLights: true,
        isActive: true,
      })
      .subscribe({
        next: () => {
          this.toast.show('Ground added successfully!', 'success');
          this.groundForm = { name: '', city: 'Chennai', pitchCount: 2 };
          this.reload();
        },
        error: (err) => this.toast.show(extractApiErrorMessage(err, 'Failed to add ground.'), 'error'),
      });
  }

  deleteGround(id: string): void {
    this.masters.deleteGround(id).subscribe({
      next: () => {
        this.toast.show('Ground deleted.', 'success');
        this.reload();
      },
      error: (err) => this.toast.show(extractApiErrorMessage(err, 'Failed to delete ground.'), 'error'),
    });
  }
}

