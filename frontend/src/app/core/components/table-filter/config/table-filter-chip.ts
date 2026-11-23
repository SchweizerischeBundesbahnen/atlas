import { signal } from '@angular/core';
import { MatChipInputEvent } from '@angular/material/chips';
import { TableFilter } from './table-filter';

export class TableFilterChip extends TableFilter<string[]> {
  fieldLabel = 'COMMON.SEARCH.SEARCH_CRITERIA';
  private readonly activeSearchState = signal<string[]>([]);

  constructor(row: number, elementWidthCssClass: string, fieldLabel?: string) {
    super(row, elementWidthCssClass);
    if (fieldLabel) {
      this.fieldLabel = fieldLabel;
    }
  }

  get activeSearch(): string[] {
    return [...this.activeSearchState()];
  }

  set activeSearch(activeSearch: string[]) {
    this.activeSearchState.set([...activeSearch]);
  }

  getActiveSearch(): string[] {
    return this.activeSearch;
  }

  addSearchFromString(value: string): void {
    this.activeSearchState.update((activeSearch) => [...activeSearch, value]);
  }

  addSearchFromChipInputEvent(event: MatChipInputEvent): void {
    const value = (event.value || '').trim();
    if (this.activeSearch.indexOf(value) !== -1) {
      event.chipInput.clear();
      return;
    }
    if (value) {
      this.addSearchFromString(value);
    }
    // Clear the input value
    event.chipInput.clear();
  }

  removeSearch(search: string): void {
    const index = this.activeSearch.indexOf(search);
    if (index >= 0) {
      this.activeSearchState.update((activeSearch) => activeSearch.filter((_, i) => i !== index));
    }
  }
}
