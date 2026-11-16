import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TableComponent } from './table.component';
import { By } from '@angular/platform-browser';
import { StatementStatus } from '../../../api';
import { MatCheckboxChange } from '@angular/material/checkbox';
import { FormatPipe } from './pipe/format.pipe';
import { translateServiceProvider } from '../../../app.testing.mocks';
import { TranslatePipe } from '@ngx-translate/core';
import { mock } from 'vitest-mock-extended';
import { inputBinding, provideZonelessChangeDetection, signal } from '@angular/core';
import { TableService } from './table.service';

describe('TableComponent', () => {
  /*eslint-disable */
  let component: TableComponent<any>;
  let fixture: ComponentFixture<TableComponent<any>>;
  let tableColumnsInput: ReturnType<typeof signal<any[]>>;
  let totalCountInput: ReturnType<typeof signal<number>>;
  let tableDataInput: ReturnType<typeof signal<any[]>>;
  /*eslint-enable */

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        {
          provide: TranslatePipe,
          useValue: mock<TranslatePipe>(),
        },
        translateServiceProvider,
        FormatPipe,
      ],
    });

    const tableColumnsInputName: keyof TableComponent<unknown> = 'tableColumns';
    const totalCountInputName: keyof TableComponent<unknown> = 'totalCount';
    const tableDataInputName: keyof TableComponent<unknown> = 'tableData';
    tableColumnsInput = signal([]);
    totalCountInput = signal(10);
    tableDataInput = signal([]);
    fixture = TestBed.createComponent(TableComponent, {
      bindings: [
        inputBinding(tableColumnsInputName, tableColumnsInput),
        inputBinding(totalCountInputName, totalCountInput),
        inputBinding(tableDataInputName, tableDataInput),
      ],
    });
    component = fixture.componentInstance;

    function mapToCommaSeparated(props: { prop: string }[]) {
      return props
        .map((value) => value.prop)
        .sort()
        .join(', ');
    }

    function changeSelection() {
      console.log('change me');
    }

    tableColumnsInput.set([
      {
        headerTitle: 'TTFN.VALID_FROM',
        value: 'validFrom',
        formatAsDate: true,
      },
      {
        headerTitle: 'TTFN.VALID_TO',
        value: 'validTo',
        formatAsDate: true,
      },
      {
        headerTitle: 'TTFN.NAME',
        value: 'name',
      },
      {
        headerTitle: 'TTFN.RELATIONS',
        value: 'relations',
        callback: mapToCommaSeparated,
      },
      {
        headerTitle: 'TTFN.STATUS',
        value: 'status',
        dropdown: {
          disabled: false,
          options: Object.values(StatementStatus),
          changeSelectionCallback: changeSelection,
          translate: {
            withPrefix: 'TTFN.',
          },
          selectedOption: StatementStatus.Accepted,
        },
      },
    ]);
    tableDataInput.set([
      {
        validFrom: new Date('2021-12-31'),
        validTo: new Date('2099-12-31'),
        name: 'Aarau',
        relations: [{ prop: 'c' }, { prop: 'a' }, { prop: 'b' }],
      },
      {
        validFrom: new Date('2021-12-31'),
        validTo: new Date('2099-12-31'),
        name: 'Bern',
        relations: [{ prop: 'd' }, { prop: 'f' }, { prop: 'g' }],
      },
      {
        validFrom: new Date('2021-12-31'),
        validTo: new Date('2099-12-31'),
        name: 'Basel',
        relations: [],
      },
    ]);
    component.isLoading.set(false);
  });

  it('should get relations comma separated', () => {
    fixture.detectChanges();
    const tableCells = fixture.debugElement.queryAll(By.css('td'));
    expect(tableCells).toBeDefined();
    expect(tableCells[3].nativeElement.textContent.trim()).toEqual('a, b, c');
    expect(tableCells[8].nativeElement.textContent.trim()).toEqual('d, f, g');
    expect(tableCells[13].nativeElement.textContent.trim()).toEqual('');
  });

  it('should get dropdown', () => {
    fixture.detectChanges();
    const tableCells = fixture.debugElement.queryAll(By.css('td .atlas-select'));
    expect(tableCells).toBeDefined();
    expect(tableCells).toHaveLength(3);
    tableCells.forEach((value) => {
      expect(value.nativeElement.textContent.trim()).toEqual('FORM.DROPDOWN_PLACEHOLDER');
    });
  });

  it('should output edit event', () => {
    vi.spyOn(component.editElementEvent, 'emit').mockImplementation(() => {});

    fixture.detectChanges();
    const firstTableCell = fixture.debugElement.query(By.css('td'));
    firstTableCell.nativeElement.click();

    expect(component.editElementEvent.emit).toHaveBeenCalled();
  });

  it('should render pagination', () => {
    const paginator = fixture.debugElement.query(By.css('mat-paginator'));
    expect(paginator).toBeDefined();
  });

  it('should click on show 5 element', () => {
    component.sortData({ active: 'validFrom', direction: 'asc' });
    vi.spyOn(component.tableChanged, 'emit').mockImplementation(() => {});

    fixture.detectChanges();
    const paginator = fixture.debugElement.query(By.css('mat-paginator'));
    paginator.nativeNode.setAttribute('ng-reflect-page-size-options', [5, 10, 20]);
    fixture.detectChanges();

    const matSelector = paginator.query(By.css('.mat-mdc-select-trigger'));
    matSelector.nativeElement.click();
    fixture.detectChanges();

    const matOption = paginator.query(By.css('mat-option'));
    matOption.nativeElement.click();
    fixture.detectChanges();

    expect(matSelector).toBeDefined();
    expect(component.tableChanged.emit).toHaveBeenCalledWith(
      Object({
        page: 0,
        size: 5,
        sort: 'validFrom,asc',
      })
    );
  });

  it('should click on sort name', () => {
    fixture.detectChanges();
    vi.spyOn(component.tableChanged, 'emit').mockImplementation(() => {});

    const buttonSortHeaderName = fixture.debugElement.query(By.css('.mat-sort-header-container'));
    buttonSortHeaderName.nativeElement.click();
    fixture.detectChanges();

    expect(buttonSortHeaderName).toBeDefined();
    expect(component.tableChanged.emit).toHaveBeenCalledWith(
      Object({
        page: 0,
        size: 10,
        sort: 'validFrom,asc',
      })
    );
  });

  it('should emit selection change on checkbox click', () => {
    vi.spyOn(component.checkedBoxEvent, 'emit').mockImplementation(() => {});

    component.toggleCheckBox(new MatCheckboxChange(), { prop: 'row' });

    expect(component.checkedBoxEvent.emit).toHaveBeenCalled();
  });

  it('should emit rowHovered and rowHoverEnded on mouse enter/leave', () => {
    vi.spyOn(component.rowHovered, 'emit').mockImplementation(() => {});
    vi.spyOn(component.rowHoverEnded, 'emit').mockImplementation(() => {});

    fixture.detectChanges();
    const firstRow = fixture.debugElement.query(By.css('.atlas-table-row'));

    firstRow.triggerEventHandler('mouseenter', {});
    expect(component.rowHovered.emit).toHaveBeenCalledWith(tableDataInput()[0]);

    firstRow.triggerEventHandler('mouseleave', {});
    expect(component.rowHoverEnded.emit).toHaveBeenCalledWith(tableDataInput()[0]);
  });

  it('should render checkbox state when the selection model is changed programmatically', async () => {
    const selection = component.checkBoxSelection();
    tableColumnsInput.set([
      { headerTitle: '', value: 'name', columnDef: 'select', checkbox: { changeSelectionCallback: () => {} } },
    ]);
    await fixture.whenStable();

    const checkedRows = () =>
      fixture.debugElement
        .queryAll(By.css('td mat-checkbox input'))
        .filter((checkbox) => checkbox.nativeElement.checked).length;
    expect(checkedRows()).toBe(0);

    selection.select(tableDataInput()[0]);
    await fixture.whenStable();
    expect(checkedRows()).toBe(1);

    selection.clear();
    await fixture.whenStable();
    expect(checkedRows()).toBe(0);
  });

  it('should render the page index when it is reset on the table service', async () => {
    const tableService = TestBed.inject(TableService);
    totalCountInput.set(100);
    tableService.pageIndex = 2;
    await fixture.whenStable();

    const paginatorRange = () =>
      fixture.debugElement.query(By.css('.mat-mdc-paginator-range-label')).nativeElement.textContent.trim();
    expect(paginatorRange()).toContain('21');

    tableService.pageIndex = 0;
    await fixture.whenStable();
    expect(paginatorRange()).toContain('1');
    expect(paginatorRange()).not.toContain('21');
  });
});
