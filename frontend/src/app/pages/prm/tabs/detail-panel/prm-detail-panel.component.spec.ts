import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { PrmDetailPanelComponent } from './prm-detail-panel.component';
import { AppTestingModule } from '../../../../app.testing.module';
import { TranslatePipe } from '@ngx-translate/core';
import { DateRangeTextComponent } from '../../../../core/versioning/date-range-text/date-range-text.component';
import { DisplayDatePipe } from '../../../../core/pipe/display-date.pipe';

describe('PrmDetailPanelComponent', () => {
  let component: PrmDetailPanelComponent;
  let fixture: ComponentFixture<PrmDetailPanelComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AppTestingModule, PrmDetailPanelComponent, DateRangeTextComponent, DisplayDatePipe],
      providers: [TranslatePipe],
    });

    fixture = TestBed.createComponent(PrmDetailPanelComponent);
    component = fixture.componentInstance;
  });

  it('should init new', () => {
    fixture.componentRef.setInput('isNew', true);
    fixture.detectChanges();

    expect(component).toBeTruthy();
  });

  it('should init existing', () => {
    fixture.componentRef.setInput('selectedVersion', { sloid: 'ch:1:sloid:352' });
    fixture.componentRef.setInput('maxValidity', {
      validFrom: new Date('2020-01-01'),
      validTo: new Date('2020-01-01'),
    });
    fixture.componentRef.setInput('isNew', false);
    fixture.detectChanges();

    expect(component).toBeTruthy();
  });
});
