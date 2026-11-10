import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { ContactPointFormComponent } from './contact-point-form.component';
import { TextFieldComponent } from '../../../../../../../core/form-components/text-field/text-field.component';
import { AtlasLabelFieldComponent, AtlasInfoIconComponent } from '@atlas/form';
import { MockAtlasFieldErrorComponent } from '../../../../../../../app.testing.mocks';
import { AtlasSpacerComponent } from '../../../../../../../core/components/spacer/atlas-spacer.component';
import { SelectComponent } from '../../../../../../../core/form-components/select/select.component';
import { CommentComponent } from '../../../../../../../core/form-components/comment/comment.component';
import { AppTestingModule } from '../../../../../../../app.testing.module';
import { TranslatePipe } from '@ngx-translate/core';
import { ContactPointFormGroupBuilder } from '../contact-point-form-group';

describe('ContactPointFormComponent', () => {
  let component: ContactPointFormComponent;
  let fixture: ComponentFixture<ContactPointFormComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        AppTestingModule,
        ContactPointFormComponent,
        TextFieldComponent,
        AtlasLabelFieldComponent,
        MockAtlasFieldErrorComponent,
        AtlasSpacerComponent,
        AtlasInfoIconComponent,
        SelectComponent,
        CommentComponent,
      ],
      providers: [{ provide: TranslatePipe }],
    });

    fixture = TestBed.createComponent(ContactPointFormComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('form', ContactPointFormGroupBuilder.buildFormGroup());
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
