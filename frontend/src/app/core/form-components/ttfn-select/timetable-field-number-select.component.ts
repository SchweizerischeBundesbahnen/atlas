import { Component, inject, OnChanges, OnDestroy, OnInit, signal, SimpleChanges, output, input } from '@angular/core';
import { Observable, of, Subscription } from 'rxjs';
import { FormGroup, ReactiveFormsModule } from '@angular/forms';
import { TimetableFieldNumber } from '../../../api';
import { map } from 'rxjs/operators';
import { TimetableFieldNumberInternalService } from '../../../api/service/lidi/timetable-field-number-internal.service';
import { AtlasLabelFieldComponent } from '@atlas/form';
import { TimetableFieldNumberSelectOptionPipe } from './ttfn-select-option.pipe';
import { SearchSelectComponent } from '../search-select/search-select.component';

@Component({
  selector: 'atlas-ttfn-select',
  templateUrl: './timetable-field-number-select.component.html',
  imports: [ReactiveFormsModule, AtlasLabelFieldComponent, TimetableFieldNumberSelectOptionPipe, SearchSelectComponent],
})
export class TimetableFieldNumberSelectComponent implements OnInit, OnDestroy, OnChanges {
  readonly valueExtraction = input('ttfnid');
  readonly controlName = input.required<string>();
  readonly formModus = input(true);
  readonly required = input(true);
  readonly formGroup = input.required<FormGroup>();
  readonly disabled = input(false);

  readonly selectedTimetableFieldNumberChanged = output();
  readonly ttfnSelectionChanged = output<TimetableFieldNumber>();

  private readonly timetableFieldNumbersService = inject(TimetableFieldNumberInternalService);

  readonly timetableFieldNumbers = signal<Observable<TimetableFieldNumber[]>>(of([]));
  private formSubscription?: Subscription;

  ngOnInit(): void {
    this.init();
  }

  ngOnChanges(changes: SimpleChanges): void {
    // the first change is handled by ngOnInit, otherwise the control would be subscribed twice
    if (changes.formGroup && !changes.formGroup.firstChange) {
      this.formSubscription?.unsubscribe();
      this.init();
    }
  }

  init() {
    const ttfnControl = this.formGroup().get(this.controlName())!;
    this.formSubscription = ttfnControl.valueChanges.subscribe((change) => {
      this.selectedTimetableFieldNumberChanged.emit(change);
      this.resolveReferencedTimetableFieldNumber(change);
    });

    this.resolveReferencedTimetableFieldNumber(ttfnControl.value as string);
  }

  searchTimetableFieldNumber(searchString: string) {
    if (searchString) {
      this.timetableFieldNumbers.set(
        this.timetableFieldNumbersService
          .getOverview([searchString], undefined, undefined, undefined, undefined, undefined, undefined, ['ttfnid,ASC'])
          .pipe(map((value) => value.objects ?? []))
      );
    }
  }

  private resolveReferencedTimetableFieldNumber(ttfnid: string) {
    if (ttfnid) {
      this.timetableFieldNumbers.set(
        this.timetableFieldNumbersService
          .getOverview(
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
          .pipe(map((value) => value.objects ?? []))
      );
    }
  }

  ngOnDestroy() {
    this.formSubscription?.unsubscribe();
  }
}
