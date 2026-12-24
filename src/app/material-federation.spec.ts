import { APP_INITIALIZER } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { appConfig } from './app.config';

describe('Admin shell Material federation', () => {
  it('loads the field and both control modules before a remote is mounted', () => {
    // No fixture imports here. The shell itself must consume all three entry
    // points before a remote can supply a different MatFormFieldControl token.
    TestBed.configureTestingModule({ providers: appConfig.providers });
    TestBed.overrideProvider(APP_INITIALIZER, { useValue: [] });

    expect(TestBed.inject(MatFormFieldModule)).toBeInstanceOf(MatFormFieldModule);
    expect(TestBed.inject(MatInputModule)).toBeInstanceOf(MatInputModule);
    expect(TestBed.inject(MatSelectModule)).toBeInstanceOf(MatSelectModule);
  });
});
