import { Component, DestroyRef, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Field } from '@angular/forms/signals';
import { catchError, of, Subject, switchMap } from 'rxjs';
import { map } from 'rxjs/operators';
import { AtlasSearchSelectComponent } from '@atlas/form';
import { TthDossier } from '../../../../../api/model/tthDossier';
import { DossierInternalService } from '../../../../../api/service/tth/dossier-internal.service';
import { DossierSelectFormatPipe } from './dossier-select-format.pipe';
import { SwissCanton } from '../../../../../api';
import { DossierStatus } from '../../../../../api/model/dossierStatus';

@Component({
  selector: 'atlas-dossier-select',
  templateUrl: './dossier-select.component.html',
  imports: [AtlasSearchSelectComponent, DossierSelectFormatPipe],
})
export class DossierSelectComponent {
  private readonly dossierInternalService = inject(DossierInternalService);

  readonly field = input.required<Field<TthDossier | null>>();
  readonly canton = input<SwissCanton>();
  readonly year = input<number>();
  readonly statusRestriction = input<DossierStatus[]>();

  readonly selectionChange = output<TthDossier | null>();
  readonly searchResults = signal<TthDossier[]>([]);

  private readonly searchQuery = new Subject<string>();

  constructor() {
    this.searchQuery
      .pipe(
        // A failed search must not complete the stream, otherwise later searches would be ignored
        switchMap((searchQuery) =>
          this.dossierInternalService
            .getOverview(this.year(), this.canton(), undefined, [searchQuery], this.statusRestriction())
            .pipe(
              map((response) => response.objects ?? []),
              catchError(() => of([]))
            )
        ),
        takeUntilDestroyed(inject(DestroyRef))
      )
      .subscribe((dossiers) => this.searchResults.set(dossiers));
  }

  search(searchQuery: string): void {
    if (searchQuery) {
      this.searchQuery.next(searchQuery);
    }
  }
}
