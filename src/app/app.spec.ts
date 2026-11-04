import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { App } from './app';
import { AuthService } from './core/services/auth.service';
import { adminGuard } from './core/guards/admin.guard';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])]
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should initialize sidebar state', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app.sidebarCollapsed()).toBe(false);
    expect(app.mobileSidebarOpen()).toBe(false);
  });
});

describe('Role-Based Access Control', () => {
  let authService: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([{ path: 'dashboard', component: App }])
      ]
    });
    authService = TestBed.inject(AuthService);
  });

  it('should grant full privileges when logged in as super_admin', async () => {
    await firstValueFrom(authService.loginAsSuperAdmin());
    expect(authService.isSuperAdmin()).toBe(true);
    expect(authService.isViewer()).toBe(false);
    const guardResult = TestBed.runInInjectionContext(() => adminGuard({} as any, {} as any));
    expect(guardResult).toBe(true);
  });

  it('should restrict access when switched to viewer mode', async () => {
    await firstValueFrom(authService.loginAsViewer());
    expect(authService.isSuperAdmin()).toBe(false);
    expect(authService.isViewer()).toBe(true);
    const guardResult = TestBed.runInInjectionContext(() => adminGuard({} as any, {} as any));
    expect(guardResult).toBe(false);
  });

  it('should strictly prohibit a viewer from switching to super_admin', async () => {
    await firstValueFrom(authService.loginAsViewer());
    const switched = authService.switchRole('super_admin');
    expect(switched).toBe(false);
    expect(authService.isSuperAdmin()).toBe(false);
    expect(authService.currentUser()?.role).toBe('viewer');
  });
});
