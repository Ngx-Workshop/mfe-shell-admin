import {
  provideHttpClient,
  withInterceptors,
  withInterceptorsFromDi,
} from '@angular/common/http';
import {
  ApplicationConfig,
  importProvidersFrom,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import { MAT_DIALOG_DEFAULT_OPTIONS } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconRegistry } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { provideAnimations } from '@angular/platform-browser/animations';
import { provideRouter, Router, withViewTransitions } from '@angular/router';
import { provideAssetManager } from '@tmdjr/ngx-asset-manager';
import { NGX_EDITORJS_OPTIONS } from '@tmdjr/ngx-editor-js2';
import {
  NgxEditorJs2BlockquotesComponent,
  NgxEditorJs2BlockquotesClientComponent,
} from '@tmdjr/ngx-editor-js2-blockquotes';
import {
  NgxEditorJs2CodemirrorComponent,
  NgxEditorJs2CodemirrorClientComponent,
} from '@tmdjr/ngx-editor-js2-codemirror';
import {
  NgxEditorJs2ImageComponent,
  NgxEditorJs2ImageClientComponent,
} from '@tmdjr/ngx-editor-js2-image';
import {
  NgxEditorJs2MermaidjsComponent,
  NgxEditorJs2MermaidjsClientComponent,
} from '@tmdjr/ngx-editor-js2-mermaidjs';
import {
  NgxEditorJs2MfeLoaderComponent,
  NgxEditorJs2MfeLoaderClientComponent,
} from '@tmdjr/ngx-editor-js2-mfe-loader';
import {
  NgxEditorJs2PanelComponent,
  NgxEditorJs2PanelClientComponent,
} from '@tmdjr/ngx-editor-js2-panel';
import {
  NgxEditorJs2PopQuizComponent,
  NgxEditorJs2PopQuizClientComponent,
} from '@tmdjr/ngx-editor-js2-pop-quiz';
import { provideLocalStorageBroker } from '@tmdjr/ngx-local-storage-client';
import { provideWorkshopThemes } from './workshop-themes';
import {
  authInterceptor,
  NGX_USER_METADATA_CONFIG,
} from '@tmdjr/ngx-user-metadata';
import { firstValueFrom, forkJoin, tap } from 'rxjs';
import { routes } from './app.routes';
import { MfeRegistryService } from './services/mfe-registry.service';
import { NavigationalListService } from './services/navigational-list.service';

function initializerFn() {
  const mfeRegistryService = inject(MfeRegistryService);
  const navigationalListService = inject(NavigationalListService);
  const router = inject(Router);
  return firstValueFrom(
    forkJoin([
      navigationalListService.getMenuHierarchy$('ADMIN'),
      mfeRegistryService
        .loadMfeRemotes()
        .pipe(
          tap(() =>
            mfeRegistryService.registerUserJourneyRoutes(router, routes)
          )
        ),
    ])
  );
}

export const appConfig: ApplicationConfig = {
  providers: [
    // Load the Material entry points together before remotes start so fields
    // and controls share the same MatFormFieldControl token across bundles.
    importProvidersFrom(MatFormFieldModule, MatInputModule, MatSelectModule),
    provideAppInitializer(initializerFn),
    provideWorkshopThemes(),
    provideAppInitializer(() => {
      inject(MatIconRegistry).setDefaultFontSetClass(
        'material-symbols-outlined',
        'mat-ligature-font'
      );
    }),
    provideAnimations(),
    provideHttpClient(
      withInterceptorsFromDi(),
      withInterceptors([authInterceptor])
    ),
    provideAssetManager({ apiUrl: '/api/uploader' }),
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideRouter(
      routes,
      withViewTransitions({
        // optional: you can add logic here later (skip transitions for query/fragment-only changes)
      })
    ),
    ...provideLocalStorageBroker({
      iframeUrl:
        'https://beta.ngx-workshop.io/assets/ngx-broker/ngx-local-storage-broker.html',
      brokerOrigin: 'https://beta.ngx-workshop.io',
      namespace: 'mfe-remotes',
      requestTimeoutMs: 3000,
    }),
    // Configure the ngx-user-metadata package to redirect to sign-in page for demo
    {
      provide: NGX_USER_METADATA_CONFIG,
      useValue: {
        redirectUrl: 'https://auth.ngx-workshop.io/',
      },
    },
    {
      provide: MAT_DIALOG_DEFAULT_OPTIONS,
      useValue: {
        backdropClass: 'blur-backdrop',
      },
    },
    {
      provide: NGX_EDITORJS_OPTIONS,
      useValue: {
        // Share the matching viewer without bundling a second set of plugins in the remote.
        viewerClients: {
          NgxEditorJs2BlockquotesComponent:
            NgxEditorJs2BlockquotesClientComponent,
          NgxEditorJs2CodemirrorComponent:
            NgxEditorJs2CodemirrorClientComponent,
          NgxEditorJs2ImageComponent: NgxEditorJs2ImageClientComponent,
          NgxEditorJs2MermaidjsComponent: NgxEditorJs2MermaidjsClientComponent,
          NgxEditorJs2MfeLoaderComponent: NgxEditorJs2MfeLoaderClientComponent,
          NgxEditorJs2PanelComponent: NgxEditorJs2PanelClientComponent,
          NgxEditorJs2PopQuizComponent: NgxEditorJs2PopQuizClientComponent,
        },
        consumerSupportedBlocks: [
          {
            name: 'MermaidJs',
            component: NgxEditorJs2MermaidjsComponent,
            componentInstanceName: 'NgxEditorJs2MermaidjsComponent',
          },
          {
            name: 'Panel',
            component: NgxEditorJs2PanelComponent,
            componentInstanceName: 'NgxEditorJs2PanelComponent',
          },
          {
            name: 'Image',
            component: NgxEditorJs2ImageComponent,
            componentInstanceName: 'NgxEditorJs2ImageComponent',
          },
          {
            name: 'Blockquote',
            component: NgxEditorJs2BlockquotesComponent,
            componentInstanceName: 'NgxEditorJs2BlockquotesComponent',
          },
          {
            name: 'Codemirror',
            component: NgxEditorJs2CodemirrorComponent,
            componentInstanceName: 'NgxEditorJs2CodemirrorComponent',
          },
          {
            name: 'Pop Quiz',
            component: NgxEditorJs2PopQuizComponent,
            componentInstanceName: 'NgxEditorJs2PopQuizComponent',
          },
          {
            name: 'MFE Loader',
            component: NgxEditorJs2MfeLoaderComponent,
            componentInstanceName: 'NgxEditorJs2MfeLoaderComponent',
          },
        ],
      },
    },
    {
      provide: MAT_DIALOG_DEFAULT_OPTIONS,
      useValue: {
        backdropClass: 'blur-backdrop',
      },
    },
  ],
};
