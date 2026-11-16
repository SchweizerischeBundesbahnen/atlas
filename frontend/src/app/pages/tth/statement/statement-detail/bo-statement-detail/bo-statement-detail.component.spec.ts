import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BoStatementDetailComponent } from './bo-statement-detail.component';
import { translateServiceProvider } from '../../../../../app.testing.mocks';
import { provideHttpClient } from '@angular/common/http';
import { statement } from '../../statement-test-util';
import { ActivatedRoute, Router } from '@angular/router';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { SwissCanton } from '../../../../../api';
import { Pages } from '../../../../pages';

describe('BoStatementDetail', () => {
  let component: BoStatementDetailComponent;
  let fixture: ComponentFixture<BoStatementDetailComponent>;
  let router: Router;

  beforeEach(() => {
    const activatedRoute = {
      snapshot: {
        data: {
          statement: statement,
        },
        params: {
          canton: 'be',
        },
      },
    };
    TestBed.configureTestingModule({
      imports: [BoStatementDetailComponent],
      providers: [
        provideZonelessChangeDetection(),
        translateServiceProvider,
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: ActivatedRoute,
          useValue: activatedRoute,
        },
      ],
    });

    router = TestBed.inject(Router);
    fixture = TestBed.createComponent(BoStatementDetailComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should only list anonymous documents', () => {
    expect(component.anonymDocuments().map((document) => document.id)).toEqual([1]);
  });

  it('should show statement when statementAnonymous is true', () => {
    component.statement.set({ ...statement, statementAnonymous: true });

    expect(component.statementTextField()).toBe(component.statementForm.statement);
  });

  it('should show anonymousStatement when statementAnonymous is false', () => {
    component.statement.set({ ...statement, statementAnonymous: false });

    expect(component.statementTextField()).toBe(component.statementForm.anonymousStatement);
  });

  it('should render the form read-only', () => {
    expect(component.statementForm().disabled()).toBe(true);
    expect(component.statementForm.statement().value()).toBe(statement.statement);
  });

  it('should go to dossier', () => {
    //given
    component.statement.set({
      id: 1,
      swissCanton: SwissCanton.Bern,
      statement: 'Öper isch am YB-Match gsi',
      statementSender: {
        emails: new Set('fan@yb.ch'),
      },
      dossierId: 123,
    });

    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    //when
    component.goToDossier();
    //then
    expect(router.navigate).toHaveBeenCalledWith(['../..', Pages.TTH_DOSSIERS.path, 123], expect.any(Object));
  });
});
