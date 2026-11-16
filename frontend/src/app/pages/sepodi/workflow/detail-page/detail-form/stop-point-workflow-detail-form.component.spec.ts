import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi, type Mocked } from 'vitest';
import { Router } from '@angular/router';
import { ReadStopPointWorkflow, StopPointPerson } from '../../../../../api';
import { StopPointWorkflowDetailFormComponent } from './stop-point-workflow-detail-form.component';
import { StringListComponent } from '../../../../../core/form-components/string-list/string-list.component';
import { MockAtlasButtonComponent } from '../../../../../app.testing.mocks';
import { DisplayDatePipe } from '../../../../../core/pipe/display-date.pipe';
import { SplitServicePointNumberPipe } from '../../../../../core/search-service-point/split-service-point-number.pipe';
import { AtlasSpacerComponent } from '../../../../../core/components/spacer/atlas-spacer.component';
import { AppTestingModule } from '../../../../../app.testing.module';
import { TranslatePipe } from '@ngx-translate/core';
import { BERN_WYLEREGG } from '../../../../../../test/data/service-point';
import { StopPointWorkflowDetailFormGroupBuilder } from './stop-point-workflow-detail-form-group';
import { FormModule } from '../../../../../core/module/form.module';
import { StopPointWorkflowExaminantsTableComponent } from '../examinant-table/stop-point-workflow-examinants-table.component';
import { of } from 'rxjs';
import { StopPointWorkflowService } from '../../../../../api/service/workflow/stop-point-workflow.service';

describe('StopPointWorkflowDetailFormComponent', () => {
  const workflow: ReadStopPointWorkflow = {
    versionId: 1,
    sloid: 'ch:1:sloid:8000',
    workflowComment: 'No comment',
  };

  const defaultExaminants: StopPointPerson[] = [
    {
      organisation: 'SKI',
      personFunction: 'Fachstelle atlas',
      mail: 'atlas@sbb.ch',
      defaultExaminant: true,
    },
  ];

  let component: StopPointWorkflowDetailFormComponent;
  let fixture: ComponentFixture<StopPointWorkflowDetailFormComponent>;
  let router: Router;

  let stopPointWorkflowService: Mocked<Pick<StopPointWorkflowService, 'getExaminants'>>;

  beforeEach(() => {
    stopPointWorkflowService = {
      getExaminants: vi.fn().mockReturnValue(of(defaultExaminants)),
    };

    TestBed.configureTestingModule({
      imports: [
        AppTestingModule,
        FormModule,
        StopPointWorkflowDetailFormComponent,
        StopPointWorkflowExaminantsTableComponent,
        StringListComponent,
        MockAtlasButtonComponent,
        DisplayDatePipe,
        SplitServicePointNumberPipe,
        AtlasSpacerComponent,
      ],
      providers: [
        { provide: TranslatePipe },
        {
          provide: StopPointWorkflowService,
          useValue: stopPointWorkflowService,
        },
      ],
    })
      .compileComponents()
      .then();

    fixture = TestBed.createComponent(StopPointWorkflowDetailFormComponent);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('stopPoint', BERN_WYLEREGG);
    fixture.componentRef.setInput('form', StopPointWorkflowDetailFormGroupBuilder.buildFormGroup(workflow));
    fixture.detectChanges();
    router = TestBed.inject(Router);
  });

  it('should create without currentWorkflow', () => {
    expect(component).toBeTruthy();
    expect(component.currentWorkflow()).toBeUndefined();

    expect(stopPointWorkflowService.getExaminants).toHaveBeenCalled();

    // Default examinant disabled state
    expect(component.form().controls.examinants.length).toBe(2);
    expect(component.form().controls.examinants.at(0).controls.mail.value).toBe('atlas@sbb.ch');
    expect(component.form().controls.examinants.at(0).enabled).toBe(false);

    // Default empty row enabled
    expect(component.form().controls.examinants.at(1).controls.mail.value).toBeFalsy();
    expect(component.form().controls.examinants.at(1).enabled).toBe(true);
  });

  it('should go to swisstopo', () => {
    vi.spyOn(window, 'open').mockImplementation(() => null);

    component.goToSwissTopo();
    expect(window.open).toHaveBeenCalledWith(
      'https://map.geo.admin.ch/?lang=de&topic=ech&bgLayer=ch.swisstopo.pixelkarte-farbe&layers=ch.swisstopo.swissboundaries3d-gemeinde-flaeche.fill,ch.swisstopo-vd.ortschaftenverzeichnis_plz,ch.swisstopo.amtliches-strassenverzeichnis,ch.bav.haltestellen-oev&layers_opacity=1,0.75,0.85,1&layers_timestamp=2024,,,&E=2600783&N=1201099&zoom=10&layers_visibility=false,true,false,true&crosshair=marker&E=2600783&N=1201099',
      '_blank'
    );
  });

  it('should go to atlas', () => {
    const url = 'http://localhost:4200/service-point-directory/service-points/8500039/service-point?id=1085';
    vi.spyOn(window, 'open').mockImplementation(() => null);
    vi.spyOn(router, 'serializeUrl').mockReturnValue(url);

    component.goToAtlasStopPoint();
    expect(router.serializeUrl).toHaveBeenCalled();
    expect(window.open).toHaveBeenCalledWith(url, '_blank');
  });

  it('should derive a missing stop point from the workflow without overwriting the input', () => {
    fixture = TestBed.createComponent(StopPointWorkflowDetailFormComponent);
    component = fixture.componentInstance;
    const currentWorkflow: ReadStopPointWorkflow = {
      ...workflow,
      designationOfficial: 'Workflow stop point',
      sboid: BERN_WYLEREGG.businessOrganisation,
      versionValidFrom: BERN_WYLEREGG.validFrom,
      versionValidTo: BERN_WYLEREGG.validTo,
    };
    fixture.componentRef.setInput('form', StopPointWorkflowDetailFormGroupBuilder.buildFormGroup(currentWorkflow));
    fixture.componentRef.setInput('currentWorkflow', currentWorkflow);
    fixture.componentRef.setInput('stopPoint', undefined);
    stopPointWorkflowService.getExaminants.mockClear();
    fixture.detectChanges();

    expect(component.effectiveStopPoint()).toMatchObject({
      sloid: currentWorkflow.sloid,
      designationOfficial: 'Workflow stop point',
      businessOrganisation: currentWorkflow.sboid,
    });
    expect(component.stopPoint()).toBeUndefined();
    expect(stopPointWorkflowService.getExaminants).not.toHaveBeenCalled();

    fixture.componentRef.setInput('currentWorkflow', { ...currentWorkflow, designationOfficial: 'Updated stop point' });
    fixture.detectChanges();
    expect(component.effectiveStopPoint()?.designationOfficial).toBe('Updated stop point');

    fixture.componentRef.setInput('stopPoint', BERN_WYLEREGG);
    fixture.detectChanges();
    expect(component.effectiveStopPoint()).toBe(BERN_WYLEREGG);
  });
});
