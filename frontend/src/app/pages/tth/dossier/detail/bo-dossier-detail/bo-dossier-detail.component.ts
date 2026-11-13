import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { disabled, form, readonly } from '@angular/forms/signals';
import { AtlasButtonComponent } from '../../../../../core/components/button/atlas-button.component';
import {
  AtlasCommentComponent,
  AtlasDateComponent,
  AtlasLabelFieldComponent,
  AtlasTextFieldComponent,
} from '@atlas/form';
import { AtlasSpacerComponent } from '../../../../../core/components/spacer/atlas-spacer.component';
import { DetailFooterComponent } from '../../../../../core/components/detail-footer/detail-footer.component';
import { DetailPageContainerComponent } from '../../../../../core/components/detail-page-container/detail-page-container.component';
import { DetailPageContentComponent } from '../../../../../core/components/detail-page-content/detail-page-content.component';
import { ScrollToTopDirective } from '../../../../../core/scroll-to-top/scroll-to-top.directive';
import { StatementSelectComponent } from '../../statement-select/statement-select.component';
import { TranslatePipe } from '@ngx-translate/core';
import { DetailFormComponent } from '../../../../../core/leave-guard/leave-dirty-form-guard.service';
import { ActivatedRoute, Router } from '@angular/router';
import { DOSSIER_TEXT_MAX_LENGTH, DossierDetailForm } from '../dossier-detail-form';
import { TthDossier } from '../../../../../api/model/tthDossier';
import { DossierInternalService } from '../../../../../api/service/tth/dossier-internal.service';
import { BoAnswer } from '../../../../../api/model/boAnswer';
import { NotificationService } from '../../../../../core/notification/notification.service';
import { FormValidators } from '../../../../../core/validation/form-validators.service';
import { OpenBoDossierInMailService } from './open-bo-dossier-in-mail.service';

@Component({
  selector: 'atlas-bo-dossier-detail',
  imports: [
    AtlasButtonComponent,
    AtlasLabelFieldComponent,
    AtlasSpacerComponent,
    DetailFooterComponent,
    DetailPageContainerComponent,
    DetailPageContentComponent,
    ScrollToTopDirective,
    StatementSelectComponent,
    AtlasTextFieldComponent,
    TranslatePipe,
    AtlasDateComponent,
    AtlasCommentComponent,
  ],
  providers: [OpenBoDossierInMailService, TranslatePipe],
  templateUrl: './bo-dossier-detail.component.html',
  styleUrls: ['./bo-dossier-detail.component.scss'],
})
export class BoDossierDetailComponent implements DetailFormComponent, OnInit {
  private readonly activatedRoute = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly dossierInternalService = inject(DossierInternalService);
  private readonly notificationService = inject(NotificationService);
  private readonly openBoDossierInMailService = inject(OpenBoDossierInMailService);
  private readonly formValidators = inject(FormValidators);

  readonly currentDossier: TthDossier | undefined = this.activatedRoute.snapshot.data.dossier;
  readonly cantonQuestion = this.currentDossier?.questions[0].question ?? '';
  readonly isDossierStatusBoCheck = signal(false);
  readonly selectedStatements = signal<number[]>(this.currentDossier?.statementIds ?? []);
  readonly textMaxChars = String(DOSSIER_TEXT_MAX_LENGTH);

  readonly dossierForm = form(signal(DossierDetailForm.toFormModel(this.currentDossier)), (schemaPath) => {
    disabled(schemaPath);
    readonly(schemaPath.boDeadlineToAnswer);
  });

  readonly answerModel = signal({ answerToCanton: '' });
  readonly answerForm = form(this.answerModel, (schemaPath) => {
    disabled(schemaPath, { when: () => !this.isDossierStatusBoCheck() });
    this.formValidators.required(schemaPath.answerToCanton);
    this.formValidators.maxLength(schemaPath.answerToCanton, DOSSIER_TEXT_MAX_LENGTH);
    this.formValidators.blankOrEmptySpaceSurrounding(schemaPath.answerToCanton);
  });

  readonly dirty = computed(() => this.answerForm().dirty());

  ngOnInit() {
    if (this.currentDossier) {
      const isBoCheck = this.currentDossier.dossierStatus === 'DOSSIER_BO_CHECK';
      this.isDossierStatusBoCheck.set(isBoCheck);
      if (!isBoCheck) {
        this.answerForm().reset({ answerToCanton: this.currentDossier.questions[0].answerToCanton ?? '' });
      }
    }
  }

  openInMail() {
    this.openBoDossierInMailService.openDossierInMail({
      id: this.currentDossier!.id!,
      topic: this.currentDossier!.topic,
      statementIds: this.currentDossier!.statementIds,
      cantonQuestion: this.cantonQuestion,
      swissCanton: this.currentDossier!.swissCanton,
    });
  }

  back() {
    this.router.navigate(['../..'], { relativeTo: this.activatedRoute }).then();
  }

  sendAnswer() {
    this.answerForm().markAsTouched();
    if (this.answerForm().invalid()) {
      return;
    }
    const questionId = this.currentDossier?.questions[0].id;
    const boAnswer: BoAnswer = {
      answerToCanton: this.answerModel().answerToCanton,
    };
    this.dossierInternalService.answerQuestion(questionId!, boAnswer).subscribe(() => {
      this.notificationService.success('TTH.DOSSIER.NOTIFICATION.SENT_TO_CANTON');
      this.isDossierStatusBoCheck.set(false);
      this.answerForm().reset();
    });
  }
}
