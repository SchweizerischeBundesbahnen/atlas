import { TestBed } from '@angular/core/testing';
import { provideZonelessChangeDetection } from '@angular/core';
import { FormControl, FormGroup } from '@angular/forms';
import { beforeEach, describe, expect, it } from 'vitest';
import { TrackedForm } from './tracked-form';

describe('TrackedForm', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });

  const createForm = (name: string) => new FormGroup({ name: new FormControl(name) });

  it('should update selections on value, dirty and status changes', () => {
    const tracked = TestBed.runInInjectionContext(() => new TrackedForm(createForm('a')));
    const name = tracked.select((form) => form.controls.name.value);
    const dirty = tracked.select((form) => form.dirty);
    const enabled = tracked.select((form) => form.enabled);

    expect([name(), dirty(), enabled()]).toEqual(['a', false, true]);

    tracked.form().controls.name.setValue('b');
    tracked.form().markAsDirty();
    tracked.form().disable();

    expect([name(), dirty(), enabled()]).toEqual(['b', true, false]);
  });

  it('should follow the new form after set and ignore the previous one', () => {
    const tracked = TestBed.runInInjectionContext(() => new TrackedForm(createForm('old')));
    const name = tracked.select((form) => form.controls.name.value);
    const previous = tracked.form();

    tracked.set(createForm('new'));
    expect(name()).toBe('new');

    previous.controls.name.setValue('ignored');
    tracked.form().controls.name.setValue('newer');
    expect(name()).toBe('newer');
  });
});
