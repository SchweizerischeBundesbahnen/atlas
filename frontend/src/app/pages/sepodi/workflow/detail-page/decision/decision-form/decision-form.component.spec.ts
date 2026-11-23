import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { DecisionFormComponent } from './decision-form.component';
import { DecisionFormGroupBuilder } from './decision-form-group';
import { AppTestingModule } from '../../../../../../app.testing.module';
import { CommentComponent } from '../../../../../../core/form-components/comment/comment.component';
import { AtlasFieldErrorComponent } from '../../../../../../core/form-components/atlas-field-error/atlas-field-error.component';
import { TextFieldComponent } from '../../../../../../core/form-components/text-field/text-field.component';
import { AtlasLabelFieldComponent } from '@atlas/form';

describe('DecisionFormComponent', () => {
  let component: DecisionFormComponent;
  let fixture: ComponentFixture<DecisionFormComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        AppTestingModule,
        DecisionFormComponent,
        CommentComponent,
        AtlasFieldErrorComponent,
        TextFieldComponent,
        AtlasLabelFieldComponent,
      ],
    });

    fixture = TestBed.createComponent(DecisionFormComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('form', DecisionFormGroupBuilder.buildFormGroup());

    fixture.detectChanges();
  });

  it('should return hasDecisionTypeVotedExpired', () => {
    fixture.componentRef.setInput('hasDecisionTypeVotedExpired', true);
    fixture.componentRef.setInput('hasOverride', false);
    expect(component.warningChipMessage).toBe('SEPODI.SERVICE_POINTS.WORKFLOW.VOTED_EXPIRATION');
  });

  it('should return hasOverride', () => {
    fixture.componentRef.setInput('hasDecisionTypeVotedExpired', false);
    fixture.componentRef.setInput('hasOverride', true);
    expect(component.warningChipMessage).toBe('SEPODI.SERVICE_POINTS.WORKFLOW.OVERRIDE_HAPPENED_INFO');
  });
});
