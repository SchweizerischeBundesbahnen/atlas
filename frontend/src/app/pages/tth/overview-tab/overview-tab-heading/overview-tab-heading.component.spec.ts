import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { inputBinding, provideZonelessChangeDetection, signal } from '@angular/core';
import { TranslatePipe } from '@ngx-translate/core';
import moment from 'moment';

import { OverviewTabHeadingComponent } from './overview-tab-heading.component';
import { AppTestingModule } from '../../../../app.testing.module';
import { HearingStatus, TimetableHearingYear } from '../../../../api';
import { DisplayDatePipe } from '../../../../core/pipe/display-date.pipe';
import { OverviewToTabShareDataService } from '../service/overview-to-tab-share-data.service';

const hearingYear2000: TimetableHearingYear = {
  timetableYear: 2000,
  hearingFrom: moment().toDate(),
  hearingTo: moment().toDate(),
};

const hearingYear2031: TimetableHearingYear = {
  timetableYear: 2031,
  hearingFrom: moment().toDate(),
  hearingTo: moment().toDate(),
};

describe('TimetableHearingOverviewTabHeadingComponent', () => {
  let component: OverviewTabHeadingComponent;
  let fixture: ComponentFixture<OverviewTabHeadingComponent>;
  let service: OverviewToTabShareDataService;
  let cantonShortInput: ReturnType<typeof signal<string>>;
  let foundTimetableHearingYearInput: ReturnType<typeof signal<TimetableHearingYear>>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AppTestingModule, OverviewTabHeadingComponent, DisplayDatePipe],
      providers: [provideZonelessChangeDetection(), { provide: TranslatePipe }, OverviewToTabShareDataService],
    });

    const cantonShortInputName: keyof OverviewTabHeadingComponent = 'cantonShort';
    const hearingStatusInputName: keyof OverviewTabHeadingComponent = 'hearingStatus';
    const foundTimetableHearingYearInputName: keyof OverviewTabHeadingComponent = 'foundTimetableHearingYear';
    const isPlannedTimetableHearingYearFoundInputName: keyof OverviewTabHeadingComponent =
      'isPlannedTimetableHearingYearFound';
    const isTimetableHearingYearFoundInputName: keyof OverviewTabHeadingComponent = 'isTimetableHearingYearFound';

    cantonShortInput = signal('BE');
    foundTimetableHearingYearInput = signal(hearingYear2000);

    fixture = TestBed.createComponent(OverviewTabHeadingComponent, {
      bindings: [
        inputBinding(cantonShortInputName, cantonShortInput),
        inputBinding(hearingStatusInputName, () => HearingStatus.Active),
        inputBinding(foundTimetableHearingYearInputName, foundTimetableHearingYearInput),
        inputBinding(isPlannedTimetableHearingYearFoundInputName, () => false),
        inputBinding(isTimetableHearingYearFoundInputName, () => false),
      ],
    });
    component = fixture.componentInstance;
    service = TestBed.inject(OverviewToTabShareDataService);

    fixture.detectChanges();
  });

  it('should return when hearingStatus is Active', () => {
    service.setHearingStatus(HearingStatus.Active);

    expect(component.isHearingYearActive()).toBeTruthy();
  });

  it('should return when hearingStatus is Planned', () => {
    service.setHearingStatus(HearingStatus.Planned);

    expect(component.isHearingYearPlanned()).toBeTruthy();
  });

  it('should return when hearingStatus is Archived', () => {
    service.setHearingStatus(HearingStatus.Archived);

    expect(component.isHearingYearArchived()).toBeTruthy();
  });

  it('should refresh the canton flag when the cantonShort input changes', async () => {
    expect(fixture.nativeElement.querySelector('.flag').getAttribute('src')).toContain('/BE.svg');

    cantonShortInput.set('zh');
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('.flag').getAttribute('src')).toContain('/ZH.svg');
  });

  it('should refresh the rendered year when the foundTimetableHearingYear input changes', async () => {
    expect(fixture.nativeElement.textContent).toContain('2000');

    foundTimetableHearingYearInput.set(hearingYear2031);
    await fixture.whenStable();

    expect(fixture.nativeElement.textContent).toContain('2031');
    expect(fixture.nativeElement.textContent).not.toContain('2000');
  });

  it('should refresh the rendered section when the shared hearing status signal changes', async () => {
    expect(fixture.nativeElement.textContent).toContain('2000');

    service.setHearingStatus(HearingStatus.Planned);
    await fixture.whenStable();

    expect(component.isHearingYearPlanned()).toBe(true);
    expect(fixture.nativeElement.textContent).not.toContain('2000');
  });
});
