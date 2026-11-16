import { signal, WritableSignal } from '@angular/core';
import { TableFilter } from './table-filter';

export class TableFilterMultiSelect<T> extends TableFilter<T[]> {
  typeTranslationKeyPrefix: string;
  labelTranslationKey: string;
  selectOptions: T[];
  private readonly activeSearchState: WritableSignal<T[]>;

  constructor(
    typeTranslationKeyPrefix: string,
    labelTranslationKey: string,
    selectOptions: T[],
    row: number,
    elementWidthCssClass: string,
    activeSearch?: T[]
  ) {
    super(row, elementWidthCssClass);
    this.typeTranslationKeyPrefix = typeTranslationKeyPrefix;
    this.labelTranslationKey = labelTranslationKey;
    this.selectOptions = selectOptions;
    this.activeSearchState = signal(activeSearch ?? []);
  }

  get activeSearch(): T[] {
    return this.activeSearchState();
  }

  set activeSearch(activeSearch: T[]) {
    this.activeSearchState.set(activeSearch);
  }

  setActiveSearch(value: T[]): void {
    this.activeSearch = value;
  }

  getActiveSearch(): T[] {
    return this.activeSearch;
  }
}
