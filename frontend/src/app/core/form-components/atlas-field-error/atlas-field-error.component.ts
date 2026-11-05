import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl } from '@angular/forms';
import { EMPTY, merge } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { TranslatePipe } from '@ngx-translate/core';

import { ValidationService } from '../../validation/validation.service';

@Component({
  selector: 'atlas-field-error',
  templateUrl: './atlas-field-error.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./atlas-field-error.component.scss'],
  imports: [TranslatePipe],
})
export class AtlasFieldErrorComponent {
  readonly control = input.required<AbstractControl | null>();

  private readonly validationService = inject(ValidationService);

  /**
   * AbstractControl mutates touched/dirty/errors in place. Mirroring its event stream into a
   * signal is what makes those mutations visible to change detection, including through OnPush
   * ancestors that are never marked dirty themselves.
   */
  private readonly controlEvents = toSignal(
    toObservable(this.control).pipe(
      switchMap((control) => (control ? merge(control.events, control.parent?.statusChanges ?? EMPTY) : EMPTY))
    )
  );

  protected readonly showErrors = computed(() => {
    this.controlEvents();
    const control = this.control();
    return !!control && (control.dirty || control.touched);
  });

  protected readonly errors = computed(() => {
    this.controlEvents();
    return this.validationService.getValidation(this.control()?.errors ?? null);
  });
}
