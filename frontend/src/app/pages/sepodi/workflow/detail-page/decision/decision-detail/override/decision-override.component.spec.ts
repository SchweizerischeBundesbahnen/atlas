import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi, type Mocked } from 'vitest';

import { DecisionOverrideComponent } from './decision-override.component';
import { AppTestingModule } from '../../../../../../../app.testing.module';
import { JudgementType } from '../../../../../../../api';
import { of } from 'rxjs';
import { PermissionService } from '../../../../../../../core/auth/permission/permission.service';
import { adminPermissionServiceMock } from '../../../../../../../app.testing.mocks';
import { NotificationService } from '../../../../../../../core/notification/notification.service';
import { CommentComponent } from '../../../../../../../core/form-components/comment/comment.component';
import { AtlasFieldErrorComponent } from '../../../../../../../core/form-components/atlas-field-error/atlas-field-error.component';
import { TextFieldComponent } from '../../../../../../../core/form-components/text-field/text-field.component';
import { AtlasLabelFieldComponent } from '@atlas/form';
import { StopPointWorkflowService } from '../../../../../../../api/service/workflow/stop-point-workflow.service';

describe('DecisionOverrideComponent', () => {
  let component: DecisionOverrideComponent;
  let fixture: ComponentFixture<DecisionOverrideComponent>;

  let stopPointWorkflowService: Mocked<Pick<StopPointWorkflowService, 'overrideVoteWorkflow'>>;
  let notificationService: Mocked<Pick<NotificationService, 'success'>>;

  beforeEach(() => {
    stopPointWorkflowService = {
      overrideVoteWorkflow: vi.fn().mockReturnValue(of({})),
    };
    notificationService = {
      success: vi.fn(),
    };

    TestBed.configureTestingModule({
      imports: [
        AppTestingModule,
        DecisionOverrideComponent,
        CommentComponent,
        AtlasFieldErrorComponent,
        TextFieldComponent,
        AtlasLabelFieldComponent,
      ],
      providers: [
        {
          provide: StopPointWorkflowService,
          useValue: stopPointWorkflowService,
        },
        { provide: PermissionService, useValue: adminPermissionServiceMock },
        { provide: NotificationService, useValue: notificationService },
      ],
    });

    fixture = TestBed.createComponent(DecisionOverrideComponent);
    component = fixture.componentInstance;

    fixture.componentRef.setInput('workflowId', 12);
    fixture.componentRef.setInput('examinantId', 12331);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
    expect(component.isSepodiSupervisor).toBe(true);
  });

  it('should save override', () => {
    component.formGroup.controls.firstName.setValue('Markus');
    component.formGroup.controls.lastName.setValue('Giger');
    component.formGroup.controls.fotJudgement.setValue(JudgementType.Yes);

    component.saveOverride();

    expect(stopPointWorkflowService.overrideVoteWorkflow).toHaveBeenCalledWith(
      component.workflowId(),
      component.examinantId(),
      {
        firstName: 'Markus',
        lastName: 'Giger',
        fotJudgement: JudgementType.Yes,
        fotMotivation: null,
      }
    );

    expect(notificationService.success).toHaveBeenCalled();
  });
});
