import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TableFilterComponent } from './table-filter.component';
import { By } from '@angular/platform-browser';
import moment from 'moment';
import { MatChipGrid, MatChipInput, MatChipInputEvent, MatChipRow } from '@angular/material/chips';
import { Component, input, inputBinding, output, provideZonelessChangeDetection, signal } from '@angular/core';
import {
  MatDatepickerControl,
  MatDatepickerInput,
  MatDatepickerInputEvent,
  MatDatepickerPanel,
} from '@angular/material/datepicker';
import { Moment } from 'moment/moment';
import { FormControl, FormGroup } from '@angular/forms';
import { TableFilterMultiSelect } from './config/table-filter-multiselect';
import { TableFilterDateSelect } from './config/table-filter-date-select';
import { TableFilterChip } from './config/table-filter-chip';
import { TableFilterSearchSelect } from './config/table-filter-search-select';
import { TableFilterSearchType } from './config/table-filter-search-type';
import { BusinessOrganisation, TimetableFieldNumber } from '../../../api';
import { TableFilterSingleSearch } from './config/table-filter-single-search';
import { AtlasSlideToggleComponent } from '../../form-components/atlas-slide-toggle/atlas-slide-toggle.component';
import { TableFilterBoolean } from './config/table-filter-boolean';
import { provideNativeDateAdapter } from '@angular/material/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TransportCompanySelectComponent } from '../../form-components/tu-select/transport-company-select.component';
import { TimetableFieldNumberSelectComponent } from '../../form-components/ttfn-select/timetable-field-number-select.component';
import { SelectComponent } from '../../form-components/select/select.component';
import { BusinessOrganisationSelectComponent } from '../../form-components/bo-select/business-organisation-select.component';
import { translateServiceProvider } from '../../../app.testing.mocks';
import { TableFilter } from './config/table-filter';

/* eslint-disable  @typescript-eslint/no-explicit-any */

@Component({
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'input [matChipInputFor]',
  template: '',
})
class MockMatChipInputComponent {
  readonly matChipInputFor = input<any>();
  readonly formControl = input(new FormControl());
  readonly matChipInputTokenEnd = output<MatChipInputEvent>();
}

@Component({
  selector: 'atlas-select',
  template: '',
})
class MockAtlasSelectComponent {
  readonly selectChanged = output<{ value: string[] }>();

  readonly label = input<string>();
  readonly placeHolderLabel = input('FORM.DROPDOWN_PLACEHOLDER');
  readonly optionTranslateLabelPrefix = input<string>();
  readonly multiple = input(false);
  readonly dataCy = input.required<string>();
  readonly control = input<FormControl>();
  readonly options = input<any[]>([]);
  readonly valueExtractor = input.required<(option: unknown) => unknown>();
  readonly value = input<any>();
  readonly additionalLabelspace = input(true);
  readonly required = input(false);
  readonly disabled = input(false);
}

@Component({
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'input [matDatepicker]',
  template: '',
})
class MockMatDatepickerInputComponent {
  readonly dateChange = output<Partial<MatDatepickerInputEvent<Moment | null, any>>>();

  readonly matDatepicker = input.required<MatDatepickerPanel<MatDatepickerControl<any>, any | null, any>>();
  readonly formControl = input<FormControl>(new FormControl());
}

@Component({
  // eslint-disable-next-line @angular-eslint/component-selector
  selector: 'mat-chip-grid',
  template: '<ng-content />',
})
class MockMatChipGridComponent {
  readonly disabled = input(false);
}

describe('TableFilterComponent', () => {
  let component: TableFilterComponent<unknown>;
  let fixture: ComponentFixture<TableFilterComponent<unknown>>;
  let filterConfigurationsInput: ReturnType<typeof signal<TableFilter<unknown>[][]>>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideZonelessChangeDetection(),
        translateServiceProvider,
        provideNativeDateAdapter(),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).overrideComponent(TableFilterComponent, {
      remove: {
        imports: [MatDatepickerInput, MatChipInput, MatChipGrid, SelectComponent],
      },
      add: {
        imports: [
          MockMatDatepickerInputComponent,
          MockMatChipInputComponent,
          MockMatChipGridComponent,
          MockAtlasSelectComponent,
        ],
      },
    });

    const filterConfigurationsInputName: keyof TableFilterComponent<unknown> = 'filterConfigurations';
    filterConfigurationsInput = signal([]);
    fixture = TestBed.createComponent(TableFilterComponent, {
      bindings: [inputBinding(filterConfigurationsInputName, filterConfigurationsInput)],
    });
    component = fixture.componentInstance;
  });

  it('should emitSearch on multi select change', () => {
    const multiSelectFilter = new TableFilterMultiSelect('', '', ['one', 'two'], 1, 'col-3');
    filterConfigurationsInput.set([[multiSelectFilter]]);
    fixture.detectChanges();

    vi.spyOn(component.searchEvent, 'emit').mockImplementation(() => {});
    const mockAtlasSelectComponent: MockAtlasSelectComponent = fixture.debugElement.query(
      By.directive(MockAtlasSelectComponent)
    ).componentInstance;
    mockAtlasSelectComponent.selectChanged.emit({ value: ['one'] });

    expect(multiSelectFilter.getActiveSearch()).toEqual(['one']);
    expect(component.searchEvent.emit).toHaveBeenCalledExactlyOnceWith();

    mockAtlasSelectComponent.selectChanged.emit({ value: [] });

    expect(multiSelectFilter.getActiveSearch()).toEqual([]);
    expect(component.searchEvent.emit).toHaveBeenCalledTimes(2);
  });

  it('should emitSearch on valid Date', () => {
    const dateSelect = new TableFilterDateSelect(1, 'col-3');
    filterConfigurationsInput.set([[dateSelect]]);
    fixture.detectChanges();

    vi.spyOn(component.searchEvent, 'emit').mockImplementation(() => {});
    const mockMatDatepickerInputComponent: MockMatDatepickerInputComponent = fixture.debugElement.query(
      By.directive(MockMatDatepickerInputComponent)
    ).componentInstance;

    const momentInputValue: Moment = moment('31.12.2021', 'DD.MM.yyyy');
    dateSelect.formControl.setValue(momentInputValue.toDate());

    mockMatDatepickerInputComponent.dateChange.emit({
      value: momentInputValue,
    });

    expect(dateSelect.getActiveSearch()).toEqual(moment('31.12.2021', 'DD.MM.yyyy').toDate());
    expect(component.searchEvent.emit).toHaveBeenCalledExactlyOnceWith();
  });

  it('should not set date when invalid', () => {
    const dateSelect = new TableFilterDateSelect(1, 'col-3');
    filterConfigurationsInput.set([[dateSelect]]);
    fixture.detectChanges();

    vi.spyOn(component.searchEvent, 'emit').mockImplementation(() => {});
    const mockMatDatepickerInputComponent: MockMatDatepickerInputComponent = fixture.debugElement.query(
      By.directive(MockMatDatepickerInputComponent)
    ).componentInstance;

    const momentInputValue: Moment = moment('31.12.1600', 'DD.MM.yyyy');
    dateSelect.formControl.setErrors({ min: 'Date too early!' });

    mockMatDatepickerInputComponent.dateChange.emit({
      value: momentInputValue,
    });

    expect(dateSelect.getActiveSearch()).toEqual(undefined);
    expect(component.searchEvent.emit).not.toHaveBeenCalled();
  });

  it('should add Search', () => {
    const chipSelect = new TableFilterChip(0, 'col-6');
    filterConfigurationsInput.set([[chipSelect]]);
    fixture.detectChanges();

    const mockMatChipInputComponent: MockMatChipInputComponent = fixture.debugElement.query(
      By.directive(MockMatChipInputComponent)
    ).componentInstance;

    vi.spyOn(component.searchEvent, 'emit').mockImplementation(() => {});
    const chipInputClearSpy = vi.fn();
    const matChipInputSpy = {
      value: 'Test',
      chipInput: {
        clear: chipInputClearSpy,
      },
    } as any;
    mockMatChipInputComponent.matChipInputTokenEnd.emit(matChipInputSpy);

    expect(chipSelect.getActiveSearch()).toEqual(['Test']);
    expect(component.searchEvent.emit).toHaveBeenCalledExactlyOnceWith();
    expect(chipInputClearSpy).toHaveBeenCalledExactlyOnceWith();
  });

  it("should not add search if it's already there", () => {
    const chipSelect = new TableFilterChip(0, 'col-6');
    chipSelect.addSearchFromString('Test');
    filterConfigurationsInput.set([[chipSelect]]);
    fixture.detectChanges();

    const mockMatChipInputComponent: MockMatChipInputComponent = fixture.debugElement.query(
      By.directive(MockMatChipInputComponent)
    ).componentInstance;

    vi.spyOn(component.searchEvent, 'emit').mockImplementation(() => {});
    const chipInputClearSpy = vi.fn();
    const matChipInputSpy = {
      value: 'Test',
      chipInput: {
        clear: chipInputClearSpy,
      },
    } as any;
    mockMatChipInputComponent.matChipInputTokenEnd.emit(matChipInputSpy);

    expect(chipSelect.getActiveSearch()).toEqual(['Test']);
    expect(component.searchEvent.emit).toHaveBeenCalledExactlyOnceWith();
    expect(chipInputClearSpy).toHaveBeenCalledExactlyOnceWith();
  });

  it('should remove search', () => {
    const chipSelect = new TableFilterChip(0, 'col-6');
    chipSelect.addSearchFromString('Test');
    filterConfigurationsInput.set([[chipSelect]]);
    fixture.detectChanges();

    vi.spyOn(component.searchEvent, 'emit').mockImplementation(() => {});
    const matChipRow: MatChipRow = fixture.debugElement.query(By.directive(MatChipRow)).componentInstance;
    matChipRow.removed.emit();

    expect(chipSelect.getActiveSearch()).toEqual([]);
    expect(component.searchEvent.emit).toHaveBeenCalledExactlyOnceWith();
  });

  it('should not let callers mutate active search through returned arrays', () => {
    const chipSelect = new TableFilterChip(0, 'col-6');
    chipSelect.addSearchFromString('Bern');

    chipSelect.activeSearch.push('Basel');
    chipSelect.getActiveSearch().push('Zürich');

    expect(chipSelect.getActiveSearch()).toEqual(['Bern']);
  });

  it('should copy active search arrays assigned by callers', () => {
    const chipSelect = new TableFilterChip(0, 'col-6');
    const activeSearch = ['Bern'];

    chipSelect.activeSearch = activeSearch;
    activeSearch.push('Basel');

    expect(chipSelect.getActiveSearch()).toEqual(['Bern']);
  });

  it('should set active search on bo-select change', () => {
    const searchSelect = new TableFilterSearchSelect(
      TableFilterSearchType.BUSINESS_ORGANISATION,
      0,
      'col-3',
      new FormGroup({
        businessOrganisation: new FormControl(),
      })
    );
    filterConfigurationsInput.set([[searchSelect]]);
    fixture.detectChanges();

    vi.spyOn(component.searchEvent, 'emit').mockImplementation(() => {});
    const boSelectComponent: BusinessOrganisationSelectComponent = fixture.debugElement.query(
      By.directive(BusinessOrganisationSelectComponent)
    ).componentInstance;
    boSelectComponent.boSelectionChanged.emit({
      sboid: 'Test',
    } as BusinessOrganisation);

    expect(searchSelect.getActiveSearch()).toEqual({ sboid: 'Test' });
    expect(component.searchEvent.emit).toHaveBeenCalledExactlyOnceWith();
  });

  it('should set active search on ttfn-select change', () => {
    const searchSelect = new TableFilterSearchSelect(
      TableFilterSearchType.TIMETABLE_FIELD_NUMBER,
      0,
      'col-3',
      new FormGroup({
        ttfnid: new FormControl(),
      })
    );
    filterConfigurationsInput.set([[searchSelect]]);
    fixture.detectChanges();

    vi.spyOn(component.searchEvent, 'emit').mockImplementation(() => {});
    const ttfnSelectComponent: TimetableFieldNumberSelectComponent = fixture.debugElement.query(
      By.directive(TimetableFieldNumberSelectComponent)
    ).componentInstance;
    ttfnSelectComponent.ttfnSelectionChanged.emit({
      ttfnid: 'Test',
    } as TimetableFieldNumber);

    expect(searchSelect.getActiveSearch()).toEqual({ ttfnid: 'Test' });
    expect(component.searchEvent.emit).toHaveBeenCalledExactlyOnceWith();
  });

  it('should set active search on tu-select change', () => {
    const searchSelect = new TableFilterSearchSelect(
      TableFilterSearchType.TRANSPORT_COMPANY,
      0,
      'col-3',
      new FormGroup({
        transportCompany: new FormControl(),
      })
    );
    filterConfigurationsInput.set([[searchSelect]]);
    fixture.detectChanges();

    vi.spyOn(component.searchEvent, 'emit').mockImplementation(() => {});
    const tuSelectComponent: TransportCompanySelectComponent = fixture.debugElement.query(
      By.directive(TransportCompanySelectComponent)
    ).componentInstance;
    tuSelectComponent.tuSelectionChanged.emit({ number: 'Test' });

    expect(searchSelect.getActiveSearch()).toEqual({ number: 'Test' });
    expect(component.searchEvent.emit).toHaveBeenCalledExactlyOnceWith();
  });

  it('should set single search', () => {
    const singleSearch = new TableFilterSingleSearch(1, 'SEPODI.GEOLOCATION.DISTRICT', 'col-3');
    filterConfigurationsInput.set([[singleSearch]]);
    fixture.detectChanges();

    const mockMatChipInputComponent: MockMatChipInputComponent = fixture.debugElement.query(
      By.directive(MockMatChipInputComponent)
    ).componentInstance;

    vi.spyOn(component.searchEvent, 'emit').mockImplementation(() => {});
    const chipInputClearSpy = vi.fn();
    const matChipInputSpy = {
      value: 'Test',
      chipInput: {
        clear: chipInputClearSpy,
      },
    } as any;
    mockMatChipInputComponent.matChipInputTokenEnd.emit(matChipInputSpy);

    expect(singleSearch.getActiveSearch()).toEqual('Test');
    expect(component.searchEvent.emit).toHaveBeenCalledExactlyOnceWith();
    expect(chipInputClearSpy).toHaveBeenCalledExactlyOnceWith();
  });

  it('should set active search on boolean slide toggle change', () => {
    const booleanFilter = new TableFilterBoolean(
      0,
      'col-6 container-right-position',
      'SEPODI.SERVICE_POINTS.WORKFLOW.SLIDE'
    );
    filterConfigurationsInput.set([[booleanFilter]]);
    fixture.detectChanges();

    expect(booleanFilter.getActiveSearch()).toBe(false);

    vi.spyOn(component.searchEvent, 'emit').mockImplementation(() => {});

    const slideToggleComponent: AtlasSlideToggleComponent = fixture.debugElement.query(
      By.directive(AtlasSlideToggleComponent)
    ).componentInstance;

    slideToggleComponent.toggleChange.emit(true);
    fixture.detectChanges();

    expect(booleanFilter.getActiveSearch()).toBe(true);
    expect(component.searchEvent.emit).toHaveBeenCalledExactlyOnceWith();

    slideToggleComponent.toggleChange.emit(false);
    fixture.detectChanges();

    expect(booleanFilter.getActiveSearch()).toBe(false);
    expect(component.searchEvent.emit).toHaveBeenCalledTimes(2);
  });

  it('should render disabled state when filters are disabled outside of a template event', async () => {
    const chipSelect = new TableFilterChip(0, 'col-6');
    const multiSelectFilter = new TableFilterMultiSelect('', '', ['one', 'two'], 1, 'col-3');
    filterConfigurationsInput.set([[chipSelect], [multiSelectFilter]]);
    await fixture.whenStable();

    const chipGrid = () => fixture.debugElement.query(By.directive(MockMatChipGridComponent));
    const atlasSelect = () =>
      fixture.debugElement.query(By.directive(MockAtlasSelectComponent)).componentInstance as MockAtlasSelectComponent;
    expect(chipGrid().componentInstance.disabled()).toBe(false);
    expect(atlasSelect().disabled()).toBe(false);

    chipSelect.disabled = true;
    multiSelectFilter.disabled = true;
    await fixture.whenStable();

    expect(chipGrid().componentInstance.disabled()).toBe(true);
    expect(chipGrid().parent!.nativeElement.classList).toContain('disabled');
    expect(atlasSelect().disabled()).toBe(true);
  });

  it('should render active searches set outside of a template event', async () => {
    const chipSelect = new TableFilterChip(0, 'col-6');
    const multiSelectFilter = new TableFilterMultiSelect('', '', ['one', 'two'], 1, 'col-3');
    filterConfigurationsInput.set([[chipSelect], [multiSelectFilter]]);
    await fixture.whenStable();
    expect(fixture.debugElement.queryAll(By.directive(MatChipRow))).toHaveLength(0);

    chipSelect.addSearchFromString('Bern');
    multiSelectFilter.activeSearch = ['two'];
    await fixture.whenStable();

    const chipRows = fixture.debugElement.queryAll(By.directive(MatChipRow));
    expect(chipRows).toHaveLength(1);
    expect(chipRows[0].nativeElement.textContent).toContain('Bern');
    const atlasSelect: MockAtlasSelectComponent = fixture.debugElement.query(
      By.directive(MockAtlasSelectComponent)
    ).componentInstance;
    expect(atlasSelect.value()).toEqual(['two']);
  });
});
