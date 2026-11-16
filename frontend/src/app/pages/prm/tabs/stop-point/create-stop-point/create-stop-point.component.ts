import { ChangeDetectionStrategy, Component, inject, ViewChild, input, computed } from '@angular/core';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { MatStep, MatStepLabel, MatStepper, MatStepperIcon } from '@angular/material/stepper';
import { PrmMeanOfTransportHelper } from '../../../util/prm-mean-of-transport-helper';
import { MeanOfTransport } from '../../../../../api';
import { DialogService } from '../../../../../core/components/dialog/dialog.service';
import { StopPointDetailFormGroup, StopPointFormGroupBuilder } from '../form/stop-point-detail-form-group';
import { prmMeansOfTransport } from '../prm-variant-info.service';
import { DetailFormComponent } from '../../../../../core/leave-guard/leave-dirty-form-guard.service';
import { MeansOfTransportPickerComponent } from '../../../../../core/form-components/means-of-transport-picker/means-of-transport-picker.component';
import { AtlasButtonComponent } from '../../../../../core/components/button/atlas-button.component';
import { StopPointReducedFormComponent } from '../form/stop-point-reduced-form/stop-point-reduced-form.component';
import { StopPointCompleteFormComponent } from '../form/stop-point-complete-form/stop-point-complete-form.component';
import { TranslatePipe } from '@ngx-translate/core';

@Component({
  selector: 'atlas-create-stop-point',
  templateUrl: './create-stop-point.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./create-stop-point.component.scss'],
  imports: [
    MatStepper,
    MatStep,
    MatStepLabel,
    MeansOfTransportPickerComponent,
    ReactiveFormsModule,
    AtlasButtonComponent,
    StopPointReducedFormComponent,
    StopPointCompleteFormComponent,
    MatStepperIcon,
    TranslatePipe,
  ],
  providers: [TranslatePipe],
})
export class CreateStopPointComponent implements DetailFormComponent {
  private readonly dialogService = inject(DialogService);

  @ViewChild('stepper') stepper!: MatStepper;

  readonly formInput = input.required<FormGroup<StopPointDetailFormGroup>>();
  readonly dirty = computed(() => this.formInput().dirty);
  readonly isAuthorizedToCreateStopPoint = input.required<boolean>();

  selectedMeansOfTransport!: MeanOfTransport[];
  isReduced = false;
  isDataEditable = false;
  isPreviousSelectionReduced?: boolean;
  isMeanOfTransportSelected?: boolean;
  formMeanOfTransport = StopPointFormGroupBuilder.buildMeansOfTransportForm();
  meansOfTransportToShow = prmMeansOfTransport;

  backSelection() {
    this.isPreviousSelectionReduced = PrmMeanOfTransportHelper.isReduced(this.selectedMeansOfTransport);
    this.isMeanOfTransportSelected = true;
    this.isDataEditable = false;
    this.stepper.previous();
  }

  checkSelection() {
    this.formMeanOfTransport.markAllAsTouched();
    if (this.formMeanOfTransport.valid) {
      const selectedMeansOfTransport = this.formMeanOfTransport.controls.meansOfTransport.value;
      if (selectedMeansOfTransport && selectedMeansOfTransport.length > 0) {
        this.isReduced = PrmMeanOfTransportHelper.isReduced(selectedMeansOfTransport);
        this.selectedMeansOfTransport = selectedMeansOfTransport;
        if (!this.isMeanOfTransportSelected || this.isReduced === this.isPreviousSelectionReduced) {
          this.initForm();
        } else if (this.isReduced !== this.isPreviousSelectionReduced) {
          this.confirmChangingRecodingVariant();
        }
      }
    }
  }

  initForm() {
    this.isDataEditable = true;
    this.formInput().enable();
    this.stepper.next();
  }

  private confirmChangingRecodingVariant() {
    return this.dialogService
      .openDialogDataWithConfirmationResult({
        title: 'PRM.STOP_POINTS.DIALOG.RECORDING_VARIANT_CHANGES',
        message: 'PRM.STOP_POINTS.DIALOG.CONFIRM_RECORDING_VARIANT_CHANGES',
      })
      .subscribe((isConfirmed) => {
        if (isConfirmed) {
          this.resetDataForm();
          if (!this.isReduced) {
            StopPointFormGroupBuilder.addCompleteRecordingValidation(this.formInput());
          } else {
            StopPointFormGroupBuilder.removeCompleteRecordingValidation(this.formInput());
          }
          this.initForm();
        }
      });
  }

  resetDataForm() {
    const previousSelectedNumber = this.formInput().controls.number.value;
    const previousSelectedSloid = this.formInput().controls.sloid.value;
    this.formInput().reset();
    this.formInput().controls.meansOfTransport.setValue(this.selectedMeansOfTransport);
    this.formInput().controls.number.setValue(previousSelectedNumber);
    this.formInput().controls.sloid.setValue(previousSelectedSloid);
  }
}
