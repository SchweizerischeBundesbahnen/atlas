import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { MaintenanceIconComponent } from './maintenance-icon.component';
import { provideZonelessChangeDetection } from '@angular/core';

describe('MaintenanceIconComponent', () => {
  let component: MaintenanceIconComponent;
  let fixture: ComponentFixture<MaintenanceIconComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection()],
    });

    fixture = TestBed.createComponent(MaintenanceIconComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
