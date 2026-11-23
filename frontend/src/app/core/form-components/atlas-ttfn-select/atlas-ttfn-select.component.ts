import { Component, DestroyRef, effect, inject, input, output, signal, untracked } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Field } from '@angular/forms/signals';
import { Observable, Subject, switchMap } from 'rxjs';
import { map } from 'rxjs/operators';
import { AtlasLabelFieldComponent, AtlasSearchSelectComponent } from '@atlas/form';
import { ContainerTimetableFieldNumber, TimetableFieldNumber } from '../../../api';
import { TimetableFieldNumberInternalService } from '../../../api/service/lidi/timetable-field-number-internal.service';
import { TimetableFieldNumberSelectOptionPipe } from '../ttfn-select/ttfn-select-option.pipe';

@Component({
  selector: 'atlas-ttfn-select',
  templateUrl: './atlas-ttfn-select.component.html',
  imports: [AtlasSearchSelectComponent, AtlasLabelFieldComponent, TimetableFieldNumberSelectOptionPipe],
})
export class AtlasTtfnSelectComponent {
  readonly field = input.required<Field<string | null>>();
  readonly formModus = input(true);
  readonly required = input(true);

  // Emits the ttfnid of a user selection
  readonly ttfnSelectionChanged = output<string | null>();

  private readonly timetableFieldNumbersService = inject(TimetableFieldNumberInternalService);
  private readonly loadRequest = new Subject<Observable<ContainerTimetableFieldNumber>>();
  protected readonly timetableFieldNumbers = signal<TimetableFieldNumber[]>([]);

  constructor() {
    this.loadRequest
      .pipe(
        switchMap((request) => request),
        map((response) => response.objects ?? []),
        takeUntilDestroyed(inject(DestroyRef))
      )
      .subscribe((timetableFieldNumbers) => this.timetableFieldNumbers.set(timetableFieldNumbers));

    // The selected ttfnid must be part of the items, otherwise ng-select cannot render its label
    effect(() => {
      const ttfnid = this.field()().value();
      untracked(() => this.resolveReferencedTimetableFieldNumber(ttfnid));
    });
  }

  search(searchString: string) {
    if (searchString) {
      this.loadRequest.next(
        this.timetableFieldNumbersService.getOverview(
          [searchString],
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          ['ttfnid,ASC']
        )
      );
    }
  }

  private resolveReferencedTimetableFieldNumber(ttfnid: string | null) {
    if (ttfnid) {
      this.loadRequest.next(
        this.timetableFieldNumbersService.getOverview(
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          ['ttfnid,ASC'],
          [ttfnid]
        )
      );
    }
  }
}
