import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, type Mocked, vi } from 'vitest';
import { provideZonelessChangeDetection } from '@angular/core';
import { By } from '@angular/platform-browser';
import { TthOverviewBaseComponent } from './tth-overview-base.component';
import { HearingStatus, TimetableHearingYear } from '../../../api';
import moment from 'moment';
import { ActivatedRoute, NavigationEnd, Router } from '@angular/router';
import { OverviewToTabShareDataService } from '../overview-tab/service/overview-to-tab-share-data.service';
import { TableService } from '../../../core/components/table/table.service';
import { of, Subject } from 'rxjs';
import { TimetableHearingYearInternalService } from '../../../api/service/tth/timetable-hearing-year-internal.service';
import { TranslatePipe } from '@ngx-translate/core';
import { translateServiceProvider } from '../../../app.testing.mocks';
import { TthUtils } from '../util/tth-utils';

const mockTimetableHearingYearsService: Mocked<Pick<TimetableHearingYearInternalService, 'getHearingYears'>> = {
  getHearingYears: vi.fn(),
};

const hearingYear2024: TimetableHearingYear = {
  timetableYear: 2024,
  hearingFrom: moment().toDate(),
  hearingTo: moment().toDate(),
};

const hearingYear2025: TimetableHearingYear = {
  timetableYear: 2025,
  hearingFrom: moment().toDate(),
  hearingTo: moment().toDate(),
};

const hearingYear2026: TimetableHearingYear = {
  timetableYear: 2026,
  hearingFrom: moment().toDate(),
  hearingTo: moment().toDate(),
};

describe('TthOverviewBaseComponent', () => {
  let component: TthOverviewBaseComponent;
  let fixture: ComponentFixture<TthOverviewBaseComponent>;
  let route: ActivatedRoute;
  let tableService: Mocked<Pick<TableService, 'resetTableSettings'>>;
  let overviewToTabService: OverviewToTabShareDataService;
  let routerEventsSubject: Subject<NavigationEnd>;

  beforeEach(() => {
    routerEventsSubject = new Subject();

    const routerSpy = {
      navigate: vi.fn().mockResolvedValue(true),
      events: routerEventsSubject.asObservable(),
      url: '/tth/ch/active/statements',
    };

    tableService = {
      resetTableSettings: vi.fn(),
    };

    TestBed.configureTestingModule({
      imports: [TthOverviewBaseComponent],
      providers: [
        provideZonelessChangeDetection(),
        {
          provide: TimetableHearingYearInternalService,
          useValue: mockTimetableHearingYearsService,
        },
        OverviewToTabShareDataService,
        { provide: Router, useValue: routerSpy },
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              data: { hearingStatus: HearingStatus.Active },
              params: { canton: 'ch' },
              queryParams: {},
            },
          },
        },
        { provide: TableService, useValue: tableService },
        { provide: TranslatePipe },
        translateServiceProvider,
      ],
    });

    fixture = TestBed.createComponent(TthOverviewBaseComponent);
    component = fixture.componentInstance;
    route = TestBed.inject(ActivatedRoute);
    overviewToTabService = TestBed.inject(OverviewToTabShareDataService);

    mockTimetableHearingYearsService.getHearingYears.mockReturnValue(of([hearingYear2024, hearingYear2025]));

    overviewToTabService.setCantonShort('ZH');
    overviewToTabService.setTimetableHearingYear({
      timetableYear: 2024,
      hearingFrom: new Date(),
      hearingTo: new Date(),
    });
    overviewToTabService.setTimetableHearingYearLoading(false);
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('Initialization', () => {
    it('should load timetable hearing years for Active status', () => {
      fixture.detectChanges();

      expect(mockTimetableHearingYearsService.getHearingYears).toHaveBeenCalledWith([HearingStatus.Active]);
      expect(component.timetableYear()).toEqual(hearingYear2024);
    });

    it('should set noTimetableHearingYearFound when no years exist', () => {
      mockTimetableHearingYearsService.getHearingYears.mockReturnValue(of([]));

      fixture.detectChanges();

      expect(component.isTimetableHearingYearFound()).toBe(false);
    });
  });

  describe('Hearing Status', () => {
    it('should handle Planned hearing status', () => {
      route.snapshot.data = { hearingStatus: HearingStatus.Planned };

      fixture.detectChanges();

      expect(component.isHearingYearActive()).toBeFalsy();
      expect(component.isHearingYearPlanned()).toBeTruthy();
      expect(mockTimetableHearingYearsService.getHearingYears).toHaveBeenCalledWith([HearingStatus.Planned]);
    });

    it('should handle Archived hearing status', () => {
      route.snapshot.data = { hearingStatus: HearingStatus.Archived };
      vi.spyOn(TthUtils, 'isHearingStatusArchived').mockReturnValue(true);
      vi.spyOn(component, 'initOverviewArchivedTable').mockImplementation(() => {});

      fixture.detectChanges();

      expect(component.hearingStatus()).toBe(HearingStatus.Archived);
    });
  });

  describe('Archived Table Initialization', () => {
    it('should initialize archived table when hearing status is archived', () => {
      route.snapshot.data = { hearingStatus: HearingStatus.Archived };
      vi.spyOn(component, 'initOverviewArchivedTable').mockImplementation(() => {});

      fixture.detectChanges();

      expect(component.initOverviewArchivedTable).toHaveBeenCalledTimes(1);
    });
  });

  describe('changeSelectedCantonFromDropdown', () => {
    beforeEach(() => {
      fixture.detectChanges();
      overviewToTabService.setTimetableHearingYear({
        timetableYear: 2024,
        hearingFrom: new Date(),
        hearingTo: new Date(),
      });
    });

    it('should change canton and navigate', () => {
      vi.spyOn(overviewToTabService, 'setCantonShort');
      vi.spyOn(component, 'navigateTo').mockImplementation(() => {});

      component.changeSelectedCantonFromDropdown('ZH');

      expect(overviewToTabService.setCantonShort).toHaveBeenCalledWith('zh');
      expect(component.navigateTo).toHaveBeenCalledWith('zh', 2024);
      expect(tableService.resetTableSettings).toHaveBeenCalledTimes(1);
    });

    it('should convert canton to lowercase', () => {
      vi.spyOn(overviewToTabService, 'setCantonShort');
      vi.spyOn(component, 'navigateTo').mockImplementation(() => {});

      component.changeSelectedCantonFromDropdown('BE');

      expect(overviewToTabService.setCantonShort).toHaveBeenCalledWith('be');
      expect(component.navigateTo).toHaveBeenCalledWith('be', 2024);
    });
  });

  describe('changeSelectedYearFromDropdown', () => {
    beforeEach(() => {
      fixture.detectChanges();
      overviewToTabService.setTimetableHearingYear({
        timetableYear: 2024,
        hearingFrom: new Date(),
        hearingTo: new Date(),
      });
      overviewToTabService.setCantonShort('ZH');
    });

    it('should change year and navigate', () => {
      vi.spyOn(overviewToTabService, 'setYearSelection');
      vi.spyOn(component, 'navigateTo').mockImplementation(() => {});

      component.changeSelectedYearFromDropdown(2025);

      expect(overviewToTabService.setYearSelection).toHaveBeenCalledWith(2025);
      expect(component.yearSelection()).toBe(2025);
      expect(component.navigateTo).toHaveBeenCalledWith('zh', 2025);
      expect(tableService.resetTableSettings).toHaveBeenCalledTimes(1);
    });

    it('should update timetable hearing year object', () => {
      overviewToTabService.setCantonShort('BE');

      vi.spyOn(overviewToTabService, 'setTimetableHearingYear');
      vi.spyOn(component, 'navigateTo').mockImplementation(() => {});

      component.changeSelectedYearFromDropdown(2026);

      expect(component.yearSelection()).toBe(2026);
    });
  });

  describe('asynchronous year dropdown refresh under OnPush', () => {
    let hearingYears$: Subject<TimetableHearingYear[]>;

    beforeEach(() => {
      hearingYears$ = new Subject<TimetableHearingYear[]>();
      mockTimetableHearingYearsService.getHearingYears.mockReturnValue(hearingYears$);
      route.snapshot.data = { hearingStatus: HearingStatus.Archived };
    });

    it('should render year dropdown options that arrive after the initial render', async () => {
      fixture.detectChanges();

      expect(component.yearDropdownOptions()).toEqual([]);
      expect(fixture.debugElement.query(By.css('atlas-select[dataCy=selectTthYear]'))).toBeNull();

      hearingYears$.next([{ ...hearingYear2024 }, { ...hearingYear2025 }]);
      await fixture.whenStable();

      expect(component.yearDropdownOptions()).toEqual([2025, 2024]);

      const yearSelect = fixture.debugElement.query(By.css('atlas-select[dataCy=selectTthYear]'));
      expect(yearSelect).toBeTruthy();
      expect(yearSelect.componentInstance.options()).toEqual([2025, 2024]);
      expect(yearSelect.componentInstance.field()().value()).toBe(2025);
    });

    it('should render the canton dropdown once a hearing year was found', async () => {
      fixture.detectChanges();

      expect(fixture.debugElement.query(By.css('atlas-select[dataCy=swissCanton]'))).toBeNull();

      hearingYears$.next([{ ...hearingYear2024 }]);
      await fixture.whenStable();

      const cantonSelect = fixture.debugElement.query(By.css('atlas-select[dataCy=swissCanton]'));
      expect(cantonSelect).toBeTruthy();
      expect(cantonSelect.componentInstance.field()().value()).toBe('ZH');
    });

    it('should render the empty state when no hearing year exists for the selection', async () => {
      fixture.detectChanges();

      hearingYears$.next([]);
      await fixture.whenStable();

      expect(component.isTimetableHearingYearFound()).toBe(false);
      expect(component.yearDropdownOptions()).toEqual([]);
      expect(fixture.debugElement.query(By.css('atlas-select[dataCy=selectTthYear]'))).toBeNull();
      expect(fixture.debugElement.query(By.css('atlas-select[dataCy=swissCanton]'))).toBeNull();
    });

    it('should refresh the rendered year selection when the shared signal changes asynchronously', async () => {
      fixture.detectChanges();

      hearingYears$.next([{ ...hearingYear2024 }, { ...hearingYear2025 }]);
      await fixture.whenStable();

      const yearSelect = fixture.debugElement.query(By.css('atlas-select[dataCy=selectTthYear]'));
      expect(yearSelect.componentInstance.field()().value()).toBe(2025);

      overviewToTabService.setYearSelection(2024);
      await fixture.whenStable();

      expect(yearSelect.componentInstance.field()().value()).toBe(2024);
    });
  });

  describe('defaultDropdownCantonSelection', () => {
    it('should resolve the routed canton on init', () => {
      fixture.detectChanges();

      expect(component.defaultDropdownCantonSelection()).toBe('ZH');
    });

    it('should be undefined when the canton is not part of the dropdown options', () => {
      overviewToTabService.setCantonShort('XX');

      fixture.detectChanges();

      expect(component.defaultDropdownCantonSelection()).toBeUndefined();
    });
  });

  describe('year dropdown reactivity in isolation', () => {
    // Reloads the hearing years while every *other* shared signal keeps its previous value
    // (same object references, same selection). Only `yearDropdownOptions` changes, so this
    // fails if that field is not a signal - nothing else would mark the view dirty.
    it('should re-render the year options when only the option list changes', async () => {
      route.snapshot.data = { hearingStatus: HearingStatus.Archived };
      route.snapshot.queryParams = { year: 2025 };
      mockTimetableHearingYearsService.getHearingYears.mockReturnValue(of([hearingYear2024, hearingYear2025]));

      fixture.detectChanges();

      const yearSelect = fixture.debugElement.query(By.css('atlas-select[dataCy=selectTthYear]'));
      expect(yearSelect.componentInstance.options()).toEqual([2025, 2024]);

      const timetableYearBefore = component.timetableYear();
      const yearSelectionBefore = component.yearSelection();

      mockTimetableHearingYearsService.getHearingYears.mockReturnValue(
        of([hearingYear2024, hearingYear2025, hearingYear2026])
      );
      routerEventsSubject.next(new NavigationEnd(1, '/tth/zh/archived/statements', '/tth/zh/archived/statements'));

      await fixture.whenStable();

      // nothing else changed identity -> only the options signal could have triggered the refresh
      expect(component.timetableYear()).toBe(timetableYearBefore);
      expect(component.yearSelection()).toBe(yearSelectionBefore);
      expect(yearSelect.componentInstance.options()).toEqual([2026, 2025, 2024]);
    });
  });
});
