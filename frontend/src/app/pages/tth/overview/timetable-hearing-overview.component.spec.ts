import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it, beforeEach, vi, type Mocked } from 'vitest';
import { provideZonelessChangeDetection } from '@angular/core';
import { By } from '@angular/platform-browser';

import { TimetableHearingOverviewComponent } from './timetable-hearing-overview.component';
import { CantonCardComponent } from './canton-card/canton-card.component';
import { AppTestingModule } from '../../../app.testing.module';
import { OverviewToTabShareDataService } from '../overview-tab/service/overview-to-tab-share-data.service';

describe('TimetableHearingOverviewComponent', () => {
  let component: TimetableHearingOverviewComponent;
  let fixture: ComponentFixture<TimetableHearingOverviewComponent>;
  let service: Mocked<Pick<OverviewToTabShareDataService, 'setCantonShort'>>;

  beforeEach(() => {
    service = { setCantonShort: vi.fn() };

    TestBed.configureTestingModule({
      imports: [AppTestingModule, TimetableHearingOverviewComponent, CantonCardComponent],
      providers: [provideZonelessChangeDetection(), { provide: OverviewToTabShareDataService, useValue: service }],
    });

    fixture = TestBed.createComponent(TimetableHearingOverviewComponent);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should create 27 canton cards', () => {
    const cards = fixture.debugElement.queryAll(By.css('.card'));
    expect(cards.length).toBe(27);
  });

  it('should pass the swiss canton to the dedicated card', () => {
    const swissCard = fixture.debugElement.query(By.css('[data-cy="swiss-canton-card"]'));

    expect(swissCard).toBeTruthy();
    expect(swissCard.componentInstance.canton()).toEqual(component.swiss);
  });

  it('should call setCantonShort on service when onCantonCardClick is triggered', () => {
    const canton = 'BE';
    component.onCantonCardClick(canton);
    expect(service.setCantonShort).toHaveBeenCalledWith(canton);
  });
});
