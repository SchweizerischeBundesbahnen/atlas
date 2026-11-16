import { Component, contentChild, input, output, TemplateRef, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Observable, of, Subject } from 'rxjs';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { NgLabelTemplateDirective, NgOptionTemplateDirective, NgSelectComponent } from '@ng-select/ng-select';
import { TranslatePipe } from '@ngx-translate/core';
import { AsyncPipe, NgTemplateOutlet } from '@angular/common';
import { AtlasFieldErrorComponent } from '../atlas-field-error/atlas-field-error.component';

@Component({
  selector: 'atlas-form-search-select',
  templateUrl: './search-select.component.html',
  imports: [
    ReactiveFormsModule,
    NgSelectComponent,
    NgLabelTemplateDirective,
    NgTemplateOutlet,
    NgOptionTemplateDirective,
    AtlasFieldErrorComponent,
    AsyncPipe,
    TranslatePipe,
  ],
  providers: [TranslatePipe],
})
export class SearchSelectComponent<TYPE> {
  readonly items$ = input<Observable<TYPE[]>>(of([]));
  readonly multiple = input(false);
  readonly placeholderTextKey = input('');
  readonly controlName = input.required<string>();
  readonly formGroup = input.required<FormGroup>();
  readonly bindValueInp = input('');
  readonly pipe = input<TranslatePipe>();
  readonly disabled = input(false);

  protected readonly searchTrigger = output<string>();
  protected readonly searchTriggerSubject = new Subject<string>();

  protected readonly changeTrigger = output<TYPE>();

  readonly ngSelect = viewChild<NgSelectComponent>('ngSelect');

  // eslint-disable-next-line  @typescript-eslint/no-explicit-any
  readonly labelOptionTemplates = contentChild<TemplateRef<any>>('labelOptionTemplates');

  constructor() {
    this.searchTriggerSubject.pipe(takeUntilDestroyed()).subscribe({
      next: (value) => this.searchTrigger.emit(value),
    });
  }

  isDropdownOpen(): boolean {
    return this.ngSelect()?.isOpen() ?? false;
  }
}
