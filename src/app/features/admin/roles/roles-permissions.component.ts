import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IdentityApiService } from '../../../core/services/identity-api.service';
import { AuthService } from '../../../core/services/auth.service';
import { RoleDto } from '../../../core/models/user.model';
import { CRICKET_ROLE_TEMPLATES, RoleTemplate } from '../../../core/constants/permissions';
import { ToastService } from '../../../shared/components/toast/toast-notification.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { extractApiErrorMessage } from '../../../core/utils/api-error.util';

interface PermissionGroup {
  resource: string;
  permissions: string[];
}

@Component({
  selector: 'app-roles-permissions',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent, ModalComponent],
  template: `
    <div class="space-y-6 pb-12">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Roles & Permissions</h1>
          <p class="text-xs sm:text-sm text-slate-500 font-medium">
            Configure cricket roles (Admin, Captain, Scorer, Player, Basic) and control exact API permissions
          </p>
        </div>
        <button
          (click)="openCreateModal()"
          class="px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-700 text-white font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-md self-start sm:self-auto"
        >
          <app-icon name="plus" [size]="16"></app-icon> Create Role
        </button>
      </div>

      <!-- Quick Role Templates Bar -->
      <div class="bg-slate-900 bg-gradient-to-r from-slate-900 to-purple-950 text-white rounded-3xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h3 class="font-black text-sm">Quick Cricket Role Templates</h3>
          <p class="text-xs text-slate-300 mt-0.5">One-click create standard roles with pre-configured permissions:</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button
            *ngFor="let tpl of templates"
            (click)="applyTemplate(tpl)"
            [disabled]="hasRole(tpl.name) || saving()"
            class="px-3.5 py-2 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5"
            [ngClass]="hasRole(tpl.name) ? 'bg-white/10 text-emerald-300 cursor-default' : 'bg-white text-slate-900 hover:bg-purple-100'"
          >
            <app-icon [name]="hasRole(tpl.name) ? 'check' : 'plus'" [size]="14"></app-icon>
            {{ tpl.name }} {{ hasRole(tpl.name) ? '(Exists)' : '' }}
          </button>
        </div>
      </div>

      <!-- Main Split Layout -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Roles List -->
        <div class="bg-white rounded-3xl border border-slate-200 shadow-xs p-4 space-y-2 h-fit">
          <h3 class="text-xs font-black uppercase tracking-wider text-slate-400 px-2 pb-1">Roles ({{ roles().length }})</h3>
          <div *ngIf="loading()" class="text-xs text-slate-500 p-4 text-center">Loading roles...</div>
          <button
            *ngFor="let role of roles()"
            (click)="selectRole(role)"
            class="w-full text-left p-3.5 rounded-2xl border transition-all flex items-start justify-between gap-2"
            [ngClass]="selectedRole()?.id === role.id ? 'bg-purple-50 border-purple-400 shadow-xs' : 'border-transparent hover:bg-slate-50'"
          >
            <div class="min-w-0">
              <p class="font-extrabold text-sm text-slate-900">{{ role.name }}</p>
              <p class="text-xs text-slate-500 line-clamp-2 mt-0.5">{{ role.description || 'Custom role' }}</p>
            </div>
            <span
              *ngIf="role.name === 'Admin' || role.name === 'Basic'"
              class="px-2 py-0.5 rounded-full text-[9px] font-black uppercase bg-slate-200 text-slate-700 shrink-0"
            >
              System
            </span>
          </button>
        </div>

        <!-- Permissions Matrix -->
        <div class="lg:col-span-2 bg-white rounded-3xl border border-slate-200 shadow-xs p-5 sm:p-6 space-y-5">
          <div *ngIf="!selectedRole()" class="p-10 text-center text-slate-400 text-sm">
            Select a role on the left to view and edit its permissions.
          </div>

          <ng-container *ngIf="selectedRole()">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <h2 class="text-xl font-black text-slate-900">{{ selectedRole()!.name }}</h2>
                <p class="text-xs text-slate-500">{{ selectedPermissions().size }} of {{ allPermissions().length }} permissions enabled</p>
              </div>
              <div class="flex flex-wrap gap-2">
                <button
                  *ngIf="selectedRole()!.name !== 'Admin' && selectedRole()!.name !== 'Basic'"
                  (click)="deleteSelectedRole()"
                  class="px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold"
                >
                  Delete Role
                </button>
                <button
                  (click)="savePermissions()"
                  [disabled]="saving()"
                  class="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold shadow-md disabled:opacity-50"
                >
                  {{ saving() ? 'Saving...' : 'Save Permissions' }}
                </button>
              </div>
            </div>

            <!-- Search Filter -->
            <input
              type="text"
              [(ngModel)]="permFilter"
              placeholder="Filter permissions (e.g. Tournaments, LiveMatchScore, Teams, Players)..."
              class="w-full px-4 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500/20"
            />

            <!-- Grouped Permissions -->
            <div class="space-y-4 max-h-[600px] overflow-y-auto pr-1">
              <div *ngFor="let group of filteredGroups()" class="border border-slate-200 rounded-2xl p-4 space-y-2.5">
                <div class="flex items-center justify-between">
                  <h4 class="font-black text-xs uppercase tracking-wider text-slate-800">{{ group.resource }}</h4>
                  <button
                    type="button"
                    (click)="toggleGroup(group)"
                    class="text-[11px] font-bold text-purple-600 hover:text-purple-800"
                  >
                    {{ isGroupAllSelected(group) ? 'Clear All' : 'Select All' }}
                  </button>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  <label
                    *ngFor="let perm of group.permissions"
                    class="flex items-center gap-2 p-2 rounded-xl border text-xs cursor-pointer transition-colors"
                    [ngClass]="selectedPermissions().has(perm) ? 'bg-purple-50 border-purple-300 text-purple-900 font-bold' : 'bg-slate-50/50 border-slate-100 text-slate-600'"
                  >
                    <input
                      type="checkbox"
                      [checked]="selectedPermissions().has(perm)"
                      (change)="togglePermission(perm)"
                      class="w-3.5 h-3.5 text-purple-600 rounded"
                    />
                    <span class="truncate">{{ actionLabel(perm) }}</span>
                  </label>
                </div>
              </div>
            </div>
          </ng-container>
        </div>
      </div>

      <!-- Create Role Modal -->
      <app-modal [isOpen]="showCreateModal()" title="Create New Role" (close)="showCreateModal.set(false)">
        <form (ngSubmit)="createRole()" class="space-y-4">
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase mb-1">Role Name *</label>
            <input [(ngModel)]="newRoleName" name="roleName" required placeholder="e.g. Captain, Scorer, Umpire" class="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase mb-1">Description</label>
            <textarea [(ngModel)]="newRoleDesc" name="roleDesc" rows="3" placeholder="What can this role do?" class="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-xl"></textarea>
          </div>
          <div class="flex justify-end gap-2">
            <button type="button" (click)="showCreateModal.set(false)" class="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">Cancel</button>
            <button type="submit" [disabled]="saving() || !newRoleName.trim()" class="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold disabled:opacity-50">
              Create Role
            </button>
          </div>
        </form>
      </app-modal>
    </div>
  `,
})
export class RolesPermissionsComponent implements OnInit {
  private readonly identityApi = inject(IdentityApiService);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly templates = CRICKET_ROLE_TEMPLATES;
  readonly roles = signal<RoleDto[]>([]);
  readonly selectedRole = signal<RoleDto | null>(null);
  readonly selectedPermissions = signal<Set<string>>(new Set());
  readonly allPermissions = signal<string[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly showCreateModal = signal(false);

  permFilter = '';
  newRoleName = '';
  newRoleDesc = '';

  readonly permissionGroups = computed<PermissionGroup[]>(() => {
    const map = new Map<string, string[]>();
    for (const p of this.allPermissions()) {
      const parts = p.split('.');
      const resource = parts[1] || 'General';
      if (!map.has(resource)) map.set(resource, []);
      map.get(resource)!.push(p);
    }
    return Array.from(map.entries())
      .map(([resource, permissions]) => ({ resource, permissions }))
      .sort((a, b) => a.resource.localeCompare(b.resource));
  });

  filteredGroups(): PermissionGroup[] {
    const f = this.permFilter.trim().toLowerCase();
    if (!f) return this.permissionGroups();
    return this.permissionGroups()
      .map((g) => ({
        resource: g.resource,
        permissions: g.permissions.filter(
          (p) => p.toLowerCase().includes(f) || g.resource.toLowerCase().includes(f)
        ),
      }))
      .filter((g) => g.permissions.length > 0);
  }

  ngOnInit(): void {
    this.allPermissions.set([...this.authService.permissions()].sort());
    this.loadRoles();
  }

  hasRole(name: string): boolean {
    return this.roles().some((r) => r.name.toLowerCase() === name.toLowerCase());
  }

  actionLabel(perm: string): string {
    return perm.split('.')[2] || perm;
  }

  loadRoles(): void {
    this.loading.set(true);
    this.identityApi.getRoles().subscribe({
      next: (list) => {
        this.roles.set(list || []);
        this.loading.set(false);
        if (!this.selectedRole() && list.length > 0) {
          this.selectRole(list[0]);
        }
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.show(extractApiErrorMessage(err, 'Failed to load roles.'), 'error');
      },
    });
  }

  selectRole(role: RoleDto): void {
    this.selectedRole.set(role);
    this.identityApi.getRoleWithPermissions(role.id).subscribe({
      next: (detail) => {
        this.selectedRole.set(detail);
        const perms = detail.permissions || [];
        this.selectedPermissions.set(new Set(perms));
        // Ensure allPermissions list includes anything from this role too
        const merged = new Set([...this.allPermissions(), ...perms]);
        this.allPermissions.set(Array.from(merged).sort());
      },
      error: (err) => {
        this.toast.show(extractApiErrorMessage(err, 'Failed to load role permissions.'), 'error');
      },
    });
  }

  togglePermission(perm: string): void {
    const next = new Set(this.selectedPermissions());
    if (next.has(perm)) next.delete(perm);
    else next.add(perm);
    this.selectedPermissions.set(next);
  }

  isGroupAllSelected(group: PermissionGroup): boolean {
    return group.permissions.every((p) => this.selectedPermissions().has(p));
  }

  toggleGroup(group: PermissionGroup): void {
    const next = new Set(this.selectedPermissions());
    const allSelected = this.isGroupAllSelected(group);
    for (const p of group.permissions) {
      if (allSelected) next.delete(p);
      else next.add(p);
    }
    this.selectedPermissions.set(next);
  }

  savePermissions(): void {
    const role = this.selectedRole();
    if (!role) return;
    this.saving.set(true);
    const list = Array.from(this.selectedPermissions());
    this.identityApi.updateRolePermissions(role.id, list).subscribe({
      next: () => {
        this.saving.set(false);
        this.toast.show(`Saved ${list.length} permissions for ${role.name}.`, 'success');
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.show(extractApiErrorMessage(err, 'Failed to save permissions.'), 'error');
      },
    });
  }

  openCreateModal(): void {
    this.newRoleName = '';
    this.newRoleDesc = '';
    this.showCreateModal.set(true);
  }

  createRole(): void {
    if (!this.newRoleName.trim()) return;
    this.saving.set(true);
    this.identityApi
      .createOrUpdateRole({ name: this.newRoleName.trim(), description: this.newRoleDesc.trim() })
      .subscribe({
        next: () => {
          this.saving.set(false);
          this.showCreateModal.set(false);
          this.toast.show(`Role "${this.newRoleName}" created!`, 'success');
          this.loadRoles();
        },
        error: (err) => {
          this.saving.set(false);
          this.toast.show(extractApiErrorMessage(err, 'Failed to create role.'), 'error');
        },
      });
  }

  applyTemplate(tpl: RoleTemplate): void {
    if (this.hasRole(tpl.name)) return;
    this.saving.set(true);
    this.identityApi.createOrUpdateRole({ name: tpl.name, description: tpl.description }).subscribe({
      next: () => {
        this.identityApi.getRoles().subscribe({
          next: (roles) => {
            this.roles.set(roles);
            const created = roles.find((r) => r.name.toLowerCase() === tpl.name.toLowerCase());
            if (created) {
              const validPerms = tpl.permissions.filter((p) =>
                this.allPermissions().length === 0 || this.allPermissions().includes(p)
              );
              this.identityApi.updateRolePermissions(created.id, validPerms).subscribe({
                next: () => {
                  this.saving.set(false);
                  this.toast.show(`${tpl.name} role created with ${validPerms.length} permissions!`, 'success');
                  this.selectRole(created);
                },
                error: (err) => {
                  this.saving.set(false);
                  this.toast.show(extractApiErrorMessage(err, 'Role created, but failed assigning permissions.'), 'error');
                },
              });
            } else {
              this.saving.set(false);
            }
          },
        });
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.show(extractApiErrorMessage(err, `Failed to create ${tpl.name} role.`), 'error');
      },
    });
  }

  deleteSelectedRole(): void {
    const role = this.selectedRole();
    if (!role) return;
    this.identityApi.deleteRole(role.id).subscribe({
      next: () => {
        this.toast.show(`Role "${role.name}" deleted.`, 'success');
        this.selectedRole.set(null);
        this.loadRoles();
      },
      error: (err) => {
        this.toast.show(extractApiErrorMessage(err, 'Failed to delete role.'), 'error');
      },
    });
  }
}

