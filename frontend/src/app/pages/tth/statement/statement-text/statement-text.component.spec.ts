import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { StatementTextComponent } from './statement-text.component';
import { translateServiceProvider } from '../../../../app.testing.mocks';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { createStatementForm, statement } from '../statement-test-util';

const anonymizedStatement = { ...statement, anonymousStatement: 'Anonymous statement' };

describe('StatementText', () => {
  let component: StatementTextComponent;
  let fixture: ComponentFixture<StatementTextComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [StatementTextComponent],
      providers: [
        provideZonelessChangeDetection(),
        translateServiceProvider,
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });

    fixture = TestBed.createComponent(StatementTextComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('isNew', false);
    fixture.componentRef.setInput('statementForm', createStatementForm(anonymizedStatement));
    fixture.componentRef.setInput('statement', anonymizedStatement);
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should not show original text if anonymous text is present', () => {
    expect(component.hasAnonymousText()).toBe(true);
    expect(component.showOriginalText()).toBe(false);
  });

  it('should toggle showing of original text', () => {
    expect(component.showOriginalText()).toBe(false);

    component.toggleOriginalText();
    expect(component.showOriginalText()).toBe(true);

    component.toggleOriginalText();
    expect(component.showOriginalText()).toBe(false);
  });

  it('should not toggle the display while the anonymous text is edited', () => {
    component.statementForm().anonymousStatement().value.set('');

    expect(component.hasAnonymousText()).toBe(true);
    expect(component.showOriginalText()).toBe(false);
  });

  it('should show the original text for a statement without anonymous text', () => {
    fixture.componentRef.setInput('statement', statement);

    expect(component.hasAnonymousText()).toBe(false);
    expect(component.showOriginalText()).toBe(true);
  });
});
