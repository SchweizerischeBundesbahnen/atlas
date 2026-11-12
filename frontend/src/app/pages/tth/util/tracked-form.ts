import { computed, DestroyRef, inject, Signal, signal, WritableSignal } from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { Subscription } from 'rxjs';

/**
 * Holds a reactive-forms control in a signal and derives signals from it that stay current with the
 * control's {@link AbstractControl.events}. Reactive forms keep value, status and dirty state in plain
 * properties, so OnPush templates cannot observe them directly.
 *
 * Transitional helper until the tth forms move to signal forms. Must be created in an injection context.
 */
export class TrackedForm<T extends AbstractControl> {
  readonly form: Signal<T>;

  private readonly current: WritableSignal<T>;
  private readonly version = signal(0);
  private subscription?: Subscription;

  constructor(initial: T) {
    this.current = signal(initial);
    this.form = this.current.asReadonly();
    this.track(initial);
    inject(DestroyRef).onDestroy(() => this.subscription?.unsubscribe());
  }

  set(form: T) {
    this.current.set(form);
    this.track(form);
  }

  select<R>(read: (form: T) => R): Signal<R> {
    return computed(() => {
      this.version();
      return read(this.current());
    });
  }

  private track(form: T) {
    this.subscription?.unsubscribe();
    this.subscription = form.events.subscribe(() => this.version.update((version) => version + 1));
  }
}
