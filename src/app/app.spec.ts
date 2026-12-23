import { ViewportScroller } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { NgxUserMetadataService } from '@tmdjr/ngx-user-metadata';
import { WorkshopLogger } from '@tmdjr/ngx-workshop-logger';
import { Subject } from 'rxjs';
import { App } from './app';
import { MfeRegistryService } from './services/mfe-registry.service';

describe('Admin authoring navigation', () => {
  it('resets on page changes and preserves the viewport for filters and other journeys', () => {
    const events = new Subject<NavigationEnd>();
    const scrollToPosition = jasmine.createSpy('scrollToPosition');
    TestBed.configureTestingModule({
      providers: [
        { provide: Router, useValue: { url: '/', events } },
        { provide: ActivatedRoute, useValue: {} },
        { provide: MfeRegistryService, useValue: { setStructuralMode() {} } },
        { provide: NgxUserMetadataService, useValue: { userMetadata$: new Subject() } },
        { provide: WorkshopLogger, useValue: { info() {} } },
        { provide: ViewportScroller, useValue: { scrollToPosition } },
      ],
    });
    TestBed.runInInjectionContext(() => new App());
    const navigate = (url: string) => events.next(new NavigationEnd(1, url, url));
    navigate('/coding-labs-editor/coding-labs');
    navigate('/coding-labs-editor/coding-labs?q=sum');
    navigate('/coding-labs-editor/coding-labs/id/editor');
    navigate('/document-editor/angular/workshop-list');
    navigate('/assessment-tests');
    navigate('/ai-publisher/overview');
    navigate('/ai-publisher/new');
    navigate('/ai-publisher/new?draft=abc');
    navigate('/ai-publisher/requests/abc');
    navigate('/admin-dashboard');
    expect(scrollToPosition).toHaveBeenCalledTimes(7);
    expect(scrollToPosition).toHaveBeenCalledWith([0, 0]);
  });
});
