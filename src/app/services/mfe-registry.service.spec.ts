import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { firstValueFrom } from 'rxjs';
import { TestBed } from '@angular/core/testing';
import type { MfeRemoteDto } from '@tmdjr/ngx-mfe-orchestrator-contracts';
import { LocalStorageBrokerService } from '@tmdjr/ngx-local-storage-client';
import { WorkshopLogger } from '@tmdjr/ngx-workshop-logger';
import { MfeRegistryService } from './mfe-registry.service';

describe('MfeRegistryService domain loading', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: LocalStorageBrokerService, useValue: {} },
        { provide: WorkshopLogger, useValue: {} },
      ],
    });
  });

  it('refreshes authoring entries once per shell session and respects overrides', async () => {
    const service = TestBed.inject(MfeRegistryService);
    const header = 'https://beta.ngx-workshop.io/remotes/mfe-structural-header/remoteEntry.js';
    const local = 'http://localhost:4201/remoteEntry.js';
    const override = spyOn(window.Storage.prototype, 'getItem').and.returnValue(null);
    const setHeader = (remoteEntryUrl: string) =>
      service.remotes.next([
        {
          _id: 'test-header',
          name: 'Header',
          type: 'structural',
          structuralSubType: 'header',
          remoteEntryUrl,
        },
      ] as MfeRemoteDto[]);
    const readHeader = () => firstValueFrom(service.headerRemoteUrl$);
    setHeader(header);
    const first = await readHeader();
    expect(first).toMatch(header + '\\?v=[a-z0-9]+$');
    expect(await readHeader()).toBe(first);
    expect(service.remotes.value[0].remoteEntryUrl).toBe(header);
    setHeader(header + '?release=1');
    expect(await readHeader()).toBe(header + '?release=1');
    setHeader(header);
    override.and.returnValue(local);
    expect(await readHeader()).toBe(local);
  });

  it('requests its shell domain and keeps server-selected records regardless of legacy flags', () => {
    const service = TestBed.inject(MfeRegistryService);
    const http = TestBed.inject(HttpTestingController);
    const remotes = [
      { _id: 'one', type: 'user-journey', isAdmin: false },
    ] as MfeRemoteDto[];
    let received: MfeRemoteDto[] = [];
    service.loadMfeRemotes().subscribe((value) => (received = value));
    http.expectOne('/api/mfe-remotes/domain/admin').flush(remotes);
    expect(received).toEqual(remotes);
    expect(service.remotes.value).toEqual(remotes);
    http.verify();
  });
});
