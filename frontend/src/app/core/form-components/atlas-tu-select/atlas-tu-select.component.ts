import { Component, computed, DestroyRef, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Field } from '@angular/forms/signals';
import { Subject, switchMap } from 'rxjs';
import { map } from 'rxjs/operators';
import { AtlasLabelFieldComponent, AtlasSearchSelectComponent } from '@atlas/form';
import { TransportCompany } from '../../../api';
import { TransportCompanyService } from '../../../api/service/bodi/transport-company.service';

@Component({
  selector: 'atlas-tu-select',
  templateUrl: './atlas-tu-select.component.html',
  imports: [AtlasSearchSelectComponent, AtlasLabelFieldComponent],
})
export class AtlasTuSelectComponent {
  readonly field = input.required<Field<TransportCompany[]>>();
  readonly formModus = input(true);

  private readonly transportCompanyService = inject(TransportCompanyService);
  private readonly searchQuery = new Subject<string>();
  private readonly searchResults = signal<TransportCompany[]>([]);

  protected readonly transportCompanies = computed(() => {
    const selectedIds = this.field()()
      .value()
      .map((transportCompany) => transportCompany.id);
    return this.searchResults().filter((transportCompany) => !selectedIds.includes(transportCompany.id));
  });

  constructor() {
    this.searchQuery
      .pipe(
        switchMap((searchQuery) =>
          this.transportCompanyService.getTransportCompanies([searchQuery], undefined, undefined, undefined, [
            'number,ASC',
          ])
        ),
        map((response) => response.objects ?? []),
        takeUntilDestroyed(inject(DestroyRef))
      )
      .subscribe((transportCompanies) => this.searchResults.set(transportCompanies));
  }

  search(searchQuery: string) {
    if (searchQuery) {
      this.searchQuery.next(searchQuery);
    }
  }

  getDisplayText(transportCompany: TransportCompany) {
    const abbreviation = transportCompany.abbreviation ? transportCompany.abbreviation + ' - ' : '';
    return abbreviation + transportCompany.businessRegisterName;
  }
}
