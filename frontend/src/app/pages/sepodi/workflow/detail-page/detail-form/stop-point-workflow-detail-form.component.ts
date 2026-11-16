import { ChangeDetectionStrategy, Component, computed, inject, OnInit, input } from '@angular/core';
import { ControlContainer, FormGroup, NgForm, ReactiveFormsModule } from '@angular/forms';
import {
  SPECIAL_DECISION_TYPES,
  StopPointWorkflowDetailFormGroup,
  StopPointWorkflowDetailFormGroupBuilder,
} from './stop-point-workflow-detail-form-group';
import { Router } from '@angular/router';
import { SloidHelper } from '../../../../../core/util/sloidHelper';
import { LinkComponent } from '../../../../../core/form-components/link/link.component';
import { AtlasSpacerComponent } from '../../../../../core/components/spacer/atlas-spacer.component';
import { AtlasButtonComponent } from '../../../../../core/components/button/atlas-button.component';
import { TextFieldComponent } from '../../../../../core/form-components/text-field/text-field.component';
import { CommentComponent } from '../../../../../core/form-components/comment/comment.component';
import { AtlasInfoIconComponent } from '@atlas/form';
import { StopPointWorkflowExaminantsTableComponent } from '../examinant-table/stop-point-workflow-examinants-table.component';
import { StringListComponent } from '../../../../../core/form-components/string-list/string-list.component';
import { TranslatePipe } from '@ngx-translate/core';
import { StopPointWorkflowBasicInfo } from '../../stop-point-workflow-basic-info/stop-point-workflow-basic-info';
import { StopPointWorkflowService } from '../../../../../api/service/workflow/stop-point-workflow.service';
import {
  DecisionDetailDialogComponent,
  DecisionDetailDialogData,
} from '../decision/decision-detail/decision-detail-dialog.component';
import { DialogService } from '../../../../../core/components/dialog/dialog.service';
import { AtlasCharsetsValidator } from '../../../../../core/validation/charsets/atlas-charsets-validator';
import { AtlasFieldLengthValidator } from '../../../../../core/validation/field-lengths/atlas-field-length-validator';
import {
  Country,
  ReadServicePointVersion,
  ReadStopPointWorkflow,
  Status,
  StopPointPerson,
  WorkflowStatus,
} from '../../../../../api';
import { Pages } from '../../../../pages';

@Component({
  selector: 'atlas-stop-point-workflow-detail-form',
  templateUrl: './stop-point-workflow-detail-form.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  viewProviders: [{ provide: ControlContainer, useExisting: NgForm }],
  imports: [
    LinkComponent,
    AtlasSpacerComponent,
    AtlasButtonComponent,
    TextFieldComponent,
    ReactiveFormsModule,
    CommentComponent,
    AtlasInfoIconComponent,
    StopPointWorkflowExaminantsTableComponent,
    StringListComponent,
    TranslatePipe,
    StopPointWorkflowBasicInfo,
  ],
  providers: [TranslatePipe],
})
export class StopPointWorkflowDetailFormComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly stopPointWorkflowService = inject(StopPointWorkflowService);
  private readonly dialogService = inject(DialogService);

  readonly WorkflowStatus = WorkflowStatus;
  readonly emailValidator = [AtlasCharsetsValidator.email, AtlasFieldLengthValidator.length_100];

  readonly stopPoint = input.required<ReadServicePointVersion | undefined>();

  readonly oldDesignation = input<string>();

  readonly form = input.required<FormGroup<StopPointWorkflowDetailFormGroup>>();

  readonly currentWorkflow = input<ReadStopPointWorkflow>();

  readonly effectiveStopPoint = computed(() => {
    const stopPoint = this.stopPoint();
    if (stopPoint) {
      return stopPoint;
    }
    const currentWorkflow = this.currentWorkflow();
    if (currentWorkflow) {
      return {
        sloid: currentWorkflow.sloid,
        businessOrganisation: currentWorkflow.sboid!,
        validFrom: currentWorkflow.versionValidFrom!,
        validTo: currentWorkflow.versionValidTo!,
        designationOfficial: currentWorkflow.designationOfficial!,
        country: Country.Switzerland,
        status: Status.InReview,
        number: {
          number: SloidHelper.servicePointSloidToNumber(currentWorkflow.sloid),
          checkDigit: 1,
          numberShort: 1,
          uicCountryCode: 85,
        },
      } satisfies ReadServicePointVersion;
    }
    return undefined;
  });

  specialDecision?: StopPointPerson;

  ngOnInit() {
    const currentWorkflow = this.currentWorkflow();
    if (!currentWorkflow) {
      this.stopPointWorkflowService.getExaminants(this.effectiveStopPoint()!.id!).subscribe({
        next: (defaultExaminants: StopPointPerson[]) => {
          defaultExaminants.forEach((examinant) => {
            this.form().controls.examinants.push(
              StopPointWorkflowDetailFormGroupBuilder.buildExaminantFormGroup(examinant)
            );
          });
          this.form().controls.examinants.push(StopPointWorkflowDetailFormGroupBuilder.buildExaminantFormGroup());
        },
        error: (error) => {
          console.error('Error occurred while fetching examinants:', error);
          this.form().disable();
        },
      });
    }

    if (currentWorkflow) {
      this.specialDecision = currentWorkflow.examinants?.find((examinant) =>
        SPECIAL_DECISION_TYPES.includes(examinant.decisionType!)
      );
    }
  }

  goToSwissTopo() {
    const stopPoint = this.effectiveStopPoint()!;
    const n = stopPoint.servicePointGeolocation!.lv95.north;
    const e = stopPoint.servicePointGeolocation!.lv95.east;
    window.open(
      `https://map.geo.admin.ch/?lang=de&topic=ech&bgLayer=ch.swisstopo.pixelkarte-farbe&layers=ch.swisstopo.swissboundaries3d-gemeinde-flaeche.fill,ch.swisstopo-vd.ortschaftenverzeichnis_plz,ch.swisstopo.amtliches-strassenverzeichnis,ch.bav.haltestellen-oev&layers_opacity=1,0.75,0.85,1&layers_timestamp=2024,,,&E=${e}&N=${n}&zoom=10&layers_visibility=false,true,false,true&crosshair=marker&E=${e}&N=${n}`,
      '_blank'
    );
  }

  goToAtlasStopPoint() {
    const stopPoint = this.effectiveStopPoint();
    const url = this.router.serializeUrl(
      this.router.createUrlTree([Pages.SEPODI.path, Pages.SERVICE_POINTS.path, stopPoint?.number.number], {
        queryParams: {
          id: stopPoint?.id,
        },
      })
    );
    window.open(url, '_blank');
  }

  goToWorkflow(id: number) {
    const url = this.router.serializeUrl(this.router.createUrlTree([Pages.SEPODI.path, Pages.WORKFLOWS.path, id]));
    window.open(url, '_blank');
  }

  openDecision(index: number) {
    this.dialogService.openWithoutResult(DecisionDetailDialogComponent, {
      title: 'WORKFLOW.BUTTON.ADD',
      message: '',
      cancelText: 'DIALOG.CANCEL',
      confirmText: 'WORKFLOW.BUTTON.SEND',
      workflowId: this.currentWorkflow()!.id!,
      workflowStatus: this.currentWorkflow()!.status!,
      examinant: this.form().controls.examinants.at(index),
    } satisfies DecisionDetailDialogData);
  }

  openStatusDecision() {
    this.dialogService.openWithoutResult(DecisionDetailDialogComponent, {
      title: 'WORKFLOW.BUTTON.ADD',
      message: '',
      cancelText: 'DIALOG.CANCEL',
      confirmText: 'WORKFLOW.BUTTON.SEND',
      workflowId: this.currentWorkflow()!.id!,
      workflowStatus: this.currentWorkflow()!.status!,
      examinant: StopPointWorkflowDetailFormGroupBuilder.buildExaminantFormGroup(this.specialDecision),
    } satisfies DecisionDetailDialogData);
  }
}
