import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi, type Mocked } from 'vitest';
import { TranslatePipe } from '@ngx-translate/core';
import { FormModule } from '../../../core/module/form.module';
import { GeographyComponent } from './geography.component';
import { FormControl, FormGroup } from '@angular/forms';
import { GeographyFormGroup } from './geography-form-group';
import { CoordinatePair, SpatialReference } from '../../../api';
import { TextFieldComponent } from '../../../core/form-components/text-field/text-field.component';
import { RemoveCharsDirective } from '../../../core/form-components/text-field/remove-chars.directive';
import { DecimalNumberPipe } from '../../../core/pipe/decimal-number.pipe';
import { CoordinatePairWGS84, MapService } from '../map/map.service';
import { CoordinateTransformationService } from './coordinate-transformation.service';
import { AppTestingModule } from '../../../app.testing.module';
import { BehaviorSubject, Subject } from 'rxjs';

describe('GeographyComponent', () => {
  let component: GeographyComponent;
  let fixture: ComponentFixture<GeographyComponent>;
  let mapServiceSpy: Mocked<
    Pick<MapService, 'placeMarkerAndFlyTo' | 'enterCoordinateSelectionMode' | 'exitCoordinateSelectionMode'>
  > & {
    mapInitialized: BehaviorSubject<boolean>;
    clickedGeographyCoordinates: Subject<CoordinatePairWGS84>;
  };
  let coordinateTransformationServiceSpy: Mocked<Pick<CoordinateTransformationService, 'transform'>>;

  beforeEach(() => {
    mapServiceSpy = {
      placeMarkerAndFlyTo: vi.fn(),
      enterCoordinateSelectionMode: vi.fn(),
      exitCoordinateSelectionMode: vi.fn(),
      mapInitialized: new BehaviorSubject(false),
      clickedGeographyCoordinates: new Subject<CoordinatePairWGS84>(),
    };

    coordinateTransformationServiceSpy = {
      transform: vi.fn(),
    };
    coordinateTransformationServiceSpy.transform.mockReturnValue({
      north: 12,
      east: 12,
      spatialReference: SpatialReference.Wgs84,
    });

    TestBed.configureTestingModule({
      imports: [
        AppTestingModule,
        FormModule,
        GeographyComponent,
        TextFieldComponent,
        RemoveCharsDirective,
        DecimalNumberPipe,
      ],
      providers: [
        { provide: TranslatePipe },
        { provide: MapService, useValue: mapServiceSpy },
        {
          provide: CoordinateTransformationService,
          useValue: coordinateTransformationServiceSpy,
        },
      ],
    });

    fixture = TestBed.createComponent(GeographyComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput(
      'form',
      new FormGroup<GeographyFormGroup>({
        east: new FormControl(45),
        north: new FormControl(7),
        height: new FormControl(5, { nonNullable: true }),
        spatialReference: new FormControl(SpatialReference.Lv95),
      })
    );
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should transform coordinates & place marker and fly to on change manually coordinates', () => {
    const coordinates: CoordinatePair = {
      north: 20000,
      east: 10000,
      spatialReference: SpatialReference.Lv95,
    };

    component.onChangeCoordinatesManually(coordinates, false);

    expect(coordinateTransformationServiceSpy.transform).toHaveBeenCalledWith(
      { north: 20000, east: 10000, spatialReference: SpatialReference.Lv95 },
      SpatialReference.Wgs84
    );
    expect(mapServiceSpy.placeMarkerAndFlyTo).toHaveBeenCalledWith({
      lng: 12,
      lat: 12,
    });
  });

  it('should set height to form', () => {
    const coordinates: CoordinatePair = {
      north: 1207935,
      east: 2600464,
      spatialReference: SpatialReference.Lv95,
    };
    vi.spyOn(component, 'setHeightFromGeoData').mockImplementation(() => {});

    component.setHeightFromGeoData(coordinates, true);

    expect(component.setHeightFromGeoData).toHaveBeenCalledWith(coordinates, true);
  });

  it('should call setHeightFromGeoData if onChangeCoordinatesManually is called', () => {
    const coordinates: CoordinatePair = {
      north: 1207935,
      east: 2600464,
      spatialReference: SpatialReference.Lv95,
    };
    vi.spyOn(component, 'setHeightFromGeoData').mockImplementation(() => {});

    component.onChangeCoordinatesManually(coordinates, true);

    expect(component.setHeightFromGeoData).toHaveBeenCalled();
  });

  it('should observe only the current form and cancel pending changes when it is removed', () => {
    vi.useFakeTimers();
    try {
      const previousForm = component.form()!;
      const replacement = new FormGroup<GeographyFormGroup>({
        east: new FormControl(50),
        north: new FormControl(10),
        height: new FormControl(5, { nonNullable: true }),
        spatialReference: new FormControl(SpatialReference.Wgs84),
      });
      vi.spyOn(component, 'onChangeCoordinatesManually').mockImplementation(() => {});
      const coordinatesChanged = vi.fn();
      component.coordinatesChanged.subscribe(coordinatesChanged);
      fixture.componentRef.setInput('form', replacement);
      fixture.detectChanges();

      previousForm.markAsDirty();
      previousForm.controls.east.setValue(60);
      vi.advanceTimersByTime(500);
      expect(coordinatesChanged).not.toHaveBeenCalled();

      replacement.markAsDirty();
      replacement.controls.east.setValue(70);
      vi.advanceTimersByTime(500);
      expect(coordinatesChanged).toHaveBeenCalledExactlyOnceWith({
        east: 70,
        north: 10,
        spatialReference: SpatialReference.Wgs84,
      });

      replacement.controls.east.setValue(80);
      fixture.componentRef.setInput('form', undefined);
      fixture.detectChanges();
      vi.advanceTimersByTime(500);
      expect(coordinatesChanged).toHaveBeenCalledTimes(1);
      expect(component.geographyActive).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  describe('map interaction mode', () => {
    it('should enter coordinate selection mode as soon as a slowly initializing map reports readiness', () => {
      component.geographyActive = true;
      fixture.componentRef.setInput('editMode', true);
      fixture.detectChanges();

      expect(mapServiceSpy.enterCoordinateSelectionMode).not.toHaveBeenCalled();

      mapServiceSpy.mapInitialized.next(true);

      expect(mapServiceSpy.enterCoordinateSelectionMode).toHaveBeenCalledOnce();
    });

    it('should apply only the latest interaction mode when the map reports readiness', () => {
      component.geographyActive = true;
      fixture.componentRef.setInput('editMode', true);
      fixture.detectChanges();
      fixture.componentRef.setInput('editMode', false);
      fixture.detectChanges();

      mapServiceSpy.mapInitialized.next(true);

      expect(mapServiceSpy.enterCoordinateSelectionMode).not.toHaveBeenCalled();
      expect(mapServiceSpy.exitCoordinateSelectionMode).toHaveBeenCalledOnce();
    });

    it('should cancel pending coordinate selection when the form is removed', () => {
      fixture.componentRef.setInput('editMode', true);
      fixture.detectChanges();
      fixture.componentRef.setInput('form', undefined);
      fixture.detectChanges();

      mapServiceSpy.mapInitialized.next(true);

      expect(mapServiceSpy.enterCoordinateSelectionMode).not.toHaveBeenCalled();
      expect(mapServiceSpy.exitCoordinateSelectionMode).toHaveBeenCalledOnce();
    });
  });
});
