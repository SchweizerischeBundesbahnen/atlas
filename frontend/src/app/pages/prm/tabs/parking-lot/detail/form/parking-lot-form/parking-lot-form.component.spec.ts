import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';

import { ParkingLotFormComponent } from './parking-lot-form.component';
import { TextFieldComponent } from '../../../../../../../core/form-components/text-field/text-field.component';
import { AtlasLabelFieldComponent, AtlasInfoIconComponent } from '@atlas/form';
import { MockAtlasFieldErrorComponent } from '../../../../../../../app.testing.mocks';
import { AtlasSpacerComponent } from '../../../../../../../core/components/spacer/atlas-spacer.component';
import { SelectComponent } from '../../../../../../../core/form-components/select/select.component';
import { CommentComponent } from '../../../../../../../core/form-components/comment/comment.component';
import { AppTestingModule } from '../../../../../../../app.testing.module';
import { TranslatePipe } from '@ngx-translate/core';
import { ParkingLotFormGroupBuilder } from '../parking-lot-form-group';

describe('ParkingLotFormComponent', () => {
  let component: ParkingLotFormComponent;
  let fixture: ComponentFixture<ParkingLotFormComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [
        AppTestingModule,
        ParkingLotFormComponent,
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

    fixture = TestBed.createComponent(ParkingLotFormComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('form', ParkingLotFormGroupBuilder.buildFormGroup());
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
