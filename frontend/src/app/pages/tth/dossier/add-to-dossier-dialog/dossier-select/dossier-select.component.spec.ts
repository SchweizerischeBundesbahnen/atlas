import { Injector, provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, type Mocked, vi } from 'vitest';
import { DossierSelectComponent } from './dossier-select.component';
import { of, throwError } from 'rxjs';
import { form } from '@angular/forms/signals';
import { DossierInternalService } from '../../../../../api/service/tth/dossier-internal.service';
import { ContainerTthDossier } from '../../../../../api/model/containerTthDossier';
import { SwissCanton } from '../../../../../api';
import { DossierStatus } from '../../../../../api/model/dossierStatus';
import { TthDossier } from '../../../../../api/model/tthDossier';
import { translateServiceProvider } from '../../../../../app.testing.mocks';

describe('DossierSelectComponent', () => {
  let component: DossierSelectComponent;
  let fixture: ComponentFixture<DossierSelectComponent>;

  const dossierInternalService: Mocked<Pick<DossierInternalService, 'getOverview'>> = {
    getOverview: vi.fn(),
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [DossierSelectComponent],
      providers: [
        provideZonelessChangeDetection(),
        translateServiceProvider,
        {
          provide: DossierInternalService,
          useValue: dossierInternalService,
        },
      ],
    });

    fixture = TestBed.createComponent(DossierSelectComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('canton', SwissCanton.Bern);
    fixture.componentRef.setInput('statusRestriction', [DossierStatus.Added]);
    const dossierForm = form(signal<{ dossier: TthDossier | null }>({ dossier: null }), {
      injector: TestBed.inject(Injector),
    });
    fixture.componentRef.setInput('field', dossierForm.dossier);
    fixture.detectChanges();
  });

  it('should search for dossier', () => {
    const searchResult: ContainerTthDossier = {
      objects: [
        {
          id: 1,
          topic: 'Dossier 1',
          swissCanton: SwissCanton.Bern,
          statementIds: [],
          questions: [],
        },
      ],
    };
    dossierInternalService.getOverview.mockReturnValue(of(searchResult));
    fixture.componentRef.setInput('year', 2026);
    fixture.detectChanges();
    component.search('testQuery');
    fixture.detectChanges();
    expect(dossierInternalService.getOverview).toHaveBeenCalledTimes(1);
    expect(dossierInternalService.getOverview).toHaveBeenCalledWith(
      2026,
      SwissCanton.Bern,
      undefined,
      ['testQuery'],
      [DossierStatus.Added]
    );
    expect(component.searchResults()).toEqual(searchResult.objects!);
  });

  it('should keep searching after a failed search', () => {
    const dossier: TthDossier = { id: 2, topic: 'Dossier 2', swissCanton: SwissCanton.Bern, statementIds: [], questions: [] };
    dossierInternalService.getOverview.mockReturnValueOnce(throwError(() => new Error('server error')));
    component.search('failing');
    expect(component.searchResults()).toEqual([]);

    dossierInternalService.getOverview.mockReturnValueOnce(of({ objects: [dossier] }));
    component.search('working');

    expect(component.searchResults()).toEqual([dossier]);
  });
});
