import { beforeEach, describe, expect, it, type Mocked, vi } from 'vitest';
import { ServicePointFormComponent } from './service-point-form.component';
import {
  ApplicationRole,
  ApplicationType,
  CoordinatePair,
  Country,
  MeanOfTransport,
  Permission,
  PermissionRestrictionType,
  ReadServicePointVersion,
  SpatialReference,
  StopPointType,
  SwissCanton,
} from '../../../../../api';
import { Component, output } from '@angular/core';
import { GeographyComponent } from '../../../geography/geography.component';
import { EMPTY, firstValueFrom, of } from 'rxjs';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormGroup } from '@angular/forms';
import { TranslationSortingService } from '../../../../../core/translation/translation-sorting.service';
import { DialogService } from '../../../../../core/components/dialog/dialog.service';
import { PermissionService } from '../../../../../core/auth/permission/permission.service';
import { LocationGeoInternalService } from '../../../../../api/service/location/location-geo-internal.service';
import { ServicePointFormGroupBuilder } from './form-group/service-point-detail-form-group';
import { BERN_WYLEREGG } from '../../../../../../test/data/service-point';
import { StationGroup } from './form-group/station-form-group';
import { ServicePointType } from '../service-point-type';

@Component({
  template: ``,
})
class MockGeographyComponent {
  readonly coordinatesChanged = output<CoordinatePair>();
}

describe('ServicePointFormComponent', () => {
  let component: ServicePointFormComponent;
  let fixture: ComponentFixture<ServicePointFormComponent>;

  let translationSortingServiceSpy: Mocked<
    Pick<TranslationSortingService, 'sort'> & {
      translateService: {
        onLangChange: { subscribe: ReturnType<typeof vi.fn> };
      };
    }
  >;
  let dialogServiceSpy: Mocked<Pick<DialogService, 'openDialogDataWithConfirmationResult'>>;
  let geoDataServiceSpy: Mocked<Pick<LocationGeoInternalService, 'getLocationInformation'>>;

  let isAdmin = true;
  let permission = {} as Permission;
  const permissionServiceMock: Partial<PermissionService> = {
    get isAdmin() {
      return isAdmin;
    },
    getApplicationUserPermission: () => permission,
  };

  beforeEach(() => {
    isAdmin = true;
    permission = {} as Permission;
    translationSortingServiceSpy = {
      sort: vi.fn(),
      translateService: { onLangChange: { subscribe: vi.fn() } },
    };
    dialogServiceSpy = {
      openDialogDataWithConfirmationResult: vi.fn(),
    };
    dialogServiceSpy.openDialogDataWithConfirmationResult.mockReturnValue(of(true));
    geoDataServiceSpy = {
      getLocationInformation: vi.fn(),
    };

    TestBed.configureTestingModule({
      providers: [
        {
          provide: TranslationSortingService,
          useValue: translationSortingServiceSpy,
        },
        { provide: DialogService, useValue: dialogServiceSpy },
        {
          provide: LocationGeoInternalService,
          useValue: geoDataServiceSpy,
        },
        { provide: PermissionService, useValue: permissionServiceMock },
      ],
    }).overrideComponent(ServicePointFormComponent, {
      set: { template: '', imports: [] },
    });

    fixture = TestBed.createComponent(ServicePointFormComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('form', ServicePointFormGroupBuilder.buildFormGroup(BERN_WYLEREGG, EMPTY));
    fixture.componentRef.setInput('selectableStopPointTypes', Object.values(StopPointType));
  });

  it('should update locationInformation when coordinates changed', async () => {
    fixture.componentRef.setInput('currentVersion', { id: 5 } as ReadServicePointVersion);
    component.geographyComponent = TestBed.createComponent(MockGeographyComponent)
      .componentInstance as GeographyComponent;

    const coordinatePair = {
      spatialReference: SpatialReference.Lv95,
      north: 5,
      east: 6,
    };

    geoDataServiceSpy.getLocationInformation.mockReturnValue(
      of({
        country: Country.Cuba,
        swissCanton: SwissCanton.Aargau,
        swissMunicipalityName: 'Gemeinde',
        swissLocalityName: 'Ort',
      })
    );

    component.ngOnInit();

    component.geographyComponent.coordinatesChanged.emit(coordinatePair);

    const locationInformation = await firstValueFrom(component.locationInformation$!);
    expect(locationInformation.canton).toEqual(SwissCanton.Aargau);
    expect(locationInformation.isoCountryCode).toEqual('CU');
    expect(locationInformation.municipalityName).toEqual('Gemeinde');
    expect(locationInformation.localityName).toEqual('Ort');
  });

  it('should show all bos on edit', () => {
    fixture.componentRef.setInput('currentVersion', { id: 5 } as ReadServicePointVersion);
    fixture.detectChanges();

    expect(component.isNew).toBe(false);
    expect(component.boSboidRestriction).toHaveLength(0);
  });

  it('should show all bos new for admin', () => {
    isAdmin = true;
    fixture.detectChanges();

    expect(component.isNew).toBe(true);
    expect(component.boSboidRestriction).toHaveLength(0);
  });

  it('should show only allowed bos on new for writer', () => {
    isAdmin = false;
    permission = {
      role: ApplicationRole.Writer,
      application: ApplicationType.Sepodi,
      permissionRestrictions: [
        {
          type: PermissionRestrictionType.BusinessOrganisation,
          valueAsString: 'ch:1:sboid:213',
        },
      ],
    };

    fixture.detectChanges();

    expect(component.isNew).toBe(true);
    expect(component.boSboidRestriction).toHaveLength(1);
  });

  it('should select is StopPoint OnDemand', () => {
    //given
    fixture.detectChanges();
    //when
    component.onStopPointChange(StopPointType.OnDemand);
    //then
    const meansOfTransportForm = (component.form().controls.spTypeGroup as FormGroup<StationGroup>).controls
      .stopPointGroup?.controls.meansOfTransport;
    expect(component.isMeanOfTransportOnDemandSelected).toBe(true);
    expect(meansOfTransportForm?.value).toHaveLength(1);
    expect(meansOfTransportForm?.value).toEqual([MeanOfTransport.OnDemand]);
  });

  it('should not select is StopPoint OnDemand', () => {
    //given
    fixture.detectChanges();
    //when
    component.onStopPointChange(StopPointType.Orderly);
    //then
    const meansOfTransportForm = (component.form().controls.spTypeGroup as FormGroup<StationGroup>).controls
      .stopPointGroup?.controls.meansOfTransport;
    expect(component.isMeanOfTransportOnDemandSelected).toBe(false);
    expect(meansOfTransportForm?.value).not.toEqual([MeanOfTransport.OnDemand]);
  });

  it('should refresh location information when the version changes and clear missing geolocation', async () => {
    fixture.componentRef.setInput('currentVersion', BERN_WYLEREGG);
    fixture.detectChanges();

    expect(await firstValueFrom(component.locationInformation$!)).toEqual({
      isoCountryCode: 'CH',
      canton: SwissCanton.Bern,
      municipalityName: 'Bern',
      localityName: 'Bern',
      swissDistrictName: 'Bern-Mittelland',
    });

    fixture.componentRef.setInput('currentVersion', {
      ...BERN_WYLEREGG,
      servicePointGeolocation: { isoCountryCode: 'CU' },
    });
    fixture.detectChanges();

    expect(await firstValueFrom(component.locationInformation$!)).toEqual({
      isoCountryCode: 'CU',
      canton: undefined,
      municipalityName: undefined,
      localityName: undefined,
      swissDistrictName: undefined,
    });

    fixture.componentRef.setInput('currentVersion', undefined);
    fixture.detectChanges();

    expect(await firstValueFrom(component.locationInformation$!)).toEqual({
      isoCountryCode: undefined,
      canton: undefined,
      municipalityName: undefined,
      localityName: undefined,
      swissDistrictName: undefined,
    });
  });

  it('should emit type changes for new service points without confirmation', () => {
    fixture.detectChanges();
    const emitSpy = vi.spyOn(component.selectedServicePointTypeChange, 'emit');

    component.form().controls.selectedType.setValue(ServicePointType.OperatingPoint);

    expect(emitSpy).toHaveBeenCalledExactlyOnceWith(ServicePointType.OperatingPoint);
    expect(dialogServiceSpy.openDialogDataWithConfirmationResult).not.toHaveBeenCalled();
  });

  it('should unsubscribe from the previous form and initialize the replacement form type', () => {
    fixture.componentRef.setInput('currentVersion', BERN_WYLEREGG);
    fixture.detectChanges();
    const previousForm = component.form();
    const emitSpy = vi.spyOn(component.selectedServicePointTypeChange, 'emit');
    const replacementForm = ServicePointFormGroupBuilder.buildEmptyFormGroup(EMPTY);
    replacementForm.controls.selectedType.setValue(ServicePointType.ServicePoint);

    fixture.componentRef.setInput('form', replacementForm);
    fixture.detectChanges();
    previousForm.controls.selectedType.setValue(ServicePointType.OperatingPoint);

    expect(emitSpy).not.toHaveBeenCalled();
    expect(dialogServiceSpy.openDialogDataWithConfirmationResult).not.toHaveBeenCalled();

    replacementForm.controls.selectedType.setValue(ServicePointType.StopPoint);

    expect(emitSpy).toHaveBeenCalledExactlyOnceWith(ServicePointType.StopPoint);
    expect(dialogServiceSpy.openDialogDataWithConfirmationResult).not.toHaveBeenCalled();
  });

  it.each([true, false])('should preserve type change confirmation when the result is %s', (confirmed) => {
    fixture.componentRef.setInput('currentVersion', BERN_WYLEREGG);
    fixture.detectChanges();
    const selectedTypeCtrl = component.form().controls.selectedType;
    const previousType = selectedTypeCtrl.value;
    const emitSpy = vi.spyOn(component.selectedServicePointTypeChange, 'emit');
    dialogServiceSpy.openDialogDataWithConfirmationResult.mockReturnValue(of(confirmed));

    selectedTypeCtrl.setValue(ServicePointType.OperatingPoint);

    expect(dialogServiceSpy.openDialogDataWithConfirmationResult).toHaveBeenCalledTimes(1);
    if (confirmed) {
      expect(emitSpy).toHaveBeenCalledExactlyOnceWith(ServicePointType.OperatingPoint);
      expect(selectedTypeCtrl.value).toBe(ServicePointType.OperatingPoint);
    } else {
      expect(emitSpy).not.toHaveBeenCalled();
      expect(selectedTypeCtrl.value).toBe(previousType);
    }
  });

  it('should unsubscribe from type changes when destroyed', () => {
    fixture.componentRef.setInput('currentVersion', BERN_WYLEREGG);
    fixture.detectChanges();
    const selectedTypeCtrl = component.form().controls.selectedType;
    const emitSpy = vi.spyOn(component.selectedServicePointTypeChange, 'emit');

    fixture.destroy();
    selectedTypeCtrl.setValue(ServicePointType.OperatingPoint);

    expect(emitSpy).not.toHaveBeenCalled();
    expect(dialogServiceSpy.openDialogDataWithConfirmationResult).not.toHaveBeenCalled();
  });
});
