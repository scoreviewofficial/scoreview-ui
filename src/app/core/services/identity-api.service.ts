import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_ENDPOINTS } from '../constants/api-endpoints';
import {
  CreateUserRequest,
  PersonalProfileDto,
  RoleDto,
  UserRoleDto,
} from '../models/user.model';

@Injectable({
  providedIn: 'root',
})
export class IdentityApiService {
  private readonly http = inject(HttpClient);

  // --- Users ---
  getUsers(): Observable<PersonalProfileDto[]> {
    return this.http.get<PersonalProfileDto[]>(API_ENDPOINTS.USERS.BASE);
  }

  getUserById(id: string): Observable<PersonalProfileDto> {
    return this.http.get<PersonalProfileDto>(API_ENDPOINTS.USERS.BY_ID(id));
  }

  createUser(payload: CreateUserRequest): Observable<string> {
    return this.http.post(API_ENDPOINTS.USERS.BASE, payload, { responseType: 'text' });
  }

  toggleUserStatus(userId: string, activateUser: boolean): Observable<void> {
    return this.http.post<void>(API_ENDPOINTS.USERS.TOGGLE_STATUS(userId), {
      userId,
      activateUser,
    });
  }

  getUserRoles(userId: string): Observable<UserRoleDto[]> {
    return this.http.get<UserRoleDto[]>(API_ENDPOINTS.USERS.ROLES(userId));
  }

  assignUserRoles(userId: string, userRoles: UserRoleDto[]): Observable<string> {
    return this.http.post(
      API_ENDPOINTS.USERS.ROLES(userId),
      { userRoles },
      { responseType: 'text' }
    );
  }

  // --- Roles ---
  getRoles(): Observable<RoleDto[]> {
    return this.http.get<RoleDto[]>(API_ENDPOINTS.ROLES.BASE);
  }

  getRoleById(id: string): Observable<RoleDto> {
    return this.http.get<RoleDto>(API_ENDPOINTS.ROLES.BY_ID(id));
  }

  getRoleWithPermissions(id: string): Observable<RoleDto> {
    return this.http.get<RoleDto>(API_ENDPOINTS.ROLES.PERMISSIONS(id));
  }

  createOrUpdateRole(payload: {
    id?: string;
    name: string;
    description?: string;
  }): Observable<string> {
    return this.http.post(API_ENDPOINTS.ROLES.BASE, payload, { responseType: 'text' });
  }

  deleteRole(id: string): Observable<string> {
    return this.http.delete(API_ENDPOINTS.ROLES.BY_ID(id), { responseType: 'text' });
  }

  updateRolePermissions(roleId: string, permissions: string[]): Observable<string> {
    return this.http.put(
      API_ENDPOINTS.ROLES.PERMISSIONS(roleId),
      { roleId, permissions },
      { responseType: 'text' }
    );
  }
}

