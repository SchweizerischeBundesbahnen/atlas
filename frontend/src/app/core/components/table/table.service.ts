import { Injectable, signal } from '@angular/core';
import { SortDirection } from '@angular/material/sort';
import { TableFilterConfig } from './table-filter-config';
import { Page } from '../../model/page';
import { TableFilters } from './table-filters-type';

/**
 * Paging and sorting state is read by the OnPush table template but also assigned imperatively by callers
 * (e.g. resetting the page index after a search). Backing it with signals keeps the table in sync.
 */
@Injectable({ providedIn: 'root' })
export class TableService {
  private readonly _pageSize = signal(10);

  private _filterConfig!: TableFilterConfig;

  initializeFilterConfig(settings: TableFilters, page: Page) {
    this.filterConfig = new TableFilterConfig(settings, page);
    return this.filterConfig.settingsInRowRepresentation;
  }

  set filterConfig(tableFilterConfig: TableFilterConfig) {
    if (this._filterConfig) {
      const orphanFilters: string[] = this.getOrphanFilters(tableFilterConfig, this._filterConfig);
      orphanFilters.forEach((key) => {
        delete this._filterConfig.filters[key];
      });
    }
    if (tableFilterConfig.page != this._filterConfig?.page) {
      this._filterConfig = tableFilterConfig;
      this.resetTableSettings();
    }
  }

  getOrphanFilters(tableFilterConfig: TableFilterConfig, oldTableFilterConfig: TableFilterConfig): string[] {
    const keysOld = Object.keys(oldTableFilterConfig.filters);
    const keysNew = Object.keys(tableFilterConfig.filters);
    return keysOld.filter((key) => !keysNew.includes(key));
  }

  get filterConfig() {
    return this._filterConfig;
  }

  get filter() {
    return this._filterConfig.filters;
  }

  get pageSize(): number {
    return this._pageSize();
  }

  set pageSize(pageSize: number) {
    this._pageSize.set(pageSize);
  }

  private readonly _pageIndex = signal(0);

  get pageIndex(): number {
    return this._pageIndex();
  }

  set pageIndex(pageIndex: number) {
    this._pageIndex.set(pageIndex);
  }

  // sort
  private readonly _sortActive = signal('');

  get sortActive(): string {
    return this._sortActive();
  }

  set sortActive(activeSort: string) {
    this._sortActive.set(activeSort);
  }

  private readonly _sortDirection = signal<SortDirection>('asc');

  get sortDirection(): SortDirection {
    return this._sortDirection();
  }

  set sortDirection(direction: SortDirection) {
    this._sortDirection.set(direction);
  }

  get sortString(): string | undefined {
    if (this.sortActive.length === 0 || this.sortDirection.length === 0) {
      return undefined;
    } else {
      return `${this.sortActive},${this.sortDirection}`;
    }
  }

  resetTableSettings(): void {
    this._pageSize.set(10);
    this._pageIndex.set(0);
    this._sortActive.set('');
    this._sortDirection.set('asc');
  }
}
