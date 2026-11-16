import { signal } from '@angular/core';

/**
 * Filter configurations are plain objects that callers mutate (e.g. `disabled`, active search) outside of
 * the table filter's template events. Rendered state is therefore backed by signals, so that OnPush/zoneless
 * templates reading it through the accessors are notified about every mutation.
 */
export abstract class TableFilter<T> {
  row: number;
  elementWidthCssClass: string;
  private readonly disabledState = signal(false);

  constructor(row: number, elementWidthCssClass: string) {
    this.row = row;
    this.elementWidthCssClass = elementWidthCssClass;
  }

  get disabled(): boolean {
    return this.disabledState();
  }

  set disabled(disabled: boolean) {
    this.disabledState.set(disabled);
  }

  protected abstract activeSearch: T;

  abstract getActiveSearch(): T;
}
