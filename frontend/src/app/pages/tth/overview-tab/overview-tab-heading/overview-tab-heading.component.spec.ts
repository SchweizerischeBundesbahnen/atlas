import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { OverviewTabHeadingComponent } from './overview-tab-heading.component';
import { AppTestingModule } from '../../../../app.testing.module';
import { HearingStatus } from '../../../../api';
import moment from 'moment';
import { DisplayDatePipe } from '../../../../core/pipe/display-date.pipe';
import { TranslatePipe } from '@ngx-translate/core';
import { OverviewToTabShareDataService } from '../service/overview-to-tab-share-data.service';

describe('TimetableHearingOverviewTabHeadingComponent', () => {
  let component: OverviewTabHeadingComponent;
  let fixture: ComponentFixture<OverviewTabHeadingComponent>;
  let service: OverviewToTabShareDataService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AppTestingModule, OverviewTabHeadingComponent, DisplayDatePipe],
      providers: [{ provide: TranslatePipe }, OverviewToTabShareDataService],
    });

    fixture = TestBed.createComponent(OverviewTabHeadingComponent);
    fixture.componentRef.setInput('isPlannedTimetableHearingYearFound', false);
    fixture.componentRef.setInput('isTimetableHearingYearFound', false);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('cantonShort', 'BE');
    fixture.componentRef.setInput('hearingStatus', HearingStatus.Active);
    fixture.componentRef.setInput('foundTimetableHearingYear', {
      timetableYear: 2000,
      hearingFrom: moment().toDate(),
      hearingTo: moment().toDate(),
    });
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
});
