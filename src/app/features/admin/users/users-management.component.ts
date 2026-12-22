import { Component, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IdentityApiService } from '../../../core/services/identity-api.service';
import { AuthService } from '../../../core/services/auth.service';
import { PersonalProfileDto, UserRoleDto } from '../../../core/models/user.model';
import { ToastService } from '../../../shared/components/toast/toast-notification.component';
import { IconComponent } from '../../../shared/components/icon/icon.component';
import { ModalComponent } from '../../../shared/components/modal/modal.component';
import { extractApiErrorMessage } from '../../../core/utils/api-error.util';
import { getAvatarDataUrl, applyAvatarFallback } from '../../../shared/utils/avatar.util';

@Component({
  selector: 'app-users-management',
  standalone: true,
  imports: [CommonModule, FormsModule, IconComponent, ModalComponent],
  template: `
    <div class="space-y-6 pb-12">
      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">Users Management</h1>
          <p class="text-xs sm:text-sm text-slate-500 font-medium">
            Create accounts, activate/deactivate users, and assign roles (Admin, Captain, Scorer, Player, Basic)
          </p>
        </div>
        <button
          (click)="showCreateModal.set(true)"
          class="px-4 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-extrabold text-xs sm:text-sm flex items-center gap-2 shadow-md self-start sm:self-auto"
        >
          <app-icon name="plus" [size]="16"></app-icon> Add User
        </button>
      </div>

      <!-- Loading -->
      <div *ngIf="loading()" class="p-10 text-center bg-white rounded-3xl border border-slate-200 text-xs font-semibold text-slate-500">
        Loading users...
      </div>

      <!-- Users Table (Responsive) -->
      <div *ngIf="!loading()" class="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr class="bg-slate-50 border-b border-slate-200 text-[11px] font-black uppercase tracking-wider text-slate-500">
                <th class="px-5 py-3.5">User</th>
                <th class="px-5 py-3.5">Username</th>
                <th class="px-5 py-3.5">Email</th>
                <th class="px-5 py-3.5">Status</th>
                <th class="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-xs sm:text-sm">
              <tr *ngFor="let u of users()" class="hover:bg-slate-50/70 transition-colors">
                <td class="px-5 py-3.5">
                  <div class="flex items-center gap-3">
                    <img
                      [src]="u.imageUrl || avatar((u.firstName || '') + ' ' + (u.lastName || ''), '#0f172a')"
                      (error)="onImgError($event, (u.firstName || '') + ' ' + (u.lastName || ''), '#0f172a')"
                      class="w-9 h-9 rounded-full object-cover shrink-0"
                      alt=""
                    />
                    <span class="font-bold text-slate-900">{{ u.firstName }} {{ u.lastName }}</span>
                  </div>
                </td>
                <td class="px-5 py-3.5 font-mono text-xs text-slate-600">{{ u.userName }}</td>
                <td class="px-5 py-3.5 text-slate-600">{{ u.email }}</td>
                <td class="px-5 py-3.5">
                  <span
                    class="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider"
                    [ngClass]="u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'"
                  >
                    {{ u.isActive ? 'Active' : 'Inactive' }}
                  </span>
                </td>
                <td class="px-5 py-3.5 text-right space-x-2 whitespace-nowrap">
                  <button
                    (click)="openRolesModal(u)"
                    class="px-3 py-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 font-bold text-xs transition-colors"
                  >
                    Assign Roles
                  </button>
                  <button
                    (click)="toggleStatus(u)"
                    class="px-3 py-1.5 rounded-lg font-bold text-xs transition-colors"
                    [ngClass]="u.isActive ? 'bg-red-50 hover:bg-red-100 text-red-600' : 'bg-green-50 hover:bg-green-100 text-green-700'"
                  >
                    {{ u.isActive ? 'Deactivate' : 'Activate' }}
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Create User Modal -->
      <app-modal [isOpen]="showCreateModal()" title="Create New User" (close)="showCreateModal.set(false)">
        <form (ngSubmit)="onCreateUser()" class="space-y-3.5">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase mb-1">First Name *</label>
              <input [(ngModel)]="newUser.firstName" name="firstName" required class="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase mb-1">Last Name *</label>
              <input [(ngModel)]="newUser.lastName" name="lastName" required class="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase mb-1">Email *</label>
              <input type="email" [(ngModel)]="newUser.email" name="email" required class="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase mb-1">Username *</label>
              <input [(ngModel)]="newUser.userName" name="userName" required class="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl" />
            </div>
          </div>

          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase mb-1">Phone Number</label>
            <input [(ngModel)]="newUser.phoneNumber" name="phoneNumber" class="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl" />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase mb-1">Password *</label>
              <input type="password" [(ngModel)]="newUser.password" name="password" required class="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl" />
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase mb-1">Confirm Password *</label>
              <input type="password" [(ngModel)]="newUser.confirmPassword" name="confirmPassword" required class="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-xl" />
            </div>
          </div>

          <div class="pt-2 flex justify-end gap-2">
            <button type="button" (click)="showCreateModal.set(false)" class="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">Cancel</button>
            <button type="submit" [disabled]="saving()" class="px-5 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-extrabold disabled:opacity-50">
              {{ saving() ? 'Creating...' : 'Create User' }}
            </button>
          </div>
        </form>
      </app-modal>

      <!-- Assign Roles Modal -->
      <app-modal [isOpen]="showRolesModal()" [title]="'Assign Roles: ' + (selectedUser()?.firstName || '')" (close)="showRolesModal.set(false)">
        <div class="space-y-4">
          <p class="text-xs text-slate-500">Toggle roles enabled for <strong>{{ selectedUser()?.email }}</strong>.</p>
          <div class="space-y-2 max-h-72 overflow-y-auto">
            <label
              *ngFor="let r of editableRoles()"
              class="flex items-start gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer"
            >
              <input
                type="checkbox"
                [(ngModel)]="r.enabled"
                class="mt-0.5 w-4 h-4 text-purple-600 rounded border-slate-300"
              />
              <div>
                <p class="font-bold text-sm text-slate-900">{{ r.roleName }}</p>
                <p class="text-xs text-slate-500">{{ r.description || 'Role assignment' }}</p>
              </div>
            </label>
          </div>
          <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button (click)="showRolesModal.set(false)" class="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">Cancel</button>
            <button (click)="saveUserRoles()" [disabled]="saving()" class="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-extrabold disabled:opacity-50">
              {{ saving() ? 'Saving...' : 'Save Roles' }}
            </button>
          </div>
        </div>
      </app-modal>
    </div>
  `,
})
export class UsersManagementComponent implements OnInit {
  private readonly identityApi = inject(IdentityApiService);
  private readonly authService = inject(AuthService);
  private readonly toast = inject(ToastService);
  readonly avatar = getAvatarDataUrl;
  readonly onImgError = applyAvatarFallback;

  readonly users = signal<PersonalProfileDto[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly showCreateModal = signal(false);
  readonly showRolesModal = signal(false);
  readonly selectedUser = signal<PersonalProfileDto | null>(null);
  readonly editableRoles = signal<UserRoleDto[]>([]);

  newUser = {
    firstName: '',
    lastName: '',
    email: '',
    userName: '',
    phoneNumber: '',
    password: '',
    confirmPassword: '',
  };

  ngOnInit(): void {
    this.loadUsers();
  }

  encodeName(u: PersonalProfileDto): string {
    return encodeURIComponent(`${u.firstName || ''} ${u.lastName || ''}`.trim() || 'U');
  }

  loadUsers(): void {
    this.loading.set(true);
    this.identityApi.getUsers().subscribe({
      next: (list) => {
        this.users.set(list || []);
        this.loading.set(false);
      },
      error: (err) => {
        this.loading.set(false);
        this.toast.show(extractApiErrorMessage(err, 'Failed to load users.'), 'error');
      },
    });
  }

  onCreateUser(): void {
    if (this.newUser.password !== this.newUser.confirmPassword) {
      this.toast.show('Passwords do not match.', 'error');
      return;
    }
    this.saving.set(true);
    this.identityApi.createUser(this.newUser).subscribe({
      next: () => {
        this.saving.set(false);
        this.showCreateModal.set(false);
        this.newUser = { firstName: '', lastName: '', email: '', userName: '', phoneNumber: '', password: '', confirmPassword: '' };
        this.toast.show('User created successfully!', 'success');
        this.loadUsers();
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.show(extractApiErrorMessage(err, 'Failed to create user.'), 'error');
      },
    });
  }

  toggleStatus(u: PersonalProfileDto): void {
    this.identityApi.toggleUserStatus(u.id, !u.isActive).subscribe({
      next: () => {
        this.toast.show(`User ${u.isActive ? 'deactivated' : 'activated'}.`, 'success');
        this.loadUsers();
      },
      error: (err) => {
        this.toast.show(extractApiErrorMessage(err, 'Failed to update status.'), 'error');
      },
    });
  }

  openRolesModal(u: PersonalProfileDto): void {
    this.selectedUser.set(u);
    this.identityApi.getUserRoles(u.id).subscribe({
      next: (roles) => {
        this.editableRoles.set(roles.map((r) => ({ ...r })));
        this.showRolesModal.set(true);
      },
      error: (err) => {
        this.toast.show(extractApiErrorMessage(err, 'Failed to load user roles.'), 'error');
      },
    });
  }

  saveUserRoles(): void {
    const user = this.selectedUser();
    if (!user) return;
    this.saving.set(true);
    this.identityApi.assignUserRoles(user.id, this.editableRoles()).subscribe({
      next: () => {
        this.saving.set(false);
        this.showRolesModal.set(false);
        this.toast.show('User roles updated!', 'success');
        if (user.id === this.authService.currentUser()?.id) {
          this.authService.refreshSession().subscribe();
        }
      },
      error: (err) => {
        this.saving.set(false);
        this.toast.show(extractApiErrorMessage(err, 'Failed to assign roles.'), 'error');
      },
    });
  }
}

