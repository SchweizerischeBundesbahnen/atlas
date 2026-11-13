import { Injector, inputBinding, provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, type Mocked, vi } from 'vitest';
import { BaseChangeDialogComponent } from './base-change-dialog.component';
import { DialogService } from '../../../../core/components/dialog/dialog.service';
import { of } from 'rxjs';
import { AppTestingModule } from '../../../../app.testing.module';
import { FormModule } from '../../../../core/module/form.module';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MAT_SNACK_BAR_DATA, MatSnackBarRef } from '@angular/material/snack-bar';
import { TranslatePipe } from '@ngx-translate/core';
import { SwissCanton, TimetableHearingStatementV2 } from '../../../../api';
import { form } from '@angular/forms/signals';
import { By } from '@angular/platform-browser';
import { mock, mockClear } from 'vitest-mock-extended';

const statement: TimetableHearingStatementV2 = {
  id: 1,
  swissCanton: SwissCanton.Bern,
  statement: 'Öper isch am YB-Match gsi',
  publicComment: 'Napoli ist besser als YB',
  internalComment: 'YB ist besser',
  statementSender: {
    emails: new Set('fan@yb.ch'),
  },
};

const dialogServiceSpy: Mocked<Pick<DialogService, 'confirmLeave'>> = {
  confirmLeave: vi.fn().mockReturnValue(of(true)),
};
const dialogRefSpy = mock<MatDialogRef<BaseChangeDialogComponent>>();

describe('BaseChangeDialogComponent', () => {
  let component: BaseChangeDialogComponent;
  let fixture: ComponentFixture<BaseChangeDialogComponent>;
  let formModel: ReturnType<typeof signal<{ internalComment: string }>>;
  let changeForm: ReturnType<typeof form<{ internalComment: string }>>;

  beforeEach(() => {
    mockClear(dialogRefSpy);
    TestBed.configureTestingModule({
      imports: [AppTestingModule, FormModule, BaseChangeDialogComponent],
      providers: [
        provideZonelessChangeDetection(),
        { provide: MatSnackBarRef, useValue: {} },
        { provide: MAT_SNACK_BAR_DATA, useValue: {} },
        { provide: DialogService, useValue: dialogServiceSpy },
        { provide: MatDialogRef, useValue: dialogRefSpy },
        {
          provide: MAT_DIALOG_DATA,
          useValue: {
            title: 'Title',
            message: 'message',
            tths: [statement],
            justification: 'Forza Napoli',
            type: 'SINGLE',
            id: 1,
          },
        },
        { provide: TranslatePipe },
      ],
    });

    const maxCharsInputName: keyof BaseChangeDialogComponent = 'maxChars';
    const fieldNameInputName: keyof BaseChangeDialogComponent = 'fieldName';
    const dialogRefInputName: keyof BaseChangeDialogComponent = 'dialogRef';
    const commentFieldInputName: keyof BaseChangeDialogComponent = 'commentField';
    const dirtyInputName: keyof BaseChangeDialogComponent = 'dirty';
    formModel = signal({ internalComment: '' });
    changeForm = form(formModel, { injector: TestBed.inject(Injector) });
    fixture = TestBed.createComponent(BaseChangeDialogComponent, {
      bindings: [
        inputBinding(maxCharsInputName, () => 'test max chars'),
        inputBinding(fieldNameInputName, () => 'internalComment'),
        inputBinding(dialogRefInputName, () => dialogRefSpy),
        inputBinding(commentFieldInputName, () => changeForm.internalComment),
        inputBinding(dirtyInputName, () => changeForm().dirty()),
      ],
    });
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should close dialog when form is not dirty', () => {
    //when
    component.closeDialog();
    //then
    expect(dialogRefSpy.close).toHaveBeenCalledTimes(1);
  });

  it('should close dialog when form is dirty', () => {
    //when
    changeForm.internalComment().markAsDirty();
    fixture.detectChanges();
    component.closeDialog();
    //then
    expect(dialogServiceSpy.confirmLeave).toHaveBeenCalledTimes(1);
    expect(dialogRefSpy.close).toHaveBeenCalledTimes(1);
  });

  it('should render tth change status dialog', async () => {
    formModel.set({ internalComment: 'Forza Napoli' });
    await fixture.whenStable();

    const title = fixture.debugElement.query(By.css('div.dialog > div.mb-5 > span.font-bold-4xl'));
    expect(title.nativeElement.textContent).toBe('Title');

    const content = fixture.debugElement.query(By.css('div.dialog > div > span.message'));
    expect(content.nativeElement.textContent).toBe('message');

    const publicComment = fixture.debugElement.query(By.css('atlas-comment'));
    const publicCommentValue = publicComment.nativeNode.querySelector('textarea').value;
    expect(publicCommentValue).toBe('Forza Napoli');

    const cancelButton = fixture.debugElement.query(By.css('mat-dialog-actions button.me-3'));
    expect(cancelButton.nativeElement.textContent).to.contain(' DIALOG.CANCEL');

    const confirmButton = fixture.debugElement.query(By.css('mat-dialog-actions button.primary-color-btn'));
    expect(confirmButton.nativeElement.textContent).to.contain('DIALOG.OK');
  });
});
