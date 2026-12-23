import { loadRemoteModule } from '@angular-architects/module-federation';
import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { LocalStorageBrokerService } from '@tmdjr/ngx-local-storage-client';
import type {
  MfeRemoteDto,
  StructuralOverridesDto,
  StructuralSubType,
} from '@tmdjr/ngx-mfe-orchestrator-contracts';
import { userAuthenticatedGuard } from '@tmdjr/ngx-user-metadata';
import { WorkshopLogger } from '@tmdjr/ngx-workshop-logger';
import { BehaviorSubject, map, tap } from 'rxjs';

export function toSlug(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, '-');
}

@Injectable({ providedIn: 'root' })
export class MfeRegistryService {
  http = inject(HttpClient);
  localStorageBrokerService = inject(LocalStorageBrokerService);
  private readonly logger = inject(WorkshopLogger);

  // Keep the same module identity across route changes within one shell session.
  private readonly entryVersion = Date.now().toString(36);

  remotes = new BehaviorSubject<MfeRemoteDto[]>([]);
  remotes$ = this.remotes.asObservable();

  // Structural MFE remote URLs
  headerRemoteUrl$ = this.getRemoteUrlBySubType('header');
  footerRemoteUrl$ = this.getRemoteUrlBySubType('footer');
  navigationRemoteUrl$ = this.getRemoteUrlBySubType('nav');

  // user-journey MFE remote
  userJourneyRemotes$ = this.remotes$.pipe(
    map((remotes) =>
      remotes
        .filter((remote) => remote.type === 'user-journey')
        .map((remote) => remote)
    )
  );

  // Reactive structural modes that MFEs can respond to
  structuralModes = new BehaviorSubject<StructuralOverridesDto>({
    header: 'disabled',
    nav: 'disabled',
    footer: 'disabled',
  });
  structuralModes$ = this.structuralModes.asObservable();

  // Helper method to get remote URL by structural sub type
  private getRemoteUrlBySubType(subType: StructuralSubType) {
    return this.remotes$.pipe(
      map((remotes) => this.mergeOverrideRemotesURLsFromLocalStorage(remotes)),
      map(
        (remotes) =>
          remotes.find((remote) => remote.structuralSubType === subType)
            ?.remoteEntryUrl
      )
    );
  }

  private mergeOverrideRemotesURLsFromLocalStorage(
    remotes: MfeRemoteDto[]
  ): MfeRemoteDto[] {
    const updatedRemotes = remotes.map((remote) => {
      const localStorageKey = `mfe-remotes:${remote._id}`;
      const remoteEntryUrl = localStorage.getItem(localStorageKey);
      if (remoteEntryUrl) return { ...remote, remoteEntryUrl };

      // Each deployment retires old chunks. Refresh the unversioned manifest once
      // per page load, leaving pinned URLs and local development overrides intact.
      const entry = remote.remoteEntryUrl;
      if (
        entry?.startsWith('https://beta.ngx-workshop.io/remotes/') &&
        entry.endsWith('/remoteEntry.js') &&
        (remote.structuralSubType === 'header' ||
          ['document-editor', 'assessment-tests', 'coding-labs-editor', 'ai-publisher'].includes(
            toSlug(remote.name)
          ))
      ) {
        return { ...remote, remoteEntryUrl: `${entry}?v=${this.entryVersion}` };
      }
      return remote;
    });
    return updatedRemotes;
  }

  // This will be called when the router navigates to a new page
  setStructuralMode(partial: Partial<StructuralOverridesDto>) {
    this.structuralModes.next({
      ...this.structuralModes.value,
      ...partial,
    });
  }

  // Called during provideAppInitializer
  loadMfeRemotes() {
    return this.http
      .get<MfeRemoteDto[]>('/api/mfe-remotes/domain/admin')
      .pipe(tap((remotes) => this.remotes.next(remotes)));
  }

  /**
   * Build `Routes` from current user-journey remotes.
   * Path = slug(name), remoteEntry = remoteEntryUrl
   */
  async buildUserJourneyRoutes(): Promise<Routes> {
    this.logger.info('MfeRegistryService', {
      message: 'Building dynamic routes from remotes',
      data: this.remotes.value.map((r) => ({
        Name: r.name,
        'Remote Entry': r.remoteEntryUrl,
        Id: r._id,
      })),
    });
    return this.mergeOverrideRemotesURLsFromLocalStorage(this.remotes.value)
      .filter((r) => r.type === 'user-journey')
      .map((r) => ({
        path: toSlug(r.name),
        data: { structuralOverrides: r.structuralOverrides },
        canActivate: r.requiresAuth ? [userAuthenticatedGuard] : [],
        // Load either component or routes based on `useRoutes` flag
        loadComponent: !r.useRoutes
          ? () =>
              loadRemoteModule({
                type: 'module',
                remoteEntry: r.remoteEntryUrl,
                exposedModule: './Component',
              }).then((m) => {
                this.logger.warning('MfeRegistryService', {
                  message: `Loading remote component for ${r.name}`,
                  data: m.App,
                });
                return m.App;
              })
          : undefined,
        loadChildren: r.useRoutes
          ? () =>
              loadRemoteModule({
                type: 'module',
                remoteEntry: r.remoteEntryUrl,
                exposedModule: './Routes',
              }).then((m) => {
                this.logger.warning('MfeRegistryService', {
                  message: `Loading remote routes for ${r.name}`,
                  data: m.Routes,
                });
                return m.Routes;
              })
          : undefined,
      }));
  }

  /**
   * Register dynamic routes on the router. Optionally merge with provided static routes.
   * Call this after `loadMfeRemotes()` resolves (e.g., from an APP_INITIALIZER).
   */
  registerUserJourneyRoutes(router: Router, staticRoutes: Routes = []): void {
    this.buildUserJourneyRoutes().then((dynamic) => {
      router.resetConfig([...staticRoutes, ...dynamic]);

      this.logger.info('MfeRegistryService', {
        message: 'Registered dynamic routes',
        data: dynamic.map((r) => ({
          Route: r.path,
          ...((r.data?.['structuralOverrides'] ??
            {}) as StructuralOverridesDto),
        })),
      });
    });
  }
}
